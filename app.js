// Salıncak: Ayres Duyu Bütünleme odaklı ergoterapi rapor masası
import { CORE, searchPubMed, fetchDOI, inText, apaHTML, sourceLink, lastName } from './sources.js';
import { generate, stream, listModels, fileToPart, WRITER_CHAIN, FAST_CHAIN } from './gemini.js';
import { PLANNER_SYSTEM, writerSystem, writerUser, POLISH_SYSTEM, REVISE_SYSTEM, BANNED_PHRASES } from './prompts.js';

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// ---------- Depolama ----------
const LS_SET = 'salincak.settings';
const LS_REP = 'salincak.reports';
const settings = Object.assign({ key: '', writer: '', therapist: '', clinic: '', style: '' }, JSON.parse(localStorage.getItem(LS_SET) || '{}'));
const saveSettings = () => localStorage.setItem(LS_SET, JSON.stringify(settings));
const loadReports = () => JSON.parse(localStorage.getItem(LS_REP) || '[]');
function saveReport(rep) {
  const all = loadReports().filter((r) => r.id !== rep.id);
  all.unshift(rep);
  try { localStorage.setItem(LS_REP, JSON.stringify(all.slice(0, 80))); }
  catch { // depolama dolduysa eski raporların özetlerini at
    all.forEach((r) => r.sources?.forEach((s) => { if (s.abstract) s.abstract = s.abstract.slice(0, 300); }));
    localStorage.setItem(LS_REP, JSON.stringify(all.slice(0, 40)));
  }
}

// ---------- Yardımcılar ----------
function toast(msg, err = false) {
  const t = $('#toast');
  t.textContent = msg; t.className = 'toast' + (err ? ' err' : ''); t.hidden = false;
  clearTimeout(toast._t); toast._t = setTimeout(() => (t.hidden = true), err ? 6000 : 2600);
}
const fmtDate = (d) => (d ? new Date(d).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' }) : '');

// ---------- Yönlendirme ----------
function route() {
  const v = (location.hash || '#yeni').slice(1);
  const view = ['yeni', 'rapor', 'arsiv', 'ayarlar'].includes(v) ? v : 'yeni';
  $$('.view').forEach((s) => (s.hidden = s.id !== 'view-' + view));
  $$('.tabs a').forEach((a) => { if (a.dataset.view === view) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  if (view === 'arsiv') renderArchive();
  if (view === 'yeni' && !settings.key) { location.hash = '#ayarlar'; toast('Önce Gemini API anahtarını gir.'); }
  window.scrollTo(0, 0);
}
window.addEventListener('hashchange', route);

// ---------- Form ----------
const form = $('#case-form');
form.date.value = new Date().toISOString().slice(0, 10);
$('#kind').addEventListener('change', (e) => ($('#prev-wrap').hidden = e.target.value === 'ilk'));

let attachments = []; // {name, file}
let ownSources = [];  // U kaynakları

$('#files').addEventListener('change', (e) => {
  for (const f of e.target.files) {
    if (f.size > 15 * 1024 * 1024) { toast(`${f.name} 15 MB'tan büyük, eklenmedi.`, true); continue; }
    attachments.push({ name: f.name, file: f });
  }
  e.target.value = '';
  drawMini();
});
$('#doi-add').addEventListener('click', addDOI);
$('#doi-input').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); addDOI(); } });
async function addDOI() {
  const v = $('#doi-input').value.trim();
  if (!v) return;
  $('#doi-add').disabled = true;
  try {
    const s = await fetchDOI(v);
    s.id = 'U' + (ownSources.length + 1);
    ownSources.push(s);
    $('#doi-input').value = '';
    drawMini();
  } catch (e) { toast(e.message, true); }
  $('#doi-add').disabled = false;
}
function drawMini() {
  $('#file-list').innerHTML = attachments.map((a, i) => `<li><span>${esc(a.name)}</span><button type="button" data-rm-file="${i}" aria-label="Kaldır">×</button></li>`).join('');
  $('#doi-list').innerHTML = ownSources.map((s, i) => `<li><span>${esc(inText(s))}: ${esc(s.title)}</span><button type="button" data-rm-doi="${i}" aria-label="Kaldır">×</button></li>`).join('');
}
document.addEventListener('click', (e) => {
  const f = e.target.closest('[data-rm-file]');
  if (f) { attachments.splice(+f.dataset.rmFile, 1); drawMini(); }
  const d = e.target.closest('[data-rm-doi]');
  if (d) { ownSources.splice(+d.dataset.rmDoi, 1); ownSources.forEach((s, i) => (s.id = 'U' + (i + 1))); drawMini(); }
});

