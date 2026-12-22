// No case text or arbitrary search string is sent to either database.
export const TOPICS = {
  asi: 'Ayres Sensory Integration',
  praxis: 'praxis motor planning occupational therapy children',
  vestibular: 'vestibular processing postural control children',
  sensory: 'sensory processing participation children occupational therapy',
  daily: 'occupational therapy activities of daily living children',
};
const ncbi = 'https://eutils.ncbi.nlm.nih.gov/entrez/eutils/';
const invalid = 'Kayıt doğrulanamadı. Kaynak eklenmedi.';
const unavailable = 'Veritabanına erişilemedi. Daha sonra tekrar dene.';
const clean = s => String(s ?? '').replace(/\s+/g, ' ').trim();
const norm = s => clean(s).normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
export function doiOf(raw) {
  const doi = clean(raw).replace(/^(?:https?:\/\/(?:dx\.)?doi\.org\/|doi:\s*)/i, '').toLowerCase();
  if (!/^10\.\d{4,9}\/[-._;()/:a-z0-9]+$/.test(doi)) throw Error('Geçerli bir makale DOI numarası gir.');
  return doi;
}
async function request(url, xml = false) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);
  try {
    const response = await fetch(url, { signal: controller.signal, referrerPolicy: 'no-referrer' });
    if (!response.ok) throw Error();
    return await (xml ? response.text() : response.json());
  } catch { throw Error(unavailable); }
  finally { clearTimeout(timer); }
}
// PubMed "The American journal of occupational therapy : official publication..." verir; APA için düzelt.
const SMALL = new Set(['of','and','in','the','for','on','to','a','an','at','with','de','la']);
export function journalCase(j) {
  j = j.split(' : ')[0].replace(/\s*\(.*?\)\s*$/, '').trim();
  return j.split(' ').map((w,i)=>i>0 && SMALL.has(w.toLowerCase()) ? w.toLowerCase() : w.charAt(0).toUpperCase()+w.slice(1)).join(' ');
}
const text = (node, selector) => clean(node.querySelector(selector)?.textContent);
export function parseRecord(record) {
  const article = record.querySelector('MedlineCitation > Article');
  if (!article || record.querySelector('parsererror')) throw Error(invalid);
  const types = [...article.querySelectorAll('PublicationType')].map(t => t.textContent);
  const flags = [...record.querySelectorAll('CommentsCorrections')].map(n => n.getAttribute('RefType'));
  if ([...types,...flags].some(t => /retract|concern|errat|correct|withdraw/i.test(t))) throw Error(invalid);
  const design = types.find(t => /^(randomized controlled trial|systematic review|meta-analysis|clinical trial|controlled clinical trial|observational study|comparative study|multicenter study)$/i.test(t)) || types.find(t=>/^(review|case reports|journal article|evaluation study|validation study)$/i.test(t));
  if (!design || types.some(t=>/editorial|comment|letter|protocol|preprint/i.test(t))) throw Error(invalid);
  const doi = doiOf(text(record,'PubmedData > ArticleIdList > ArticleId[IdType="doi"]') || text(article,'ELocationID[EIdType="doi"]'));
  const other = text(article, 'ELocationID[EIdType="doi"]');
  if (other && doiOf(other) !== doi) throw Error(invalid);
  const pmid = text(record,'MedlineCitation > PMID');
  const title = text(article,'ArticleTitle');
  const journal = journalCase(text(article,'Journal > Title'));
  const year = text(article,'JournalIssue > PubDate > Year') || text(article,'ArticleDate > Year');
  const author = text(article,'AuthorList > Author:first-child > LastName');
  const abstract = [...article.querySelectorAll('Abstract > AbstractText')]
    .filter(n => clean(n.textContent)).map(n => ({label: clean(n.getAttribute('Label')), body: clean(n.textContent)}));
  if (!/^\d+$/.test(pmid) || !norm(title) || !journal || !/^\d{4}$/.test(year) || !norm(author) || !abstract.length) throw Error(invalid);
  const authors = [...article.querySelectorAll('AuthorList > Author')].map(n=>{
    const surname = text(n,'LastName');
    return surname ? surname+', '+[...text(n,'Initials')].map(i=>i+'.').join(' ') : text(n,'CollectiveName');
  }).filter(Boolean);
  const volume=text(article,'JournalIssue > Volume'), issue=text(article,'JournalIssue > Issue'), pages=text(article,'Pagination > MedlinePgn');
  return {authors,volume,issue,pages,doi, pmid, title, journal, year, author, design, abstract, checkedAt:new Date().toISOString()};
}
export function verify(article, cross) {
  const years = ['published-print','published-online','issued','published'].map(key=>String(cross?.[key]?.['date-parts']?.[0]?.[0]));
  if (cross?.type !== 'journal-article' || doiOf(cross.DOI) !== article.doi ||
      !years.some(y=>/^\d{4}$/.test(y) && Math.abs(Number(y)-Number(article.year))<=1) ||
      cross['update-to']?.length || cross['updated-by']?.length) throw Error(invalid);
  return article;
}
export const concepts = ['autism','children','preschool','adolescents','cerebral palsy','developmental coordination disorder','ADHD','motor planning','postural control','balance','bilateral coordination','fine motor skills','gross motor skills','praxis','vestibular','proprioception','tactile sensitivity','sensory processing','sensory modulation','sensory integration','Ayres Sensory Integration','occupational therapy','dressing','self care','activities of daily living','participation','play','feeding','food selectivity','sleep','school','handwriting','goal attainment','family','visual motor integration','executive function','motor skills','attention','social participation','interoception','routine','anxiety','self regulation','motor development','swing','gravitational insecurity'];
export function queryTerms(groups) {
  if (!Array.isArray(groups)) return [];
  return [...new Set(groups.filter(Array.isArray).map(group=>[...new Set(group.filter(x=>concepts.includes(x)))].slice(0,4))
    .filter(g=>g.length>=2).map(g=>g.join(' ')))].slice(0,3);
}
export async function lookup({doi, topic, groups, library=[]}) {
  const exact = doi ? doiOf(doi) : '';
  const terms=exact ? ['"'+exact+'"[doi]'] : queryTerms(groups);
  if (!terms.length && Object.hasOwn(TOPICS,topic)) terms.push(TOPICS[topic]);
  if (library.length) terms.unshift(library.map(d=>'"'+doiOf(d)+'"[doi]').join(' OR '));
  if (!terms.length) throw Error('Bir konu seç.');
  const ids=[];
  let failed=false;
  for (const [index,query] of terms.entries()) {
    if(index) await new Promise(resolve=>setTimeout(resolve,400));
    const term=exact?query:'('+query+') AND hasabstract';
    try {
      const result = await request(ncbi+'esearch.fcgi?db=pubmed&retmode=json&sort=relevance&retmax=8&term='+encodeURIComponent(term));
      const found=result?.esearchresult?.idlist;
      if (!Array.isArray(found)||result.error||!found.every(id=>/^\d+$/.test(id))) throw Error(unavailable);
      for (const id of found.slice(0,index===0 && library.length ? 8 : terms.length>1 ? 4 : 8)) if(!ids.includes(id)) ids.push(id);
    } catch { failed=true; }
  }
  if (!ids.length && failed) throw Error(unavailable);
  if (!ids.length) return {items:[], skipped:0};
  await new Promise(resolve=>setTimeout(resolve,400));
  const xml = await request(ncbi+'efetch.fcgi?db=pubmed&retmode=xml&id='+ids.join(','), true);
  const doc = new DOMParser().parseFromString(xml,'application/xml');
  if (doc.documentElement.nodeName !== 'PubmedArticleSet' || doc.querySelector('parsererror, ERROR')) throw Error(unavailable);
  const items = [];
  const candidates=[];
  for (const node of doc.querySelectorAll('PubmedArticle')) {
    try {
      const a = parseRecord(node);
      if (!ids.includes(a.pmid) || (exact && a.doi !== exact) || candidates.some(s=>s.doi===a.doi)) continue;
      candidates.push(a);
    } catch (error) { if (error.message===unavailable) failed=true; }
  }
  // Bound concurrent requests and keep PubMed ordering.
  for (let i=0;i<candidates.length;i+=3) {
    const batch=await Promise.all(candidates.slice(i,i+3).map(async a=>{
      try {
        const data=await request('https://api.crossref.org/works/'+encodeURIComponent(a.doi));
        return verify(a,data.message);
      } catch(error) { if(error.message===unavailable) failed=true; }
    }));
    items.push(...batch.filter(Boolean));
  }
  if (!items.length && failed) throw Error(unavailable);
  return {items, skipped:ids.length-items.length, failed};
}

// Keep the complete record in the reader. Both model calls get the same excerpt.
export const ABSTRACT_LIMIT = 3000;
export function excerpt(source) {
  if (source.kind !== 'article' || !source.checkedAt || !source.doi ||
      !/^\d+$/.test(source.pmid) || typeof source.abstract !== 'string') return '';
  const text = source.abstract.trim();
  if (text.length <= ABSTRACT_LIMIT) return text;
  const gap = '\n[… kısaltıldı …]\n';
  const half = Math.floor((ABSTRACT_LIMIT-gap.length)/2);
  const start = text.slice(0,half).match(/^[\s\S]*[.!?](?=\s)/)?.[0];
  const end = text.slice(-half).match(/[.!?]\s+([\s\S]+)$/)?.[1];
  return start && end ? start+gap+end : '';
}
