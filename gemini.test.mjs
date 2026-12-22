import test from 'node:test';
import assert from 'node:assert/strict';
import {generate, stream} from './gemini.js';

const opts={parts:[{text:'deneme'}]};
const chain=['first','second'];
const complete={candidates:[{content:{parts:[{text:'Tam yanıt'}]},finishReason:'STOP'}]};
const sse=data=>new Response('data: '+JSON.stringify(data)+'\n\n');
const untilAbort=signal=>new Promise((_,reject)=>{
  signal.addEventListener('abort',()=>reject(signal.reason),{once:true});
});

for (const [name,invoke,ms] of [['generate',generate,150000],['stream',stream,90000]]) {
  for(const phase of ['headers','body']) {
    test(name+' — zaman aşımı ve model değişimi / '+phase,async t=>{
      t.mock.timers.enable({apis:['setTimeout']});
      const tried=[];
      const fetch=t.mock.method(globalThis,'fetch',async (url,{signal})=>{
        if(url.includes('/second:')) return invoke===generate?Response.json(complete):sse(complete);
        if(phase==='headers') return untilAbort(signal);
        if(invoke===generate) return {ok:true,json:()=>untilAbort(signal)};
        return new Response(new ReadableStream({
          start(controller) {
            controller.enqueue(new TextEncoder().encode('data: {"candidates":[{"content":{"parts":[{"text":"Yarım"}]}}]}\n'));
            signal.addEventListener('abort',()=>controller.error(signal.reason),{once:true});
          },
        }));
      });
      const result=invoke('test',opts,{chain,onModel:m=>tried.push(m)});
      await new Promise(resolve=>setImmediate(resolve));
      t.mock.timers.tick(ms-1);
      assert.equal(fetch.mock.callCount(),1);
      t.mock.timers.tick(1);
      assert.deepEqual(await result,{text:'Tam yanıt',model:'second',...(invoke===stream?{finish:'STOP'}:{})});
      assert.deepEqual(tried,chain);
    });
  }
}
test('Hata gövdesi okunurken zaman aşımı 400 olarak kaybolmaz',async t=>{
  t.mock.timers.enable({apis:['setTimeout']});
  t.mock.method(globalThis,'fetch',async (url,{signal})=>url.includes('/first:')
    ? {ok:false,status:400,json:()=>untilAbort(signal)} : sse(complete));
  const result=stream('test',opts,{chain});
  await new Promise(resolve=>setImmediate(resolve));
  t.mock.timers.tick(90000);
  assert.equal((await result).model,'second');
});
test('Kullanıcının iptal ettiği akış sonraki modeli denemez',async t=>{
  const c=new AbortController();
  const fetch=t.mock.method(globalThis,'fetch',(_, {signal})=>untilAbort(signal));
  const result=stream('test',opts,{chain,signal:c.signal});
  c.abort();
  await assert.rejects(result,{name:'AbortError'});
  assert.equal(fetch.mock.callCount(),1);
});
test('Kesilmiş yanıt ve STOP işareti olmayan akış kaydedilmez',async t=>{
  t.mock.method(globalThis,'fetch',async()=>sse({candidates:[{content:complete.candidates[0].content,finishReason:'MAX_TOKENS'}]}));
  await assert.rejects(stream('test',opts,{chain}),/Yarım/);
  t.mock.method(globalThis,'fetch',async()=>sse({candidates:[{content:complete.candidates[0].content}]}));
  await assert.rejects(stream('test',opts,{chain}),/Yarım/);
});
