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
  assert.equal(check('Kuram [[C1,P1]]'),0);assert(check('[[U5]]'));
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