const DOMAINS = { d_mod: 'Duyusal modülasyon', d_tac: 'Dokunsal', d_ves: 'Vestibüler', d_pro: 'Proprioseptif', d_pos: 'Postüral-oküler', d_prx: 'Praksis', d_bis: 'Bilateral entegrasyon ve sekanslama', d_vis: 'Görsel algı / görsel-motor' };

function readForm() {
  const fd = Object.fromEntries(new FormData(form).entries());
  fd.tools = $$('#tools input:checked').map((i) => i.value);
  if (fd.toolsOther) fd.tools.push(fd.toolsOther);
  return fd;
}

function caseText(fd) {
  const L = [];
  const add = (k, v) => v && String(v).trim() && L.push(`${k}: ${String(v).trim()}`);
  add('Danışan', fd.initials); add('Yaş', fd.age); add('Cinsiyet', fd.sex); add('Tanı / ön tanı', fd.diagnosis);
  add('Değerlendirme tarihi', fd.date && fmtDate(fd.date));
  add('Yönlendirme nedeni ve öykü', fd.history);
  add('Kullanılan değerlendirmeler', fd.tools.join(', '));
  add('Test puanları', fd.scores);
  add('Seans gözlemleri', fd.observations);
  for (const [k, n] of Object.entries(DOMAINS)) add(n, fd[k]);
  add('Günlük yaşam ve katılım', fd.participation);
  add('Güçlü yanlar ve ilgi alanları', fd.strengths);
  add('Ailenin öncelikleri', fd.priorities);
  if (fd.kind !== 'ilk') add('Önceki hedefler ve şimdiki durum', fd.previous);
  if (attachments.length) L.push(`Ekli belgeler: ${attachments.map((a) => a.name).join(', ')} (içeriklerini oku ve kullan)`);
  return L.join('\n\n');
}

// ---------- Sesle yazma ----------
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
$$('.mic').forEach((b) => {
  if (!SR) { b.hidden = true; return; }
  let rec = null;
  b.addEventListener('click', () => {
    if (rec) { rec.stop(); return; }
    const ta = form[b.dataset.for];
    rec = new SR(); rec.lang = 'tr-TR'; rec.continuous = true; rec.interimResults = false;
    rec.onresult = (e) => {
      for (let i = e.resultIndex; i < e.results.length; i++) if (e.results[i].isFinal) {
        ta.value += (ta.value && !/\s$/.test(ta.value) ? ' ' : '') + e.results[i][0].transcript.trim() + '.';
      }
    };
    rec.onend = () => { rec = null; b.classList.remove('on'); };
    rec.onerror = (e) => { if (e.error === 'not-allowed') toast('Mikrofon izni verilmedi.', true); };
    rec.start(); b.classList.add('on');
  });
});

// ---------- İlerleme izi ----------
const trail = $('#trail');
function step(text) {
  const li = document.createElement('li');
  li.className = 'run'; li.textContent = text;
  trail.append(li);
  return {
    ok(extra) { li.className = 'ok'; li.querySelector('em')?.remove(); if (extra) li.insertAdjacentHTML('beforeend', ` <em>${esc(extra)}</em>`); },
    err(msg) { li.className = 'err'; li.insertAdjacentHTML('beforeend', ` <em>${esc(msg)}</em>`); },
    note(t) { let em = li.querySelector('em'); if (!em) { em = document.createElement('em'); li.append(' ', em); } em.textContent = t; },
  };
}

// ---------- Markdown ve kaynak etiketleri ----------
const TAG_RE = /\s?\[\[([^\]]+)\]\]|\s?\[((?:[CPU]\d+\s*[,;]?\s*)+)\]/g;

function inline(text, map) {
  let s = esc(text);
  s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>').replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<em>$2</em>');
  s = s.replace(TAG_RE, (m, a, b) => {
    const ids = (a || b).split(/[\s,;]+/).map((x) => x.trim().toUpperCase()).filter((x) => map.has(x));
    const uniq = [...new Set(ids)];
    if (!uniq.length) return '';
    return ` <span class="cite" data-ids="${uniq.join(',')}">(${uniq.map((i) => esc(inText(map.get(i)))).join('; ')})</span>`;
  });
  return s;
}

