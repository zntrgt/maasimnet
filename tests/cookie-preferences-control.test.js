import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {runInNewContext} from 'node:vm';
const script=await readFile(new URL('../src/site-shell.js',import.meta.url),'utf8');
function setup(cookiebot,policy=false){
 const handlers=new Map(),windowHandlers=new Map(),timers=new Map(),events=[],navigations=[],status=policy?{textContent:''}:null;
 let prevented=0,renewCalls=0,seq=0;
 const window={Cookiebot:cookiebot,localStorage:{removeItem(){}},addEventListener(name,fn){windowHandlers.set(name,fn);},removeEventListener(name){windowHandlers.delete(name);},setTimeout(fn){timers.set(++seq,fn);return seq;},clearTimeout(id){timers.delete(id);},gtag(...args){events.push(args);},location:{pathname:policy?'/cerez-politikasi/':'/',assign(url){navigations.push(url);}}};
 if(cookiebot?.renew){const renew=cookiebot.renew;cookiebot.renew=function(){renewCalls++;renew.call(this);};}
 const document={cookie:'',getElementById:id=>id==='cookie-preferences-status'?status:null,querySelector:()=>null,addEventListener:(name,fn)=>handlers.set(name,fn)};
 runInNewContext(script,{window,document});
 handlers.get('click')({target:{closest:s=>s==='[data-cookiebot-renew]'?{href:'/cerez-politikasi/#cookie-declaration'}:null},preventDefault(){prevented++;}});
 return {prevented,renewCalls,events,status,navigations,
  display(){windowHandlers.get('CookiebotOnDialogDisplay')?.();},
  tick(){const next=timers.entries().next().value;if(next){const [id,fn]=next;timers.delete(id);fn();}}
 };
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

test('silent renew tries dialog show, then opens the policy on failure',()=>{
 let shows=0;
 const r=setup({consent:{statistics:false,marketing:false},renew(){},show(){shows++;}});
 assert.equal(r.prevented,1);
 r.tick();
 assert.equal(shows,1);
 r.tick();
 assert.deepEqual(r.navigations,['/cerez-politikasi/#cookie-declaration']);
 assert.equal(r.events.length,0);
});
test('displayed dialog cancels fallback and preserves current page',()=>{
 const r=setup({renew(){},show(){throw Error('should not run');}});
 r.display();
 r.tick();
 assert.deepEqual(r.navigations,[]);
});
