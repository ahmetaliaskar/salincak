// Salıncak: Gemini API istemcisi (doğrudan tarayıcıdan, anahtar yalnız bu cihazda)

const API = 'https://generativelanguage.googleapis.com/v1beta';

// Sırayla denenir; anahtarın erişemediği ya da o an dolu olan model atlanır.
export const WRITER_CHAIN = ['gemini-3.1-pro-preview', 'gemini-pro-latest', 'gemini-3.8-flash', 'gemini-3.7-flash', 'gemini-3.5-flash', 'gemini-3-flash-preview', 'gemini-flash-latest'];
export const FAST_CHAIN = ['gemini-3.5-flash-lite', 'gemini-3.1-flash-lite', 'gemini-flash-lite-latest', 'gemini-3-flash-preview', 'gemini-flash-latest'];

export class GeminiError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

function human(status, msg) {
  if (status === 400 && /API key/i.test(msg)) return 'API anahtarı geçersiz. Ayarlar sayfasından kontrol et.';
  if (status === 403) return 'Bu anahtarın Gemini API izni yok ya da anahtar kısıtlı. Ayarlar sayfasından kontrol et.';
  if (status === 429) return 'Gemini kotası doldu. Biraz bekleyip yeniden dene.';
  if (status === 503) return 'Gemini şu an yoğun. Bir dakika sonra yeniden dene.';
  return `Gemini hata verdi (${status}): ${msg}`;
}

export async function listModels(key) {
  const r = await fetch(`${API}/models?pageSize=200`, { headers: { 'x-goog-api-key': key } });
  const j = await r.json();
  if (!r.ok) throw new GeminiError(r.status, human(r.status, j?.error?.message || ''));
  return (j.models || [])
    .filter((m) => (m.supportedGenerationMethods || []).includes('generateContent') && /gemini/i.test(m.name) && !/tts|image|banana|robotics|computer|transcribe|embedding|omni|lyria/i.test(m.name))
    .map((m) => ({ id: m.name.replace('models/', ''), name: m.displayName }));
}

function body({ system, parts, json, temperature = 0.8, maxTokens = 16384 }) {
  const b = {
    contents: [{ role: 'user', parts }],
    generationConfig: { temperature, maxOutputTokens: maxTokens },
  };
  if (system) b.systemInstruction = { parts: [{ text: system }] };
  if (json) b.generationConfig.responseMimeType = 'application/json';
  return JSON.stringify(b);
}

const RETRYABLE = new Set([404, 408, 429, 500, 503]);

// Süre hem bağlantıyı hem gövdenin okunmasını kapsar. Her model kendi süresini alır.
async function timedRequest(ms, outer, request) {
  const controller = new AbortController();
  const cancel = () => controller.abort(outer.reason);
  if (outer?.aborted) throw outer.reason;
  outer?.addEventListener('abort', cancel, { once: true });
  let timeout;
  const arm = () => {
    clearTimeout(timeout);
    timeout = setTimeout(() => controller.abort(), ms);
  };
  arm();
  try {
    return await request(controller.signal, arm);
  } catch (error) {
    if (outer?.aborted) throw outer.reason;
    if (controller.signal.aborted) {
      throw new GeminiError(408, 'Gemini zamanında yanıt vermedi. Yeniden dene.');
    }
    throw error;
  } finally {
    clearTimeout(timeout);
    outer?.removeEventListener('abort', cancel);
  }
}

// Hata sayfası JSON olmayabilir. İptal ve zaman aşımı hatalarını yutma.
async function checkStatus(response) {
  if (response.ok) return;
  let message = '';
  try {
    const data = await response.json();
    message = data?.error?.message || '';
  } catch (error) {
    if (!(error instanceof SyntaxError)) throw error;
  }
  throw new GeminiError(response.status, human(response.status, message));
}

// Zincirdeki ilk çalışan modelle çağırır. preferred varsa önce o denenir.
async function withChain(chain, preferred, fn, onModel) {
  const list = preferred ? [preferred, ...chain.filter((m) => m !== preferred)] : chain;
  let last;
  for (const m of list) {
    try {
      onModel?.(m);
      return await fn(m);
    } catch (e) {
      last = e;
      if (!(e instanceof GeminiError) || !RETRYABLE.has(e.status)) throw e;
    }
  }
  throw last;
}

export async function generate(key, opts, { chain = FAST_CHAIN, preferred, onModel } = {}) {
  return withChain(chain, preferred, model => timedRequest(150000, undefined, async signal => {
    const r = await fetch(`${API}/models/${model}:generateContent`, {
      method: 'POST',
      headers: { 'x-goog-api-key': key, 'Content-Type': 'application/json' },
      body: body(opts),
      signal,
    });
    await checkStatus(r);
    const j = await r.json();
    if (j.candidates?.[0]?.finishReason !== 'STOP') throw new Error('Gemini yanıtı eksik. İşlem tamamlanmadı.');
    const text = (j.candidates?.[0]?.content?.parts || []).filter((p) => !p.thought).map((p) => p.text || '').join('');
    if (!text) throw new GeminiError(500, 'Gemini boş yanıt döndürdü.');
    return { text, model };
  }), onModel);
}

export async function stream(key, opts, { chain = WRITER_CHAIN, preferred, onModel, onText, signal } = {}) {
  return withChain(chain, preferred, model => timedRequest(90000, signal, async (requestSignal, arm) => {
    const r = await fetch(`${API}/models/${model}:streamGenerateContent?alt=sse`, {
      method: 'POST',
      headers: { 'x-goog-api-key': key, 'Content-Type': 'application/json' },
      body: body(opts),
      signal: requestSignal,
    });
    await checkStatus(r);
    const reader = r.body.getReader();
    const dec = new TextDecoder();
    let buf = '';
    let full = '';
    let finish = '';
    for (;;) {
      const { value, done } = await reader.read();
      if (value?.byteLength) arm();
      if (done) buf += dec.decode() + '\n';
      else buf += dec.decode(value, { stream: true });
      let i;
      while ((i = buf.indexOf('\n')) >= 0) {
        const line = buf.slice(0, i).trim();
        buf = buf.slice(i + 1);
        if (!line.startsWith('data:')) continue;
        try {
          const j = JSON.parse(line.slice(5));
          const c = j.candidates?.[0];
          if (c?.finishReason) finish = c.finishReason;
          const t = (c?.content?.parts || []).filter((p) => !p.thought).map((p) => p.text || '').join('');
          if (t) { full += t; onText?.(full); }
        } catch { throw new Error("Gemini akışı okunamadı."); }
      }
      if (done) break;
    }
    if (full && finish !== 'STOP') throw new Error('Yarım yanıt kaydedilmedi. Lütfen yeniden dene.');
    if (!full) throw new GeminiError(503, 'Gemini yanıt üretmedi' + (finish ? ` (${finish})` : '') + '.');
    return { text: full, model, finish };
  }), onModel);
}

export function fileToPart(file) {
  return new Promise((res, rej) => {
    const fr = new FileReader();
    fr.onload = () => res({ inlineData: { mimeType: file.type || 'application/pdf', data: String(fr.result).split(',')[1] } });
    fr.onerror = rej;
    fr.readAsDataURL(file);
  });
}
