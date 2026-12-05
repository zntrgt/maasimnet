import assert from 'node:assert/strict';
import { readFile, readdir, access } from 'node:fs/promises';
import { join, relative } from 'node:path';
import { permanentRedirectFor } from '../src/worker.js';
import { CONSOLIDATED_REDIRECTS } from '../src/consolidated-redirects.js';
import { RETIRED_GUIDE_REDIRECTS } from '../src/retired-guide-redirects.js';
import { benefitSummaryTable, besPayrollSection, gross100kDescription, julyNetExplanation } from './apply-prompt8-consolidation.js';
import { createGross100kScenarioData } from './render-scenarios.js';
import { metaOf } from '../content/html-attrs.js';

const origin='https://maasim.net';
const page=(dist,path)=>readFile(join(dist,path.replace(/^\/+|\/+$/g,''),'index.html'),'utf8');
const visible=html=>html.replace(/<!--[\s\S]*?-->|<script\b[^>]*>[\s\S]*?<\/script>|<style\b[^>]*>[\s\S]*?<\/style>/gi,'').replace(/<[^>]*>/g,' ');
async function collect(dir,files=[]){
 for(const entry of await readdir(dir,{withFileTypes:true})){
  const file=join(dir,entry.name);
  if(entry.isDirectory())await collect(file,files);
  else if(entry.name.endsWith('.html'))files.push(file);
 }
 return files;
}
export async function auditPrompt8(dist){
 const hub=await page(dist,'/blog/yan-haklar-ve-vergi/');
 const expectedTable=benefitSummaryTable().match(/<table\b[\s\S]*?<\/table>/i)[0];
 assert.ok(hub.includes(expectedTable),'Parametre ve kaynak tablosu nihai HTML ile eşleşmiyor');
 const besSection=hub.match(/<section id="isveren-katkili-bes"[^>]*>[\s\S]*?<\/section>/)?.[0]||'';
 assert.ok(besSection.includes(besPayrollSection()),'BES kaynaklı sınır, devlet katkısı ve örnek hesap nihai HTML ile eşleşmiyor');
 for(const id of ['yemek-karti','isveren-katkili-bes','ev-ofis-destegi','esnek-yan-haklar','vergi-disi-yan-haklar'])assert.ok(hub.includes('id="'+id+'"'),id);
 const scenario=await page(dist,'/100000-brut-maas-hesaplama/');
 assert.equal(metaOf(scenario,'name','description')?.attrs.content,gross100kDescription);
 assert.ok(gross100kDescription.length>=150&&gross100kDescription.length<=160&&gross100kDescription.endsWith('.'));
 assert.ok(scenario.includes(julyNetExplanation(createGross100kScenarioData().rows)),'Temmuz net açıklaması yok');
 const bonus=await page(dist,'/prim-ikramiye-maas-hesaplama/');
 const faq=bonus.match(/<section class="faq"[^>]*>[\s\S]*?<\/section>/i)?.[0]||'';
 const faqCount=[...faq.matchAll(/<details\b/g)].length;
 assert.ok(faqCount>=6&&faqCount<=8,'Prim rehberi FAQ sayısı: '+faqCount);
 const files=await collect(dist);
 const sitemap=await readFile(join(dist,'sitemap.xml'),'utf8');
 const paths=new Set([...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>new URL(m[1]).pathname));
 const redirected=[],broken=[],anchors=[],seen=new Set();
 let links=0;
 for(const file of files){
  const route='/'+relative(dist,file).replace(/index\.html$/,'');
  const html=await readFile(file,'utf8');
  const cleaned=html.replace(/<!--[\s\S]*?-->|<script\b[^>]*>[\s\S]*?<\/script>|<style\b[^>]*>[\s\S]*?<\/style>/gi,'');
  for(const m of cleaned.matchAll(/<a\b[^>]*\bhref\s*=\s*(["'])(.*?)\1/gi)){
   let url;try{url=new URL(m[2].replace(/&amp;/g,'&'),origin+route);}catch{continue;}
   if(url.origin!==origin||!/^https?:$/.test(url.protocol))continue;
   links++;
   const key=route+' → '+url.pathname+url.hash;
   if(seen.has(key))continue;seen.add(key);
   if(permanentRedirectFor(url.pathname)){redirected.push(key);continue;}
   const candidate=join(dist,decodeURIComponent(url.pathname));
   const direct=url.pathname.endsWith('/')?join(candidate,'index.html'):candidate;
   let found=false;
   try{await access(direct);found=true;}catch{}
   if(!found){try{await access(join(candidate,'index.html'));found=true;}catch{}}
   if(!found)broken.push(key);
  }
 }
 for(const [from,to] of Object.entries({...CONSOLIDATED_REDIRECTS,...RETIRED_GUIDE_REDIRECTS})){
  const [target,anchor]=to.split('#');
  assert.ok(!paths.has(from)&&paths.has(target),from+' sitemap');
  assert.equal(permanentRedirectFor(target),null,from+' redirect chain');
  if(anchor){const html=await page(dist,target);if(!html.includes('id="'+anchor+'"'))anchors.push(from+' → '+to);}
 }
 const report={html:files.length,sitemap:paths.size,internalLinks:links,redirected,broken,missingRedirectAnchors:anchors,faqCount,scope:'static build; Cloudflare HTTP/slash behavior and Google indexing require production verification'};
 console.log('Prompt 8 link and consolidation audit: '+JSON.stringify(report));
 assert.deepEqual(redirected,[],'Yönlendirilen dahili bağlantılar');
 assert.deepEqual(broken,[],'Kırık dahili bağlantılar');
 assert.deepEqual(anchors,[],'Yönlendirme hedef çapaları eksik');
 return report;
}
