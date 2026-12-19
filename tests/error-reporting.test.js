import test from 'node:test';
import assert from 'node:assert/strict';
import {projectReport, reportBrowser, scheduleReport} from '../src/error-reporting.js';

const clean={code:'BrowserRuntime',file:'app.js',line:10,column:3};
test('only fixed codes, known files and bounded integer positions survive',()=>{
  assert.deepEqual(projectReport({...clean,name:'SECRET',salary:123456,email:'SECRET',url:'SECRET',stack:'SECRET'}),clean);
  for (const bad of [{code:'SECRET'},{file:'app.js?SECRET'},{file:'../app.js'},{line:1e9},{column:'12'},{line:null}]) {
    assert.equal(projectReport({...clean,...bad}),undefined);
  }
});

test('monitor endpoint rejects foreign origins, oversized and malformed requests',async()=>{
 const origin='https://maasim.net';
 const post=async (body,extra={})=> (await reportBrowser(new Request(origin+'/api/runtime-error',{
   method:'POST',body,headers:{origin,'content-length':String(body.length),'content-type':'application/json',...extra}
 }),{},{})).status;
 assert.equal(await post('{}',{origin:'https://other.invalid'}),403);
 assert.equal(await post('x'.repeat(257)),413);
 assert.equal(await post('oops'),400);
 assert.equal(await post(JSON.stringify(clean)),204);
});

test('only scrubbed issue data reaches the server transport',async t=>{
 const jobs=[],sent=[];
 const env={SENTRY_ENVIRONMENT:'production',SENTRY_RELEASE:'12345678abcd',
   SENTRY_FRONTEND_DSN:'https://abc@example.invalid/1',SENTRY_WORKER_DSN:'https://abc@example.invalid/2'};
 t.mock.method(globalThis,'fetch',async (_,opts)=>{for (const key of ['cf-connecting-ip','x-real-ip','x-forwarded-for']) assert.equal(opts.headers[key],'0.0.0.0');
   sent.push(String(opts.body));
   return new Response('{}')});
 const ctx={waitUntil:p=>jobs.push(p)};
 scheduleReport(env,ctx,{...clean,extra:'SECRET',user:{email:'SECRET'}});
 scheduleReport(env,ctx,'ContactStorage');
 scheduleReport(env,ctx,'SECRET');
 scheduleReport({...env,ERROR_LIMIT:{limit:async()=>({success:false})}},ctx,clean);
 await Promise.all(jobs);
 assert.equal(sent.length,2);
 for (const body of sent) {
   assert.doesNotMatch(body,/SECRET|breadcrumbs|ip_address|user_agent|request_url/);
   const event=JSON.parse(body.split('\n')[2]);
   assert.equal(event.release,env.SENTRY_RELEASE);
   for (const field of ['user','request','contexts','extra','tags']) assert.equal(event[field],undefined);
 }
});