function mdToHtml(md, map) {
  const lines = md.replace(/\r/g, '').split('\n');
  let html = '', para = [], list = null;
  const flushP = () => { if (para.length) { html += `<p>${inline(para.join(' '), map)}</p>`; para = []; } };
  const flushL = () => { if (list) { html += `<${list.t}>${list.items.map((i) => `<li>${inline(i, map)}</li>`).join('')}</${list.t}>`; list = null; } };
  for (const raw of lines) {
    const line = raw.trim();
    let m;
    if (!line) { flushP(); flushL(); continue; }
    if ((m = line.match(/^(#{1,4})\s+(.*)$/))) {
      flushP(); flushL();
      const lvl = m[1].length <= 2 ? 2 : 3;
      html += `<h${lvl}>${inline(m[2].replace(/\*\*/g, ''), map)}</h${lvl}>`;
    } else if ((m = line.match(/^[-*•]\s+(.*)$/))) {
      flushP(); if (list && list.t !== 'ul') flushL(); list ||= { t: 'ul', items: [] }; list.items.push(m[1]);
    } else if ((m = line.match(/^\d+[.)]\s+(.*)$/))) {
      flushP(); if (list && list.t !== 'ol') flushL(); list ||= { t: 'ol', items: [] }; list.items.push(m[1]);
    } else { flushL(); para.push(line); }
  }
  flushP(); flushL();
  return html;
}

function usedIds(md, map) {
  const set = [];
  md.replace(TAG_RE, (m, a, b) => { (a || b).split(/[\s,;]+/).forEach((x) => { x = x.trim().toUpperCase(); if (map.has(x) && !set.includes(x)) set.push(x); }); return m; });
  return set;
}

function htmlToMd(root) {
  const inl = (n) => [...n.childNodes].map((c) => {
    if (c.nodeType === 3) return c.textContent;
    if (c.nodeType !== 1) return '';
    if (c.classList.contains('cite')) return ` [[${c.dataset.ids}]]`;
    const t = c.tagName;
    if (t === 'STRONG' || t === 'B') return `**${inl(c)}**`;
    if (t === 'EM' || t === 'I') return `*${inl(c)}*`;
    if (t === 'BR') return ' ';
    return inl(c);
  }).join('').replace(/\s+/g, ' ').trim();
  const out = [];
  for (const el of root.children) {
    const t = el.tagName;
    if (t === 'H2') out.push('## ' + inl(el));
    else if (t === 'H3') out.push('### ' + inl(el));
    else if (t === 'UL') out.push([...el.children].map((li) => '- ' + inl(li)).join('\n'));
    else if (t === 'OL') out.push([...el.children].map((li, i) => `${i + 1}. ` + inl(li)).join('\n'));
    else if (inl(el)) out.push(inl(el));
  }
  return out.join('\n\n');
}

function splitNotes(text) {
  const i = text.search(/=+\s*NOTLAR\s*=*/i);
  if (i < 0) return { body: text.trim(), notes: [] };
  const notes = text.slice(i).split('\n').slice(1).map((l) => l.replace(/^[-*•\d.)\s]+/, '').trim()).filter(Boolean);
  return { body: text.slice(0, i).trim(), notes };
}

// ---------- Kâğıt ----------
let current = null; // açık rapor
const paper = $('#paper');
const sourceMap = (rep) => new Map(rep.sources.map((s) => [s.id, s]));

const TITLES = { ilk: 'Ergoterapi Değerlendirme Raporu', ilerleme: 'Ergoterapi İlerleme Raporu', taburcu: 'Ergoterapi Sonlandırma Raporu' };

function headHTML(rep) {
  const f = rep.form;
  const meta = [['Danışan', f.initials], ['Yaş', f.age], ['Cinsiyet', f.sex], ['Tanı', f.diagnosis], ['Değerlendirme tarihi', fmtDate(f.date)], ['Rapor tarihi', fmtDate(rep.created)]]
    .filter(([, v]) => v).map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('');
  const who = [settings.clinic, settings.therapist].filter(Boolean).map(esc).join('<br>');
  return `<header class="head"><h1>${TITLES[rep.opts.kind] || TITLES.ilk}</h1><div class="who">${who}</div><dl class="meta">${meta}</dl></header>`;
}

function refsHTML(rep, map) {
  const ids = usedIds(rep.md, map);
  if (!ids.length) return '';
  const items = ids.map((i) => map.get(i)).sort((a, b) =>
    lastName(a.authors[0] || a.title).localeCompare(lastName(b.authors[0] || b.title), 'tr') || String(a.year).localeCompare(String(b.year)));
  return `<section class="refs"><h2>Kaynakça</h2><ol>${items.map((s) => `<li>${apaHTML(s)}</li>`).join('')}</ol></section>`;
}

function renderPaper(rep, { streaming = false } = {}) {
  const map = sourceMap(rep);
  const sign = settings.therapist ? `<div class="sign"><b>${esc(settings.therapist)}</b>${esc(settings.clinic || '')}</div>` : '';
  paper.innerHTML = headHTML(rep) + `<div id="body">${mdToHtml(rep.md, map)}</div>` + (streaming ? '' : refsHTML(rep, map) + sign);
  if (streaming) paper.querySelector('#body > :last-child')?.classList.add('cursor');
}

function renderRail(rep) {
  const map = sourceMap(rep);
  const used = new Set(usedIds(rep.md, map));
  const label = { C: 'Temel ASI', P: 'PubMed', U: 'Senin eklediğin' };
  const list = [...rep.sources].sort((a, b) => used.has(b.id) - used.has(a.id));
  $('#src-list').innerHTML = list.map((s) => {
    const link = sourceLink(s);
    const abs = s.note || s.abstract || 'Özet yok.';
    return `<li class="${used.has(s.id) ? 'used' : ''}" data-id="${s.id}"><span class="tag">${label[s.id[0]]}${used.has(s.id) ? ', raporda' : ''}</span><b>${esc(s.title)}</b><span class="yr">${esc(inText(s))}${s.journal ? ', ' + esc(s.journal) : ''}</span><div class="abs">${esc(abs.slice(0, 1600))}${link ? `<br><a href="${esc(link)}" target="_blank" rel="noopener">Makaleyi aç</a>` : ''}</div></li>`;
  }).join('');
  $('#notes').innerHTML = (rep.notes || []).map((n) => `<li>${esc(n)}</li>`).join('');
  $('#notes-box').hidden = !(rep.notes || []).length;
}
$('#src-list').addEventListener('click', (e) => {
  if (e.target.closest('a')) return;
  e.target.closest('li')?.classList.toggle('open');
});

function openReport(rep) {
  current = rep;
  trail.innerHTML = '';
  renderPaper(rep); renderRail(rep);
  $('#toolbar').hidden = false; $('#revise').hidden = false;
  $('#tab-rapor').hidden = false;
  location.hash = '#rapor';
}

// Kaynak kartı
const pop = $('#pop');
paper.addEventListener('click', (e) => {
  const c = e.target.closest('.cite');
  if (!c || paper.isContentEditable || !current) return;
  e.stopPropagation();
  const map = sourceMap(current);
  pop.innerHTML = c.dataset.ids.split(',').map((id) => map.get(id)).filter(Boolean).map((s) => {
    const link = sourceLink(s);
    return `<div class="one"><b>${esc(s.title)}</b><div>${esc(inText(s))}${s.journal ? ', <i>' + esc(s.journal) + '</i>' : ''}</div><p>${esc((s.note || s.abstract || '').slice(0, 320))}${(s.note || s.abstract || '').length > 320 ? '…' : ''}</p>${link ? `<a href="${esc(link)}" target="_blank" rel="noopener">Makaleyi aç</a>` : ''}</div>`;
  }).join('');
  pop.hidden = false; pop.dataset.t = Date.now();
  const r = c.getBoundingClientRect();
  const w = pop.offsetWidth, h = pop.offsetHeight;
  pop.style.left = Math.max(12, Math.min(r.left, innerWidth - w - 12)) + 'px';
  pop.style.top = (r.bottom + h + 12 < innerHeight ? r.bottom + 8 : Math.max(12, r.top - h - 8)) + 'px';
});
document.addEventListener('click', (e) => { if (!pop.hidden && !pop.contains(e.target)) pop.hidden = true; });
window.addEventListener('scroll', () => { if (Date.now() - (+pop.dataset.t || 0) > 400) pop.hidden = true; }, { passive: true });

// ---------- Ana akış ----------
let busy = false;
form.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (busy) return;
  if (!settings.key) { location.hash = '#ayarlar'; toast('Önce Gemini API anahtarını gir.', true); return; }
  const fd = readForm();
  const text = caseText(fd);
  const opts = { kind: fd.kind, audience: fd.audience, voice: fd.voice, length: fd.length, styleSample: settings.style };
  busy = true; $('#go').disabled = true;

  const rep = { id: Date.now().toString(36), created: new Date().toISOString(), form: fd, opts, md: '', notes: [], sources: [], model: '' };
  current = rep;
  trail.innerHTML = ''; paper.innerHTML = ''; $('#src-list').innerHTML = ''; $('#notes-box').hidden = true;
  $('#toolbar').hidden = true; $('#revise').hidden = true;
  $('#tab-rapor').hidden = false; location.hash = '#rapor';

  try {
    const fileParts = await Promise.all(attachments.map((a) => fileToPart(a.file)));

    // 1. Vakayı oku, arama sorgularını çıkar
    const s1 = step('Vaka okunuyor');
    let plan = { profil: '', sorgular: [] };
    try {
      const r = await generate(settings.key, { system: PLANNER_SYSTEM, parts: [{ text }, ...fileParts], json: true, temperature: 0.3, maxTokens: 4096 }, { chain: FAST_CHAIN });
      plan = JSON.parse(r.text.replace(/^```(json)?|```$/g, '').trim());
      s1.ok((plan.alanlar || []).slice(0, 3).join(', '));
    } catch (err) {
      s1.err('genel sorgularla devam');
      plan.sorgular = ['Ayres Sensory Integration children', 'sensory integration therapy randomized', 'sensory processing occupational therapy children participation'];
    }
    if (!plan.sorgular?.length) plan.sorgular = ['Ayres Sensory Integration children'];

    // 2. PubMed taraması
    const s2 = step('PubMed taranıyor');
    let pub = [];
    try {
      let n = 0;
      pub = await searchPubMed(plan.sorgular.slice(0, 6), { onLog: () => s2.note(`${++n}/${Math.min(6, plan.sorgular.length)} sorgu`) });
      s2.ok(`${pub.length} makale`);
    } catch { s2.err('ulaşılamadı, temel kaynaklarla devam'); }
    rep.sources = [...CORE, ...ownSources.map((s) => ({ ...s })), ...pub];
    renderRail(rep);

    // 3. Yazım
    const s3 = step('Rapor yazılıyor');
    let last = 0;
    const res = await stream(settings.key, { system: writerSystem(opts), parts: [{ text: writerUser(text, rep.sources, plan.profil) }, ...fileParts], temperature: 0.9, maxTokens: 24000 }, {
      chain: WRITER_CHAIN, preferred: settings.writer || undefined,
      onModel: (m) => s3.note(m),
      onText: (full) => {
        rep.md = splitNotes(full).body;
        const now = Date.now();
        if (now - last > 120) { last = now; renderPaper(rep, { streaming: true }); }
      },
    });
    rep.model = res.model;
    let { body, notes } = splitNotes(res.text);
    rep.md = body; rep.notes = notes;
    s3.ok(res.model + (res.finish === 'MAX_TOKENS' ? ', yarıda kesildi' : ''));

    // 4. Editör turu: kalıp ifadeleri, -maktadır zincirlerini, etiketli maddeleri ayıklar
    renderPaper(rep);
    const s4 = step('İnsan eli turu');
    try {
      const p = await generate(settings.key, { system: POLISH_SYSTEM, parts: [{ text: body }], temperature: 0.7, maxTokens: 24000 }, { chain: WRITER_CHAIN, preferred: res.model });
      const pol = splitNotes(p.text).body;
      const map = sourceMap(rep);
      const before = usedIds(body, map), after = usedIds(pol, map);
      if (before.every((i) => after.includes(i)) && pol.length > body.length * 0.75) { rep.md = pol; s4.ok(`${styleScore(body)} kalıp ${styleScore(pol)} kalıba indi`); }
      else s4.ok('kaynak kaybı riski, ilk metin korundu');
    } catch { s4.err('atlandı'); }

    const map = sourceMap(rep);
    step('Kaynakça').ok(`${usedIds(rep.md, map).length} kaynak`);
    renderPaper(rep); renderRail(rep);
    $('#toolbar').hidden = false; $('#revise').hidden = false;
    saveReport(rep);
    toast('Rapor hazır ve arşive kaydedildi.');
  } catch (err) {
    const li = trail.querySelector('li.run');
    if (li) { li.className = 'err'; li.insertAdjacentHTML('beforeend', ` <em>${esc(err.message)}</em>`); }
    toast(err.message, true);
    if (rep.md) { renderPaper(rep); $('#toolbar').hidden = false; }
  } finally {
    busy = false; $('#go').disabled = false;
  }
});

