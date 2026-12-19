import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,writeFile,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {runInNewContext} from 'node:vm';
import {applyGoogleTags} from '../scripts/apply-google-tags.js';

const dir=await mkdtemp(join(tmpdir(),'maasim-google-'));
let loader;
try{
 await writeFile(join(dir,'index.html'),'<html><head><script data-maasim-consent-mode></script></head><body></body></html>');
 await applyGoogleTags(dir);
 loader=(await readFile(join(dir,'index.html'),'utf8')).match(/<script\b[^>]*data-maasim-google-tag[^>]*>([\s\S]*?)<\/script>/)[1];
}finally{await rm(dir,{recursive:true,force:true});}
function setup(statistics=false,marketing=false,placement='article'){
 const events=new Map(),scripts=new Map(),slots=[{dataset:{}}];
 let reloads=0;
 const window={Cookiebot:{consent:{statistics,marketing}},addEventListener:(n,fn)=>events.set(n,fn),location:{reload(){reloads++;}}};
 const document={addEventListener:window.addEventListener,querySelector:selector=>placement && (selector.startsWith('aside')||placement==='tool') ? slots[0] : null,readyState:'complete',documentElement:{dataset:{}},getElementById:id=>scripts.get(id),createElement:()=>({setAttribute(k,v){this[k]=v;}}),head:{appendChild(s){scripts.set(s.id,s);}},querySelectorAll:()=>slots.filter(s=>!s.dataset.maasimAdRequested)};
 runInNewContext(loader,{window,document});
 return {window,document,scripts,fire:n=>events.get(n)(),reloads:()=>reloads};
}
test('Google integration: no external tags before consent, separate categories and deduplication',()=>{
 const s=setup();
 assert.equal(s.scripts.size,0);
 s.window.Cookiebot.consent.statistics=true;s.fire('CookiebotOnAccept');
 assert.equal(s.scripts.size,3);
 assert.match(s.scripts.get('maasim-clarity-script').src,/zv3ytko0b3/);
 assert.match(s.scripts.get('maasim-ga4-script').src,/G-988BB5B64E/);
 s.window.Cookiebot.consent.marketing=true;s.fire('CookiebotOnAccept');s.fire('CookiebotOnConsentReady');
 assert.equal(s.scripts.size,4);
 const tag=s.scripts.get('maasim-gtm-script');
 assert.equal(tag.src,'https://www.googletagmanager.com/gtm.js?id=GTM-WNGD293X');
 assert.equal(tag['data-cookieconsent'],'statistics');
 const dl=s.window.dataLayer;
 assert.equal(dl.filter(v=>v.event==='gtm.js').length,1);
 assert.ok(dl.find(v=>v.event==='gtm.js')['gtm.start']>0);
 for(const command of ['js','config'])assert.equal(dl.filter(v=>v[0]===command).length,1);
 assert.ok(dl.findIndex(v=>v[0]==='consent'&&v[2].analytics_storage==='granted')<dl.findIndex(v=>v.event==='gtm.js'));
 assert.equal(s.window.adsbygoogle.length,1);
 assert.equal(s.reloads(),0);
});
test('Google integration: partial withdrawal on accept reloads without loading new tag',()=>{
 const s=setup(true,false);
 s.window.Cookiebot.consent.statistics=false;s.window.Cookiebot.consent.marketing=true;
 s.fire('CookiebotOnAccept');s.fire('CookiebotOnConsentReady');
 assert.equal(s.reloads(),1);assert.equal(s.scripts.size,3);
 assert.ok(!s.scripts.has('maasim-adsense-script'));
});
test('Google integration: marketing withdrawal hides ads and reloads once',()=>{
 const s=setup(true,true);
 s.window.Cookiebot.consent.marketing=false;
 s.fire('CookiebotOnAccept');s.fire('CookiebotOnDecline');
 assert.equal(s.reloads(),1);
 assert.equal(s.document.documentElement.dataset.ads,'off');
});
test('No placement means no advertising script even after consent and a result',()=>{
 const s=setup(false,true,null);
 s.fire('maasim-result');
 assert.equal(s.scripts.size,0);
});
test('A valid result before marketing consent does not request ads until opt-in',()=>{
 const s=setup(false,false,'tool');
 s.fire('maasim-ad-eligible');
 assert.equal(s.scripts.size,0);
 s.window.Cookiebot.consent.marketing=true;
 s.fire('CookiebotOnAccept');
 s.fire('maasim-result');
 assert.equal(s.window.adsbygoogle.length,1);
});

test('Clarity requires statistics consent and is loaded once',()=>{
 const s=setup(false,true);
 assert.ok(!s.scripts.has('maasim-clarity-script'));
 s.window.Cookiebot.consent.statistics=true;
 s.fire('CookiebotOnAccept');s.fire('CookiebotOnConsentReady');
 assert.ok(s.scripts.get('maasim-clarity-script').src.includes('https://www.clarity.ms/tag/zv3ytko0b3'));
 assert.equal([...s.scripts.keys()].filter(x=>x==='maasim-clarity-script').length,1);
 s.window.Cookiebot.consent.statistics=false;
 s.fire('CookiebotOnDecline');
 assert.equal(s.reloads(),1);
});

test('Clarity queues Consent V2 before the project tag, tracks changes and denies on withdrawal',()=>{
 const s=setup();
 assert.equal(s.window.clarity,undefined);
 const update=(statistics,marketing)=>{
   s.window.Cookiebot.consent={statistics,marketing};
   s.fire('CookiebotOnAccept');
 };
 update(true,false);
 const q=s.window.clarity.q;
 assert.equal(q[0][0],'consentv2');
 assert.deepEqual({...q[0][1]},{analytics_Storage:'granted',ad_Storage:'denied'});
 update(true,false);
 assert.equal(q.length,1);
 update(true,true);
 assert.equal(q[1][1].ad_Storage,'granted');
 update(false,true);
 assert.deepEqual({...q[2][1]},{analytics_Storage:'denied',ad_Storage:'denied'});
 assert.equal(s.reloads(),1);
});
test('GTM and Clarity skip URLs carrying query or fragment data',()=>{
 for(const key of ['search','hash']){
  const s=setup();
  s.window.location[key]=key==='hash'?'#input':'?input';
  s.window.Cookiebot.consent.statistics=true;
  s.fire('CookiebotOnAccept');
  assert.ok(!s.scripts.has('maasim-clarity-script'));
  assert.ok(!s.scripts.has('maasim-gtm-script'));
 }
});
