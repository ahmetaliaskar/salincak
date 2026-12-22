import test from 'node:test';
import assert from 'node:assert/strict';
import {inspect} from './guard.js';
const notes='Danışan: STJ-07\nPron 5 sn ve supin 4 sn. Tek ayak 12 saniye. Ayakları yerdeydi. Kuru ve çıtır yiyecek, yoğurt ve muz.';
const check=(s,w=[])=>inspect(s,notes,[{id:'C1'},{id:'P1'}],w).at(-1).issues.length;
test('Vaka kodu, beslenme ve kısaltmalar',()=>{
  assert.equal(check('STJ-07 pron 5 saniye ve supin 4 sn. Kuru ve çıtır yiyecek, yoğurt ve muz.'),0);
  assert(check('12 dakika'));assert(check('7 sn'));assert(check('99'));
});
test('Sayı muafiyeti yalnız hedefte, atıf muafiyeti yok',()=>{
  assert.equal(check('## Hedefler\n- 8 hafta içinde 10 saniye'),0);
  assert(check('## Hedefler\n- 8 hafta [[P9]]'));
  assert(check("## Hedefler\n- 8 hafta\n## Müdahale planı\nHaftada 2 gün 45’er dk"));
  assert(check("## Müdahale planı\n45’er dk"));
});
test('ASI, eksik kaynak ve anlam uyarısı',()=>{
  assert(check('Kuram [[C1,P1]]'));assert(check('[[U5]]'));
  assert(check('Ayakları yerden kesilince ağladı.'));
  assert(check('Gözlem',[{line:1,reason:'Kişi değişmiş.'}]));
});
test('Gerçek denemede notlara eklenen nitelemeler',()=>{
  assert(check('8 dakika kesintisiz katıldı.'));
  assert(check('Her seferinde yardım istedi.'));
  assert(check('Fermuar bir yetişkin tarafından takıldı.'));
  assert(check('Masa başı etkinliğinde sıra bekledi.'));
  assert.equal(check('## Hedef önerileri\n- Ayakları yerden kesilecek şekilde 1 dakika'),0);
});

import {excerpt,ABSTRACT_LIMIT} from './evidence.js';
import {writerUser,writerSystem,REVISE_SYSTEM} from './prompts.js';
const original='Seans gözlemleri: Çocuk rahatsızlık hissettiğini söylemedi. Anne yardım istediğini bildirdi. Oyuna 8 dakika katıldı.';
for(const [text,reason] of [
  ['Çocuk rahatsızlık hissetmediğini ifade etti.',/Olumsuzluk/],
  ['Çocuk rahatsızlık hissettiğini söyledi.',/bildirim/],
  ['Baba yardım istediğini bildirdi.',/kişi/],
  ['Yerinden kalktı.',/eylem/],
  ['Seans öncesi görüşme yapıldı.',/görüşme/],
  ['Oyuna 8 dakika aralıksız katıldı.',/kesintisizlik/],
  ['Oyuna 8 dakika katılmadı.',/Olumsuzluk/],
  ['Oyuna 8 dakika katıldı. Koştu.',/eylem/],
]) test(text,()=>assert.match(inspect(text,original,[])[0].issues.join(' '),reason));
test('Her cümle ayrı eşleşir, ölçü kısaltması korunur',()=>{
  const row=inspect('Anne yardım istediğini bildirdi. Oyuna 8 dk katıldı.',original,[])[0];
  assert.deepEqual(row.issues,[]);
  assert.deepEqual(row.matches.map(m=>m.note),['Anne yardım istediğini bildirdi.','Oyuna 8 dakika katıldı.']);
});
const article={kind:'article',checkedAt:'2026',id:'C7',doi:'10.1234/test',pmid:'123',title:'Study',authors:['Test'],year:2020,note:'Elle yazılan not',abstract:'A pilot study about motor planning.'};
test('Kaynak, satır ve özette geçen kanıt zorunlu',()=>{
  const run=(proof=[],src=article)=>inspect('## ASI çerçevesi ve literatür\nPilot çalışma [[C7]].','',[src],[],proof)[1].issues.length;
  const proof={line:2,id:'C7',quote:article.abstract};
  assert(run()); assert(run([{...proof,line:3}])); assert(run([{...proof,id:'P1'}]));
  assert(run([{...proof,quote:'This is an unrelated quotation.'}]));
  assert(run([proof],{...article,checkedAt:null}));
  assert.equal(run([proof]),0);
  assert(inspect('## Literatür\nAtıfsız iddia.','',[])[1].issues.length);
});
test('Özet sınırı, sonuç ve özgün kayıt korunur',()=>{
  const full={...article,abstract:'First sentence. '+ 'An intermediate sentence. '.repeat(300)+'Final result.'};
  const short=excerpt(full);
  assert(short.length<=ABSTRACT_LIMIT && short.startsWith('First sentence.') && short.endsWith('Final result.'));
  assert(full.abstract.length>ABSTRACT_LIMIT);
  const prompt=writerUser('test',[full,{...article,kind:'book',title:'Book'}]);
  assert(prompt.includes(short));assert.doesNotMatch(prompt,/Elle yazılan not|Book/);
  assert.equal(excerpt({...full,abstract:'x'.repeat(3500)}),'');
});
test('İlk taslak ve revizyon sahne eklemez',()=>{
  for(const p of [writerSystem({}),REVISE_SYSTEM]){
    assert.doesNotMatch(p,/sahne|canlı kılar/i); assert.match(p,/notun cümlesini koru/i);
  }
});
test('Aktaran kişi, soru ve öneriye taşınan olay',()=>{
  assert(inspect('Yardım istedi.','Anne: Yardım istedi.',[])[0].issues.length);
  assert(inspect('Yardım istedi.','Yardım istedi?',[])[0].issues.length);
  assert(inspect('## Öneriler\nYerinden kalktı.',original,[])[1].issues.length);
  assert.equal(inspect('## Öneriler\nBirlikte incelenebilir.',original,[])[1].issues.length,0);
});
