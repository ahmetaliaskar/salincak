// Offline end-to-end check. All outside requests receive synthetic responses.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');

async function run(browser) {
  const page=await browser.newPage();
  page.setDefaultTimeout(8000);
  const errors=[],calls=[],terms=[];
  const original='Çocuk rahatsızlık hissettiğini söylemedi. Anne yardım istediğini bildirdi. Oyuna 8 dakika katıldı.';
  const report=['## Bulgular','Çocuk rahatsızlık hissetmediğini ifade etti.','Baba yardım istediğini bildirdi.',
    'Yerinden kalktı.','Seans öncesi görüşme yapıldı.','Aralıksız katıldı.','Oyuna 8 dakika katıldı.'].join('\n');
  page.on('pageerror',err=>errors.push(err.message));
  await page.addInitScript(()=>localStorage.setItem('salincak.settings',JSON.stringify({key:'dummy'})));
  await page.route('**/*',r=>{
    const u=new URL(r.request().url());
    const file=u.pathname.slice(1)||'index.html';
    if(u.host==='test.invalid' && /^[a-z]+\.(html|js|css)$/.test(file))
      return r.fulfill({path:path.join(__dirname,'..',file)});
    const headers={'access-control-allow-origin':'*'};
    if(u.host.startsWith('eutils')){
      terms.push(u.href);
      return r.abort();
    }
    if(!u.host.startsWith('generativelanguage'))return r.abort();
    const data=r.request().postDataJSON();
    calls.push(data.contents[0].parts[0].text);
    const stream=u.searchParams.has('alt');
    const text=stream?report:JSON.stringify(calls.length===1?{groups:[],questions:[]}:
      {warnings:[],proof:[]});
    const json={candidates:[{finishReason:'STOP',content:{parts:[{text}]}}]};
    return stream?r.fulfill({headers,contentType:'text/event-stream',body:'data: '+JSON.stringify(json)+'\n\n'}):r.fulfill({headers,json});
  });
  await page.goto('https://test.invalid/#yeni');
  await page.evaluate(()=>localStorage.setItem('salincak.reading',JSON.stringify([{title:'THESIS_ONLY',pmid:'123'}])));
  await page.reload();
  await page.fill('[name=initials]','STJ-07');
  await page.fill('[name=observations]',original);
  await page.click('#go');
  await page.waitForSelector('#b-edit:enabled');
  assert.equal(calls.length,3);
  assert.deepEqual(terms,[]);
  assert.deepEqual(JSON.parse(calls[2]).evidence,{});
  assert(!calls.some(t=>t.includes('THESIS_ONLY')));
  assert.equal(await page.locator('#body mark').count(),5);
  assert.equal(await page.locator('#matches article').count(),6);
  assert.match(await page.textContent('#save'),/Uyarılı/);
  await page.click('#b-edit');
  await page.fill('#editor',original);
  await page.click('#b-edit');
  await page.waitForSelector('#b-edit:enabled');
  assert.equal(await page.locator('#body mark').count(),0);
  assert.match(await page.textContent('#save'),/Onayla/);
  assert.equal(calls.length,4);
  assert.deepEqual(errors,[]);
}
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  try {await run(browser); console.log('PASS — case isolation, three calls, five warnings and manual correction');}
  finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
