// Salıncak: kaynak katmanı
// Temel ASI kitaplığı (künyeler Crossref'ten doğrulandı, 21 Ara 2026), PubMed taraması, DOI ile ekleme.

export const CORE = [
  { id: 'C1', kind: 'book', authors: ['Ayres, A. J.'], year: 1972,
    title: 'Sensory integration and learning disorders', publisher: 'Western Psychological Services',
    note: 'Ayres Duyu Bütünleme kuramının temel metni. Duyusal bütünleme sorunlarıyla öğrenme güçlükleri arasındaki ilişkiyi kurar; vestibüler, dokunsal ve proprioseptif sistemlerin praksis ve akademik öğrenmeye katkısını tanımlar.' },
  { id: 'C2', kind: 'book', authors: ['Ayres, A. J.'], year: 2005,
    title: 'Sensory integration and the child: Understanding hidden sensory challenges (25th anniversary ed.)', publisher: 'Western Psychological Services',
    note: 'Kuramın klinisyen ve aileler için açıklaması. Duyusal bütünlemenin gelişimsel seyri, yerçekimi güvensizliği, dokunsal savunma, dispraksi gibi durumların çocuğun davranışına ve günlük yaşamına yansıması.' },
  { id: 'C3', kind: 'book', authors: ['Bundy, A. C.', 'Lane, S. J.'], editors: true, year: 2020,
    title: 'Sensory integration: Theory and practice (3rd ed.)', publisher: 'F. A. Davis',
    note: 'Duyu bütünleme kuramı, değerlendirme (SIPT, EASI, klinik gözlemler) ve müdahale planlaması üzerine güncel temel kitap. Duyusal modülasyon, ayırt etme ve praksis kavramlarının ayrımı.' },
  { id: 'C4', kind: 'book', authors: ['Schaaf, R. C.', 'Mailloux, Z.'], year: 2015,
    title: "Clinician's guide for implementing Ayres Sensory Integration: Promoting participation for children with autism", publisher: 'AOTA Press',
    note: 'ASI uygulama rehberi: veri temelli karar verme süreci, değerlendirmeden hipoteze, katılım odaklı hedef yazımı, Hedefe Ulaşma Ölçeği (GAS) kullanımı, aile ile iş birliği.' },
  { id: 'C5', kind: 'article', authors: ['Parham, L. D.', 'Cohn, E. S.', 'Spitzer, S.', 'Koomar, J. A.', 'Miller, L. J.', 'Burke, J. P.', 'Brett-Green, B.', 'Mailloux, Z.', 'May-Benson, T. A.', 'Roley, S. S.', 'Schaaf, R. C.', 'Schoen, S. A.', 'Summers, C. A.'], year: 2007,
    title: 'Fidelity in sensory integration intervention research', journal: 'American Journal of Occupational Therapy', volume: '61', issue: '2', pages: '216–227', doi: '10.5014/ajot.61.2.216',
    note: 'Duyu bütünleme müdahale araştırmalarında uygulamanın kurama sadık olmamasının sonuçları belirsizleştirdiğini gösterir; ASI\'nin temel terapötik öğelerini tanımlar.' },
  { id: 'C6', kind: 'article', authors: ['Parham, L. D.', 'Roley, S. S.', 'May-Benson, T. A.', 'Koomar, J.', 'Brett-Green, B.', 'Burke, J. P.', 'Cohn, E. S.', 'Mailloux, Z.', 'Miller, L. J.', 'Schaaf, R. C.'], year: 2011,
    title: 'Development of a fidelity measure for research on the effectiveness of the Ayres Sensory Integration® intervention', journal: 'American Journal of Occupational Therapy', volume: '65', issue: '2', pages: '133–142', doi: '10.5014/ajot.2011.000745',
    note: 'ASI Sadakat Ölçütü: yapısal öğeler (terapist yeterliği, asılı ekipmanlı oda, değerlendirme ve aile görüşmesi) ve terapötik süreç öğeleri: duyusal fırsat sunma, uygun ölçüde zorlama, etkinlik seçiminde iş birliği, kendini organize etmeye rehberlik, optimal uyarılmışlığı destekleme, oyun bağlamı, başarıyı en üst düzeye çıkarma, fiziksel güvenlik, odayı katılıma uygun düzenleme, terapötik ittifak.' },
  { id: 'C7', kind: 'article', authors: ['Mailloux, Z.', 'Mulligan, S.', 'Roley, S. S.', 'Blanche, E.', 'Cermak, S.', 'Coleman, G. G.', 'Bodison, S.', 'Lane, C. J.'], year: 2011,
    title: 'Verification and clarification of patterns of sensory integrative dysfunction', journal: 'American Journal of Occupational Therapy', volume: '65', issue: '2', pages: '143–151', doi: '10.5014/ajot.2011.000752',
    note: 'SIPT verisi ve klinik ölçümlerle duyusal bütünleme sorunlarının örüntülerini doğrular: görsel dispraksi, somatodispraksi, vestibüler ve proprioseptif bilateral bütünleme ve sekanslama güçlüğü, dokunsal ve görsel aşırı duyarlılık örüntüleri.' },
  { id: 'C8', kind: 'article', authors: ['Schaaf, R. C.', 'Benevides, T.', 'Mailloux, Z.', 'Faller, P.', 'Hunt, J.', 'van Hooydonk, E.', 'Freeman, R.', 'Leiby, B.', 'Sendecki, J.', 'Kelly, D.'], year: 2014,
    title: 'An intervention for sensory difficulties in children with autism: A randomized trial', journal: 'Journal of Autism and Developmental Disorders', volume: '44', issue: '7', pages: '1493–1506', doi: '10.1007/s10803-013-1983-8',
    note: '4–8 yaş otizmli 32 çocukla randomize kontrollü çalışma. Haftada 3 seans, 10 hafta (30 seans) ASI alan grup, Hedefe Ulaşma Ölçeği puanlarında ve öz bakım ile sosyal işlevde bakım veren yardımının azalmasında olağan bakım grubundan daha fazla ilerleme gösterdi.' },
  { id: 'C9', kind: 'article', authors: ['Pfeiffer, B. A.', 'Koenig, K.', 'Kinnealey, M.', 'Sheppard, M.', 'Henderson, L.'], year: 2011,
    title: 'Effectiveness of sensory integration interventions in children with autism spectrum disorders: A pilot study', journal: 'American Journal of Occupational Therapy', volume: '65', issue: '1', pages: '76–85', doi: '10.5014/ajot.2011.09205',
    note: 'Otizmli çocuklarda duyu bütünleme müdahalesini ince motor müdahale ile karşılaştıran pilot çalışma; duyu bütünleme grubunda bireysel hedeflere ulaşmada (GAS) daha fazla ilerleme ve otistik davranışlarda azalma.' },
  { id: 'C10', kind: 'article', authors: ['Schaaf, R. C.', 'Dumont, R. L.', 'Arbesman, M.', 'May-Benson, T. A.'], year: 2018,
    title: 'Efficacy of occupational therapy using Ayres Sensory Integration®: A systematic review', journal: 'American Journal of Occupational Therapy', volume: '72', issue: '1', pages: '7201190010p1–7201190010p10', doi: '10.5014/ajot.2018.028431',
    note: 'ASI etkililiğine dair sistematik derleme: otizmli çocuklarda bireyselleştirilmiş hedeflere ulaşmada (GAS) güçlü kanıt; öz bakım ve sosyal katılımda bakım veren yardımının azalmasında daha sınırlı kanıt; diğer sonuçlar için kanıt yetersiz.' },
  { id: 'C11', kind: 'article', authors: ['Kilroy, E.', 'Aziz-Zadeh, L.', 'Cermak, S.'], year: 2019,
    title: 'Ayres theories of autism and sensory integration revisited: What contemporary neuroscience has to say', journal: 'Brain Sciences', volume: '9', issue: '3', pages: '68', doi: '10.3390/brainsci9030068',
    note: 'Ayres\'in otizm ve duyusal bütünleme hipotezlerini güncel nörobilim bulgularıyla karşılaştırır: duyusal modülasyon, multisensoriyel bütünleme ve praksis ile ilgili beyin mekanizmaları.' },
  { id: 'C12', kind: 'article', authors: ['Omairi, C.', 'Mailloux, Z.', 'Antoniuk, S. A.', 'Schaaf, R.'], year: 2022,
    title: 'Occupational therapy using Ayres Sensory Integration®: A randomized controlled trial in Brazil', journal: 'American Journal of Occupational Therapy', volume: '76', issue: '4', pages: '7604205160', doi: '10.5014/ajot.2022.048249',
    note: 'Brezilya\'da otizmli çocuklarla randomize kontrollü çalışma; ASI alan grupta bireysel hedeflere ulaşma ve günlük yaşam becerilerinde bakım veren yardımı ölçütlerinde olağan bakıma göre daha fazla ilerleme. Kültürler arası tekrar.' },
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const EUTILS = 'https://eutils.ncbi.nlm.nih.gov/entrez/eutils';

// PubMed: her sorgu için PMID topla, sonra özetleriyle getir.
export async function searchPubMed(queries, { perQuery = 6, max = 22, onLog } = {}) {
  const pmids = [];
  for (const q of queries) {
    const term = `(${q}) AND hasabstract AND ("2005"[dp] : "3000"[dp])`;
    const url = `${EUTILS}/esearch.fcgi?db=pubmed&retmode=json&sort=relevance&retmax=${perQuery}&term=${encodeURIComponent(term)}`;
    try {
      const r = await fetch(url);
      const j = await r.json();
      const ids = j?.esearchresult?.idlist || [];
      onLog?.(q, ids.length);
      for (const id of ids) if (!pmids.includes(id)) pmids.push(id);
    } catch (e) {
      onLog?.(q, -1);
    }
    await sleep(380); // anahtarsız PubMed sınırı: saniyede 3 istek
  }
  const ids = pmids.slice(0, max);
  if (!ids.length) return [];
  const r = await fetch(`${EUTILS}/efetch.fcgi?db=pubmed&retmode=xml&id=${ids.join(',')}`);
  const xml = new DOMParser().parseFromString(await r.text(), 'text/xml');
  const out = [];
  const seen = new Set(CORE.flatMap((c) => [c.doi?.toLowerCase(), normTitle(c.title)]).filter(Boolean));
  xml.querySelectorAll('PubmedArticle').forEach((a) => {
    const art = parseArticle(a);
    if (!art) return;
    const keys = [art.doi?.toLowerCase(), normTitle(art.title)].filter(Boolean);
    if (keys.some((k) => seen.has(k))) return; // temel kitaplıkta zaten var
    keys.forEach((k) => seen.add(k));
    out.push({ ...art, id: 'P' + (out.length + 1) });
  });
  return out;
}

export const normTitle = (t) => (t || '').toLowerCase().replace(/[^a-z0-9]+/g, '');

function txt(el, sel) {
  const n = sel ? el.querySelector(sel) : el;
  return n ? n.textContent.replace(/\s+/g, ' ').trim() : '';
}

// PubMed dergi adı "The American journal of occupational therapy : official publication..." gelir; APA için düzelt.
const SMALL = new Set(['of', 'and', 'in', 'the', 'for', 'on', 'to', 'a', 'an', 'at', 'with', 'de', 'la']);
function journalCase(j) {
  j = j.split(' : ')[0].replace(/\s*\(.*?\)\s*$/, '').trim();
  return j.split(' ').map((w, i) => (i > 0 && SMALL.has(w.toLowerCase()) ? w.toLowerCase() : w.charAt(0).toUpperCase() + w.slice(1))).join(' ');
}

function parseArticle(a) {
  const title = txt(a, 'ArticleTitle').replace(/\.$/, '');
  if (!title) return null;
  const authors = [];
  a.querySelectorAll('AuthorList > Author').forEach((au) => {
    const last = txt(au, 'LastName');
    const ini = txt(au, 'Initials');
    const coll = txt(au, 'CollectiveName');
    if (last) authors.push(`${last}, ${ini.split('').map((c) => c + '.').join(' ')}`);
    else if (coll) authors.push(coll);
  });
  const abs = [...a.querySelectorAll('Abstract > AbstractText')]
    .map((t) => (t.getAttribute('Label') ? t.getAttribute('Label') + ': ' : '') + txt(t))
    .join(' ');
  let year = txt(a, 'JournalIssue PubDate Year') || (txt(a, 'JournalIssue PubDate MedlineDate').match(/\d{4}/) || [''])[0];
  if (!year) year = txt(a, 'ArticleDate Year');
  let doi = '';
  // Yalnız makalenin kendi kimlikleri: ReferenceList içindeki atıfların DOI'leri alınmamalı.
  a.querySelectorAll('MedlineCitation > Article > ELocationID').forEach((x) => { if (x.getAttribute('EIdType') === 'doi') doi = x.textContent.trim(); });
  if (!doi) a.querySelectorAll('PubmedData > ArticleIdList > ArticleId').forEach((x) => { if (x.getAttribute('IdType') === 'doi') doi = x.textContent.trim(); });
  const types = [...a.querySelectorAll('PublicationType')].map((t) => t.textContent);
  return {
    kind: 'article',
    authors,
    year: Number(year) || year,
    title,
    journal: journalCase(txt(a, 'Journal > Title')),
    volume: txt(a, 'JournalIssue > Volume'),
    issue: txt(a, 'JournalIssue > Issue'),
    pages: txt(a, 'Pagination > MedlinePgn').replace('-', '–'),
    doi,
    pmid: txt(a, 'MedlineCitation > PMID'),
    types,
    abstract: abs,
  };
}

// Terapistin kendi eklediği kaynak: DOI → Crossref künyesi.
export async function fetchDOI(raw) {
  const doi = raw.trim().replace(/^https?:\/\/(dx\.)?doi\.org\//i, '').replace(/^doi:\s*/i, '');
  const r = await fetch(`https://api.crossref.org/works/${encodeURIComponent(doi)}`);
  if (!r.ok) throw new Error('Bu DOI Crossref\'te bulunamadı.');
  const m = (await r.json()).message;
  const clean = (s) => (s || '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
  const authors = (m.author || []).map((x) => {
    if (!x.family) return x.name || '';
    const ini = (x.given || '').split(/[\s-]+/).filter(Boolean).map((p) => p[0] + '.').join(' ');
    return `${x.family}, ${ini}`.trim();
  });
  const isBook = /book/.test(m.type || '');
  return {
    kind: isBook ? 'book' : 'article',
    authors,
    year: m.issued?.['date-parts']?.[0]?.[0] || '',
    title: clean(m.title?.[0]),
    journal: clean(m['container-title']?.[0]),
    publisher: m.publisher,
    volume: m.volume || '',
    issue: m.issue || '',
    pages: (m.page || '').replace('-', '–'),
    doi,
    abstract: clean(m.abstract),
    own: true,
  };
}

// APA 7 metin içi ve kaynakça
export function lastName(a) { return a.split(',')[0].trim(); }

export function inText(s) {
  const a = s.authors || [];
  let who;
  if (!a.length) who = s.title.split(' ').slice(0, 3).join(' ');
  else if (a.length === 1) who = lastName(a[0]);
  else if (a.length === 2) who = `${lastName(a[0])} ve ${lastName(a[1])}`;
  else who = `${lastName(a[0])} vd.`;
  return `${who}, ${s.year}`;
}

function apaAuthors(a) {
  if (!a.length) return '';
  if (a.length === 1) return a[0];
  if (a.length <= 20) return a.slice(0, -1).join(', ') + ', & ' + a[a.length - 1];
  return a.slice(0, 19).join(', ') + ', … ' + a[a.length - 1];
}

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// PubMed son sayfanın ortak basamaklarını atabilir (375-81, 1493-506).
// Arşivlenmiş künyeleri de aynı şekilde, yalnız görüntüleme sırasında biçimlendir.
function apaPages(pages) {
  return String(pages).replace(/\b([A-Za-z]*)(\d+)\s*[-–—]\s*([A-Za-z]*)(\d+)\b/g,
    (_, prefix, start, endPrefix, end) => {
      if ((!endPrefix || endPrefix === prefix) && end.length < start.length) {
        const base = 10 ** end.length;
        let last = Math.floor(Number(start) / base) * base + Number(end);
        if (last < Number(start)) last += base;
        end = String(last);
      }
      return prefix + start + '–' + (endPrefix || prefix) + end;
    }).replace(/(\d)\s*[-—]\s*(?=\w*\d)/g, '$1–');
}

export function apaHTML(s) {
  const au = esc(apaAuthors(s.authors || []));
  const auPart = au ? `${au}${s.editors ? ' (Ed.).' : au.endsWith('.') ? '' : '.'}` : '';
  const year = `(${esc(s.year)}).`;
  if (s.kind === 'book') {
    return `${auPart} ${year} <i>${esc(s.title)}</i>. ${esc(s.publisher || '')}.${s.doi ? ` https://doi.org/${esc(s.doi)}` : ''}`;
  }
  const vol = s.volume ? `, <i>${esc(s.volume)}</i>` : '';
  const iss = s.issue ? `(${esc(s.issue)})` : '';
  const pg = s.pages ? `, ${esc(apaPages(s.pages))}` : '';
  const link = s.doi ? ` <a href="https://doi.org/${esc(s.doi)}" target="_blank" rel="noopener">https://doi.org/${esc(s.doi)}</a>`
    : s.pmid ? ` <a href="https://pubmed.ncbi.nlm.nih.gov/${esc(s.pmid)}/" target="_blank" rel="noopener">PMID: ${esc(s.pmid)}</a>` : '';
  return `${auPart} ${year} ${esc(s.title)}. <i>${esc(s.journal)}</i>${vol}${iss}${pg}.${link}`;
}

export function sourceLink(s) {
  if (s.doi) return `https://doi.org/${s.doi}`;
  if (s.pmid) return `https://pubmed.ncbi.nlm.nih.gov/${s.pmid}/`;
  return '';
}