// Kalıp sayacı: yasaklı ifadeler + art arda -maktadır + "Bu durum" açılışları
function styleScore(t) {
  const low = t.toLocaleLowerCase('tr');
  let n = BANNED_PHRASES.reduce((a, b) => a + low.split(b).length - 1, 0);
  n += (low.match(/m[ae]kt[ae]d[ıi]r\./g) || []).length > 4 ? (low.match(/m[ae]kt[ae]d[ıi]r\./g).length - 4) : 0;
  n += (t.match(/(^|\. )Bu durum/g) || []).length;
  n += (t.match(/^[-*]\s+\*{0,2}[A-ZÇĞİÖŞÜ][^:\n]{2,30}:/gm) || []).length;
  return n;
}

// ---------- Yeniden yazma ----------
$('#revise').addEventListener('submit', async (e) => {
  e.preventDefault();
  const ask = $('#revise-in').value.trim();
  if (!ask || !current || busy) return;
  if (paper.isContentEditable) toggleEdit();
  busy = true;
  const btn = $('#revise button'); btn.disabled = true;
  const prev = current.md;
  const s = step('Yeniden yazılıyor');
  try {
    const fd = current.form;
    const user = `${writerUser(caseTextFromSaved(fd), current.sources, '')}\n\n# MEVCUT RAPOR\n${current.md}\n\n# TERAPİSTİN İSTEĞİ\n${ask}`;
    let last = 0;
    const res = await stream(settings.key, { system: writerSystem(current.opts) + '\n\n' + REVISE_SYSTEM, parts: [{ text: user }], temperature: 0.8, maxTokens: 24000 }, {
      chain: WRITER_CHAIN, preferred: current.model || settings.writer || undefined,
      onText: (full) => { current.md = splitNotes(full).body; if (Date.now() - last > 120) { last = Date.now(); renderPaper(current, { streaming: true }); } },
    });
    const { body, notes } = splitNotes(res.text);
    current.md = body; current.notes = notes;
    renderPaper(current); renderRail(current); saveReport(current);
    $('#revise-in').value = '';
    s.ok(res.model);
  } catch (err) {
    current.md = prev; renderPaper(current);
    s.err(err.message); toast(err.message, true);
  }
  busy = false; btn.disabled = false;
});

