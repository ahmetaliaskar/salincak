// Run with node --test evidence.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {doiOf, verify, parseRecord, lookup} from './evidence.js';

const record = {doi:'10.1000/test', title:'Example study.', year:'2020', author:'Example'};
const cross = {type:'journal-article', DOI:record.doi, title:['Example Study'], author:[{family:'Example'}], issued:{'date-parts':[[2020]]}};
test('Künye eşleşmesi',()=>{
  assert.equal(doiOf('https://doi.org/10.1000/TEST'),record.doi);
  assert.equal(verify(record,cross),record);
});
test('Hatalı, eksik veya güncellenmiş kayıtlar reddedilir',()=>{
  for(const change of [{DOI:'10.1000/other'}, {issued:{'date-parts':[[2022]]}}, {issued:null}, {type:'book'}, {'update-to':[{}]}, {'updated-by':[{}]}])
    assert.throws(()=>verify(record,{...cross,...change}));
});
test('Konu listesi dışındaki sorgular ağa çıkmaz',async()=>{
  await assert.rejects(lookup({topic:'free-text'}),/konu seç/);
  await assert.rejects(lookup({doi:'not a DOI'}),/DOI/);
});
test('Geri çekilen yayın, yorum ve eksik özet reddedilir',()=>{
  const fields = ['PubmedData > ArticleIdList > ArticleId[IdType="doi"]','MedlineCitation > PMID','ArticleTitle','Journal > Title','JournalIssue > PubDate > Year','AuthorList > Author:first-child > LastName'];
  const values = [record.doi,'1',record.title,'Journal',record.year,record.author];
  const n = textContent=>({textContent,getAttribute:()=>''});
  function article(type,body) {
    return {
      querySelector:s=>s==='MedlineCitation > Article'?article(type,body):nIfPresent(s),
      querySelectorAll:s=>s==='PublicationType'?[n(type)]:s==='Abstract > AbstractText'?[n(body)]:[],
    };
  }
  function nIfPresent(s) {return fields.includes(s)?n(values[fields.indexOf(s)]):null;}
  assert.throws(()=>parseRecord(article('Retracted Publication','example')));
  assert.throws(()=>parseRecord(article('Editorial','example')));
  assert.throws(()=>parseRecord(article('Systematic Review',' ')));
  assert.equal(parseRecord(article('Systematic Review','example')).doi,record.doi);
});

import {queryTerms} from './evidence.js';
test('Çevrimiçi ve basılı yıl farkı, DOI eşleşmesi',()=>{
  for (const y of [2019,2021]) assert.equal(verify(record,{...cross,issued:{'date-parts':[[y]]},title:['Other'],author:[]}),record);
});
test('Kişi bilgisi sorguya girmez',()=>{
  assert.deepEqual(queryTerms([['autism','dressing','STJ-07'],['isim','adres']]),['autism dressing']);
});
