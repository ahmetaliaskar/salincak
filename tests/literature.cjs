// Set LIVE_PUBMED=1 for an optional public DOI lookup, without any Gemini key.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const live=process.env.LIVE_PUBMED==='1';
async function test(browser){
  const page=await browser.newPage({viewport:{width:390,height:844}});
  const errors=[],requests=[],other=[];
  page.setDefaultTimeout(10000);
  page.on('pageerror',e=>errors.push(e.message));
  page.on('dialog',d=>d.accept());
  await page.route('**/*',r=>{
    const u=new URL(r.request().url());
    const file=u.pathname.slice(1)||'index.html';
    if(u.host==='test.invalid' && /^[a-z]+\.(html|js|css)$/.test(file))
      return r.fulfill({path:path.join(__dirname,'..',file)});
    if(u.host!=='eutils.ncbi.nlm.nih.gov'){
      if(r.request().resourceType()==='fetch') other.push(u.host);
      return r.abort();
    }
    requests.push(u.href);
    if(live) return r.continue();
    const headers={'access-control-allow-origin':'*'};
    if(u.pathname.includes('esearch'))return r.fulfill({headers,json:{esearchresult:{count:'1',idlist:['21309374']}}});
    return r.fulfill({headers,json:{result:{21309374:{title:'Synthetic study',articleids:[{idtype:'pmc',value:'PMC3708964'}]}}}});
  });
  await page.goto('https://test.invalid/#yeni');
  await page.fill('[name=observations]','CASE_ONLY');
  await page.click('[data-view=literatur]');
  await page.fill('#query',live?'10.5014/ajot.2011.09205':'occupational therapy AND participation');
  await page.fill('#from-year','2009');
  await page.fill('#to-year','2020');
  await page.check('#pmc-only');
  await page.click('#search');
  await page.waitForSelector('#search:enabled',{timeout:34000});
  console.log(await page.innerText('#status'));
  assert.equal(requests.length,2);
  assert(!requests.some(s=>s.includes('CASE_ONLY')));
  assert.match(new URL(requests[0]).searchParams.get('term'),/2009:2020.*pubmed pmc"\[filter\]/);
  assert.equal(await page.getAttribute('#results a','href'),'https://pmc.ncbi.nlm.nih.gov/articles/PMC3708964/');
  await page.click('#results button');
  await page.click('[data-view=yeni]');
  assert.equal(await page.inputValue('[name=observations]'),'CASE_ONLY');
  await page.click('#clear');
  await page.click('[data-view=literatur]');
  await page.reload();
  assert.equal(await page.locator('#selected article').count(),1);
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth));
  await page.click('#selected button');
  assert.equal(await page.locator('#selected article').count(),0);
  if(live){
    await page.fill('#query','"occupational therapy" AND autism');
    await page.click('#search');
    await page.waitForSelector('#search:enabled',{timeout:34000});
    console.log(await page.innerText('#status'));
    assert.equal(await page.locator('#results article').count(),20);
    await page.click('#more');
    await page.waitForSelector('#search:enabled',{timeout:34000});
    assert.equal(await page.locator('#results article').count(),40);
  }
  assert.deepEqual(other,[]);
  assert.deepEqual(errors,[]);
}
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  try {await test(browser);console.log('PASS — independent literature search, PMC, local reading list, mobile, zero Gemini calls');}
  finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
