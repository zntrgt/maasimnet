import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { RETIRED_WORKER_ROUTE, RETIRED_WORKER_TITLE, RETIRED_SHORT_ANSWER, retiredNetSection } from './add-retired-worker-calculator.js';
import { canonicalOf } from '../content/html-attrs.js';

export async function auditPrompt12(dist){
 const html=await readFile(join(dist,RETIRED_WORKER_ROUTE.replace(/^\/|\/$/g,''),'index.html'),'utf8');
 assert.equal(canonicalOf(html),'https://maasim.net'+RETIRED_WORKER_ROUTE);
 assert.ok(html.includes('<title>'+RETIRED_WORKER_TITLE+'</title>'),'Prompt 12 exact title');
 assert.ok(html.includes('<h2>Kısa cevap</h2><p data-retired-short-answer="v1">'+RETIRED_SHORT_ANSWER+'</p>'),'Prompt 12 first short-answer sentence');
 const geo=html.match(/<p class="geo-direct-answer"[^>]*>([\s\S]*?)<\/p>/)?.[1]||'';
 assert.ok(geo.startsWith(RETIRED_SHORT_ANSWER),'Prompt 12 GEO answer uses central rate');
 const section=html.match(/<section class="rw-section" id="emekli-netten-brute">[\s\S]*?<\/section>/)?.[0]||'';
 assert.ok(section,'Prompt 12 net-to-gross section');
 const expectedTable=retiredNetSection().match(/<table\b[\s\S]*?<\/table>/)?.[0];
 assert.ok(section.includes(expectedTable),'Prompt 12 table equals engine-rendered example');
 assert.equal([...section.matchAll(/<p>/g)].length,4);
 for(const [path,label] of [['/emeklilik-hesaplama/','emeklilik hesaplama'],['/2027-maas-hesaplama/','2027 maaş hesaplama']])assert.ok(section.includes('<a href="'+path+'">'+label+'</a>'),'Prompt 12 body link '+path);
 assert.ok(html.includes('https://sgk.gov.tr/Content/Post/c7812ea8-5087-413f-aeb5-d3c1d153e11a/Isveren-Prim-Oranlari-2026-01-13-04-52-38'));
 console.log('Prompt 12: exact title, parameter-based SGDP answers, motor-rendered net-to-gross example, contextual links and canonical verified.');
}