// Arşivden açılan raporda ekler yok; notları yeniden kur
function caseTextFromSaved(fd) {
  const keep = attachments; attachments = [];
  const t = caseText({ ...fd, tools: fd.tools || [] });
  attachments = keep;
  return t;
}

// ---------- Araç çubuğu ----------
function toggleEdit() {
  const body = $('#body', paper);
  if (!body) return;
  const on = body.isContentEditable;
  if (on) {
    body.contentEditable = 'false'; paper.removeAttribute('contenteditable');
    current.md = htmlToMd(body);
    renderPaper(current); renderRail(current); saveReport(current);
    toast('Değişiklikler kaydedildi.');
  } else {
    body.contentEditable = 'true'; paper.setAttribute('contenteditable', 'true');
    $$('.refs, .head, .sign', paper).forEach((el) => (el.contentEditable = 'false'));
    body.focus();
  }
  $('#b-edit').setAttribute('aria-pressed', String(!on));
  $('#b-edit').textContent = on ? 'Elle düzenle' : 'Düzenlemeyi bitir';
}
$('#b-edit').addEventListener('click', toggleEdit);
$('#b-print').addEventListener('click', () => window.print());
$('#b-copy').addEventListener('click', async () => {
  try { await navigator.clipboard.writeText(paper.innerText); toast('Rapor panoya kopyalandı.'); }
  catch { toast('Kopyalanamadı. Metni seçip elle kopyala.', true); }
});
$('#b-word').addEventListener('click', () => {
  const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
    body{font-family:Cambria,Georgia,serif;font-size:11.5pt;line-height:1.5;color:#222}
    h1{font-size:17pt;margin:0} h2{font-size:13pt;color:#2E5B4F;margin:18pt 0 4pt} h3{font-size:11.5pt;font-style:italic;margin:10pt 0 2pt}
    dt{color:#666;font-size:9pt} dd{margin:0 0 4pt;font-weight:bold} .who{color:#666;font-size:10pt}
    .refs li{margin-bottom:6pt} .refs ol{list-style:none;padding:0} a{color:#2E5B4F}
  </style></head><body>${paper.innerHTML}</body></html>`;
  const blob = new Blob(['\ufeff', html], { type: 'application/msword' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `ergoterapi-raporu-${(current?.form.initials || 'danisan').replace(/[^\wçğıöşüÇĞİÖŞÜ]+/g, '')}-${(current?.created || '').slice(0, 10)}.doc`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
});

// ---------- Arşiv ----------
function renderArchive() {
  const all = loadReports();
  $('#archive').innerHTML = all.length ? all.map((r) => `<li data-id="${r.id}"><div class="t"><b>${esc(r.form.initials || 'Adsız')}${r.form.age ? ', ' + esc(r.form.age) : ''}</b><span>${TITLES[r.opts.kind] || ''}, ${fmtDate(r.created)}${r.form.diagnosis ? ', ' + esc(r.form.diagnosis) : ''}</span></div><button class="ghost" data-del="${r.id}">Sil</button></li>`).join('')
    : '<li class="empty">Henüz rapor yok. Yeni rapor sekmesinden ilkini yaz.</li>';
}
$('#archive').addEventListener('click', (e) => {
  const del = e.target.closest('[data-del]');
  if (del) {
    const li = del.closest('li');
    if (del.dataset.armed) { localStorage.setItem(LS_REP, JSON.stringify(loadReports().filter((r) => r.id !== del.dataset.del))); renderArchive(); return; }
    del.dataset.armed = '1'; del.textContent = 'Emin misin? Sil'; setTimeout(() => { if (li.isConnected) { delete del.dataset.armed; del.textContent = 'Sil'; } }, 3000);
    return;
  }
  const t = e.target.closest('.t');
  if (t) { const r = loadReports().find((x) => x.id === t.parentElement.dataset.id); if (r) openReport(r); }
});

// ---------- Ayarlar ----------
const sf = $('#settings');
for (const k of ['key', 'therapist', 'clinic', 'style']) sf[k].value = settings[k] || '';
function fillModels(models) {
  const sel = $('#writer-sel');
  sel.innerHTML = '<option value="">Otomatik (en iyisini dene)</option>' + models.map((m) => `<option value="${esc(m.id)}">${esc(m.name)}</option>`).join('');
  sel.value = settings.writer || '';
}
if (settings.writer) fillModels([{ id: settings.writer, name: settings.writer }]);
$('#test-key').addEventListener('click', async () => {
  const key = sf.key.value.trim();
  if (!key) { $('#key-state').textContent = 'Önce anahtarı yapıştır.'; return; }
  $('#key-state').textContent = 'Deneniyor...';
  try {
    const models = await listModels(key);
    fillModels(models);
    const r = await generate(key, { parts: [{ text: 'Yalnızca "tamam" yaz.' }], temperature: 0, maxTokens: 512 }, { chain: FAST_CHAIN });
    $('#key-state').textContent = `Anahtar çalışıyor (${r.model}).`;
  } catch (err) { $('#key-state').textContent = err.message; }
});
sf.addEventListener('submit', (e) => {
  e.preventDefault();
  settings.key = sf.key.value.trim(); settings.writer = sf.writer.value;
  settings.therapist = sf.therapist.value.trim(); settings.clinic = sf.clinic.value.trim(); settings.style = sf.style.value.trim();
  saveSettings();
  $('#saved').hidden = false; setTimeout(() => ($('#saved').hidden = true), 2000);
  if (current) renderPaper(current);
});

route();
