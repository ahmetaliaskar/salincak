// Fail closed when wording changes. Similarity selects a comparison, never proof.
const split = text => text.split(/\n+|(?<=[.!?])\s+/u).map(s=>s.trim()).filter(Boolean);
function tokens(text) {
  return (text.toLocaleLowerCase('tr').match(/\d+(?:[.,]\d+)?|\p{L}+/gu)||[])
    .map(w=>({sn:'saniye',dk:'dakika',defa:'kez'}[w] || w.replace(',','.')));
}
export function noteIndex(notes) {
  // Only strip form labels. A prefix such as “Anne:” belongs to the observation.
  const fields=/^(?:Yaş|Cinsiyet|Tanı \/ ön tanı|Değerlendirme tarihi|Yönlendirme nedeni ve öykü|Kullanılan değerlendirmeler|Test puanları|Seans gözlemleri|Duyusal modülasyon|Dokunsal|Vestibüler|Proprioseptif|Postüral-oküler|Praksis|Bilateral entegrasyon ve sekanslama|Görsel algı \/ görsel-motor|Günlük yaşam ve katılım|Güçlü yanlar ve ilgi alanları|Ailenin öncelikleri|Önceki hedefler ve şimdiki durum|Stajyerin değerlendirmesi|Kararlaştırılan izlem|Kontrol edilen belge metni):[ \t]*/gmu;
  return split(notes.replace(/(?:^|\n)Süpervizöre sorular:[\s\S]*?(?=\n\n|$)/gu,'')
    .replace(/^(?:Danışan|Süpervizöre sorular):[^\n]*/gm,'').replace(fields,''))
    .filter(t=>!t.endsWith('?')).map(text=>({text,words:tokens(text)}))
    .filter(n=>n.words.length);
}
const speakers = /^(anne(si)?|baba(sı)?|aile(si)?|öğretmen(i)?|terapist(i)?|çocuk|danışan|bakıcı(sı)?)$/u;
const negative = /(?:m[ae](?:d[ıi]|mış|miş|z|y[ıi])|m[ıiuü]yor|^değil|^yok)/u;
const speech = /^(?:söyle|bildir|belirt|aktar|anlat|dedi|ifade|demedi)/u;
export const reportedEvent = /(?:^|\s)\p{L}{2,}(?:[dt][ıiuü]|m[ıiuü]ş)(?=[.!?,;]|$)/u;
const action = /(?:[dt][ıiuü]|m[ıiuü]ş|yor|[dt][ıiuü]ğ[ıiuü](?:n[ıiuü])?)$/u;
export function align(body,index) {
  return split(body).map(sentence=>{
    const words=tokens(sentence);
    const set=new Set(words);
    const key=words.join(' ');
    let best, score=0;
    for (const n of index) {
      if (n.words.join(' ')===key) return {sentence,note:n.text,issues:[]};
      const overlap=new Set(n.words.filter(w=>set.has(w))).size;
      const similarity=2*overlap/(words.length+n.words.length);
      if (similarity>score) { best=n; score=similarity; }
    }
    const original=best?.words||[];
    const changes=words.filter(w=>!original.includes(w));
    const issues=[];
    const differs=pattern=>words.filter(w=>pattern.test(w)).join(' ')!==original.filter(w=>pattern.test(w)).join(' ');
    if (differs(speakers)) issues.push('Bilgi veren kişi veya özne değişmiş olabilir.');
    if (differs(negative)) issues.push('Olumsuzluk veya kapsamı değişmiş olabilir.');
    if (differs(speech)) issues.push('Söylenen söz veya bildirim biçimi değişmiş olabilir.');
    const verbs=changes.filter(w=>action.test(w));
    if (verbs.length) issues.push('Notla eşleşmeyen olası eylem · '+verbs.join(', '));
    issues.push('Cümle özgün notla tam eşleşmedi · '+sentence);
    return {sentence,note:best?.text||'',issues};
  });
}
