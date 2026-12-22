// This module has no access to the report state or Gemini client.
import {CORE} from './sources.js';
const $=id=>document.getElementById(id);
const key='salincak.reading';
const form=$('research'), status=$('status'), next=$('more');
let saved=[], results=[], search, offset=0, loading=false;
try {
  const list=JSON.parse(localStorage.getItem(key));
  if(Array.isArray(list)) saved=list.filter(a=>/^\d+$/.test(a?.pmid));
} catch { status.textContent='Okuma listesi yüklenemedi.'; }

function element(tag,text) {
  const el=document.createElement(tag);
  el.textContent=text;
  return el;
}
function card(a,inList) {
  const box=element('article','');
  box.className='study';
  box.append(element('b',a.title),element('p',[a.authors,a.journal,a.date].filter(Boolean).join(' · ')));
  const actions=element('div','');
  actions.className='reading-actions';
  function link(label,url) {
    const el=element('a',label+' ↗');
    el.href=url;
    el.target='_blank';
    el.rel='noreferrer';
    actions.append(el);
  }
  if (/^PMC\d+$/.test(a.pmc)) link('Tam metni aç','https://pmc.ncbi.nlm.nih.gov/articles/'+a.pmc+'/');
  if (a.doi) link('Yayıncı','https://doi.org/'+a.doi);
  link('PubMed','https://pubmed.ncbi.nlm.nih.gov/'+a.pmid+'/');
  const exists=saved.some(s=>s.pmid===a.pmid);
  const button=element('button',inList?'Listeden çıkar':exists?'Listede':'Okuma listeme ekle');
  button.className='ghost';
  button.disabled=!inList && exists;
  button.onclick=()=>{
    const updated=inList?saved.filter(s=>s.pmid!==a.pmid):[a,...saved];
    try { localStorage.setItem(key,JSON.stringify(updated)); }
    catch { status.textContent='Tarayıcıya kaydedilemedi. Depolama alanını kontrol et.'; return; }
    saved=updated;
    render();
  };
  actions.append(button);
  box.append(actions);
  return box;
}
function render() {
  $('count').textContent='('+saved.length+')';
  $('selected').replaceChildren(...saved.map(a=>card(a,true)));
  $('results').replaceChildren(...results.map(a=>card(a,false)));
}
async function pubmed(method,params) {
  const url='https://eutils.ncbi.nlm.nih.gov/entrez/eutils/'+method+'.fcgi?'+
    new URLSearchParams({db:'pubmed',retmode:'json',...params});
  const controller=new AbortController();
  const timer=setTimeout(()=>controller.abort(),15000);
  try {
    const response=await fetch(url,{signal:controller.signal,referrerPolicy:'no-referrer'});
    if(!response.ok) throw Error();
    const data=await response.json();
    if(data.error) throw Error();
    return data;
  } finally { clearTimeout(timer); }
}
function record(pmid,r) {
  const id=type=>r.articleids?.find(a=>a.idtype===type)?.value||'';
  return {pmid,title:r.title,authors:r.authors?.map(a=>a.name).join(', '),
    journal:r.fulljournalname||r.source,date:r.pubdate,pmc:id('pmc'),doi:id('doi')};
}
async function load() {
  if(loading || !search) return;
  loading=true;
  const controls=[...form.elements,next];
  controls.forEach(c=>c.disabled=true);
  status.textContent='PubMed taranıyor…';
  try {
    const {esearchresult:r}=await pubmed('esearch',{...search,retstart:offset,retmax:20});
    if(!Array.isArray(r.idlist)||r.error||!r.idlist.every(id=>/^\d+$/.test(id))) throw Error();
    const total=Number(r.count);
    if(r.idlist.length) {
      await new Promise(resolve=>setTimeout(resolve,400));
      const {result}=await pubmed('esummary',{id:r.idlist.join(',')});
      const page=r.idlist.filter(id=>result[id]?.title).map(id=>record(id,result[id]));
      if(!page.length) throw Error();
      results.push(...page.filter(a=>!results.some(s=>s.pmid===a.pmid)));
      offset+=r.idlist.length;
    }
    next.hidden=!r.idlist.length || offset>=Math.min(total,10000);
    status.textContent=total?total.toLocaleString('tr-TR')+' sonuç · '+results.length+' yayın gösteriliyor.':'Yayın bulunamadı. Arama terimlerini veya filtreleri değiştir.';
    render();
  } catch {
    status.textContent='PubMed sonuçları alınamadı. Yeniden dene veya aramayı PubMed’de aç.';
  } finally {
    loading=false;
    controls.forEach(c=>c.disabled=false);
  }
}
form.onsubmit=e=>{
  e.preventDefault();
  if(loading) return;
  const q=$('query').value.trim(), from=$('from-year').value, to=$('to-year').value;
  if(!q || (from && to && Number(from)>Number(to))) {
    status.textContent=!q?'Bir konu veya DOI gir.':'Başlangıç yılı bitiş yılından sonra olamaz.';
    return;
  }
  const doi=q.replace(/^https?:\/\/(?:dx\.)?doi\.org\//i,'');
  let term=/^10\.\d{4,9}\/[^"\s]+$/.test(doi)?'"'+doi+'"[doi]':q;
  if(from||to) term='('+term+') AND ('+(from||1500)+':'+(to||3000)+'[dp])';
  if($('pmc-only').checked) term='('+term+') AND "pubmed pmc"[filter]';
  search={term,sort:$('order').value};
  $('external').href='https://pubmed.ncbi.nlm.nih.gov/?term='+encodeURIComponent(term);
  $('external').hidden=false;
  results=[];offset=0;next.hidden=true;render();
  load();
};
next.onclick=load;
for(const a of CORE.filter(a=>a.doi)) $('library').add(new Option(a.year+' · '+a.title,a.doi));
$('library').onchange=()=>{
  if(!$('library').value) return;
  $('query').value=$('library').value;
  $('library').value='';
  form.requestSubmit();
};
render();
