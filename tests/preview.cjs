// Run with Playwright and Chromium installed: node tests/preview.cjs
// All requests stay local. No key, live data or running server needed.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs/promises');

async function verify(browser) {
  const page = await browser.newPage({ viewport: { width: 820, height: 1180 } });
  page.setDefaultTimeout(8000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    const file = url.pathname.slice(1) || 'index.html';
    if (url.host !== 'test.invalid' || !/^[a-z]+\.(html|js|css)$/.test(file)) return route.abort();
    return route.fulfill({ path: path.join(__dirname, '..', file) });
  });
  await page.addInitScript(() => {
    const report = {
      version: 3, id: 'demo', approved: true, created: '2026-01-01', opts: {kind:'ilk'},
      profile: {}, form: {initials:'TEST',tools:[]}, questions: [], notes: [], checks: [],
      md: 'Önceki metin [[P1]].', checked: 'Önceki metin [[P1]].',
      sources: [{id:'P1',title:'Test',authors:['Örnek, A.'],year:2020,pages:'375-81',journal:'Test'}],
    };
    localStorage.setItem('salincak.reports',JSON.stringify([report]));
    localStorage.setItem('salincak.settings',JSON.stringify({key:'dummy'}));
    Object.defineProperty(navigator,'clipboard',{value:{writeText:async text=>{window.copied=text;}}});
    window.print = () => {window.printed=document.querySelector('#paper').innerText;};
    window.fetch = async url => {
      if (url.includes(':streamGenerateContent')) {
        return new Response(new ReadableStream({
          start(controller) {
            const send = candidate => controller.enqueue(new TextEncoder().encode(
              'data: '+JSON.stringify({candidates:[candidate]})+'\n\n'
            ));
            send({content:{parts:[{text:'Yeni metin'}]}});
            window.finishStream = finishReason => {
              send({finishReason});
              controller.close();
            };
          },
        }));
      }
      if (!url.includes(':generateContent')) throw Error('Unexpected request');
      return Response.json({candidates:[{finishReason:'STOP',content:{parts:[{text:'{"warnings":[]}'}]}}]});
    };
  });
  await page.goto('https://test.invalid/#arsiv');
  await page.click('#archive .t');
  const original = await page.innerHTML('#paper');
  assert.match(original,/375–381/);
  const archived = () => page.evaluate(() => localStorage.getItem('salincak.reports'));
  const before = await archived();
  await page.fill('#revise-in','Düzenle');
  await page.click('#revise button');
  await page.waitForSelector('#preview:visible');
  assert.match(await page.innerText('#preview'),/Yeni metin/);
  for (const selector of ['#b-word','#b-copy','#b-print']) assert(await page.isDisabled(selector));
  await page.emulateMedia({media:'print'});
  assert(await page.isHidden('#preview'));
  assert(await page.isVisible('#paper'));
  assert.equal(await page.innerHTML('#paper'),original);
  await page.emulateMedia({media:'screen'});

  await page.evaluate(()=>window.finishStream('MAX_TOKENS'));
  await page.waitForSelector('#trail .err');
  assert(await page.isHidden('#preview'));
  assert.equal(await page.textContent('#preview'),'');
  assert.equal(await page.innerHTML('#paper'),original);
  assert.equal(await archived(),before);
  await page.click('#b-copy');
  await page.click('#b-print');
  const download = page.waitForEvent('download');
  await page.click('#b-word');
  const word = await fs.readFile(await (await download).path(),'utf8');
  for (const output of [word,await page.evaluate(()=>window.copied),await page.evaluate(()=>window.printed)]) {
    assert.match(output,/Önceki metin/);
    assert.match(output,/375–381/);
    assert.doesNotMatch(output,/Yeni metin/);
  }

  await page.click('#revise button');
  await page.waitForSelector('#preview:visible');
  await page.evaluate(()=>window.finishStream('STOP'));
  await page.waitForSelector('#b-edit:enabled');
  assert.match(await page.innerText('#body'),/Yeni metin/);
  assert.equal(await archived(),before);
  assert.deepEqual(errors,[]);
}

(async()=>{
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  try {
    await verify(browser);
    console.log('PASS — live preview, incomplete revision, copy, print, Word, retry and archive');
  } finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1;});
