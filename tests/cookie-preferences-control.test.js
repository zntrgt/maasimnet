import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {runInNewContext} from 'node:vm';
const script=await readFile(new URL('../src/site-shell.js',import.meta.url),'utf8');
function setup(cookiebot,policy=false){
 const handlers=new Map(),events=[],status=policy?{textContent:''}:null;
 let prevented=0,renewCalls=0;
 const window={Cookiebot:cookiebot,localStorage:{removeItem(){}},addEventListener(){},gtag(...args){events.push(args);},location:{pathname:policy?'/cerez-politikasi/':'/'}};
 if(cookiebot?.renew){const renew=cookiebot.renew;cookiebot.renew=function(){renewCalls++;renew.call(this);};}
 const document={cookie:'',getElementById:id=>id==='cookie-preferences-status'?status:null,querySelector:()=>null,addEventListener:(name,fn)=>handlers.set(name,fn)};
 runInNewContext(script,{window,document});
 handlers.get('click')({target:{closest:s=>s==='[data-cookiebot-renew]'?{}:null},preventDefault(){prevented++;}});
 return {prevented,renewCalls,events,status};
}
test('cookie preferences opens CMP even when statistics and marketing are denied',()=>{
 const r=setup({consent:{statistics:false,marketing:false},renew(){}});
 assert.equal(r.renewCalls,1);assert.equal(r.prevented,1);assert.equal(r.events.length,0);
});
test('missing CMP preserves real link navigation without tracking',()=>{
 const r=setup(undefined);
 assert.equal(r.prevented,0);assert.equal(r.events.length,0);
});
test('CMP error preserves link and gives visible policy explanation',()=>{
 const r=setup({consent:{statistics:false},renew(){throw Error('unavailable');}},true);
 assert.equal(r.prevented,0);assert.match(r.status.textContent,/yüklenemedi/);assert.equal(r.events.length,0);
});
