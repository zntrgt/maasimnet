import assert from 'node:assert/strict';
import { readFile,readdir } from 'node:fs/promises';
import { join,relative } from 'node:path';
import { canonicalOf } from '../content/html-attrs.js';
import { scenarios } from './apply-calculation-links.js';
import { readCalculationLink } from '../src/calculation-link.js';
async function walk(dir,out=[]){for(const e of await readdir(dir,{withFileTypes:true})){const p=join(dir,e.name);if(e.isDirectory())await walk(p,out);else if(e.name.endsWith('.html'))out.push(p);}return out;}
export async function auditPrompt10(dist){
 const files=await walk(dist),sitemap=await readFile(join(dist,'sitemap.xml'),'utf8');
 assert.doesNotMatch(sitemap,/<loc>[^<]*\?/);
 let ctas=0;
 for(const file of files){
   const html=await readFile(file,'utf8'),route='/'+relative(dist,file).replace(/index\.html$/,'');
   for(const match of html.matchAll(/<a\b[^>]*href="([^"]+)"[^>]*>/gi)){
     const href=match[1].replaceAll('&amp;','&');
     if(!/^\/\?|^\/2027-maas-hesaplama\/\?/.test(href))continue;
     const url=new URL(href,'https://maasim.net');
     const state=readCalculationLink(url.search,url.hash,url.pathname==='/'?2026:2027);
     if(!state.requested)continue;
     assert.ok(state.state,route+' invalid CTA');
     assert.ok(match[0].includes('data-calculation-cta="v1"'),route+' non-CTA parameter link');ctas++;
   }
   if(route==='/'||route==='/2027-maas-hesaplama/'){
     const id=route==='/'?'home':'estimate';
     assert.equal(canonicalOf(html),'https://maasim.net'+route,route+' canonical');
     const capture=html.indexOf('data-calculation-link-capture="v1"');
     assert.ok(capture>0&&capture<html.indexOf('id="Cookiebot"')&&capture<html.indexOf('data-maasim-google-tag'),route+' capture before external tags');
     const googleLoader=html.indexOf('data-maasim-google-tag');
     const analyticsLoader=html.indexOf('data-maasim-calculator-analytics');
     assert.ok(googleLoader>capture,route+' capture before Google loader');
     if(route==='/')assert.ok(analyticsLoader>capture,route+' capture before calculator analytics');
     assert.doesNotMatch(html,/if\s*\(\s*window\.__maasimSharedVisit\s*\)\s*return\b/,route+' shared visits must retain consent-gated tags');
     assert.ok(html.includes('page_location: pageLocation'),route+' sanitized GA location override');
     assert.match(html,new RegExp('id="'+id+'-share-link"[^>]*disabled'));
     assert.ok(html.includes('Bu hesabın bağlantısını kopyala'));
   }
   const slug=route.replace(/^\/|\/$/g,'');
   if(scenarios[slug])assert.ok(html.includes('/?'+scenarios[slug].replaceAll('&','&amp;')+'#hesaplayici'),route+' CTA missing');
 }
 assert.ok(ctas>=Object.keys(scenarios).length);
 console.log('Prompt 10: clean canonical/sitemap, '+ctas+' scenario CTAs, early private capture and disabled initial copy controls verified.');
}
