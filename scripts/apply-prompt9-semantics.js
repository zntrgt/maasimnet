import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join, relative } from 'node:path';

const cleanText=value=>value.replace(/<[^>]*>/g,' ').replace(/&nbsp;|&#160;/gi,' ').replace(/\s+/g,' ').trim();
const opaque=/<!--[\s\S]*?-->|<(script|style|template)\b[^>]*>[\s\S]*?<\/\1>/gi;
export function headingList(html){
 return [...html.replace(opaque,'').matchAll(/<h([1-6])\b[^>]*>([\s\S]*?)<\/h\1>/gi)].map(m=>({level:Number(m[1]),text:cleanText(m[2])}));
}
// Presentation-only numeric values must not appear in the heading outline.
// FAQs retain their actual summary disclosure control and heading semantics.
export function semanticMarkup(html,{calculator=false}={}){
 const parts=html.split(/(<!--[\s\S]*?-->|<script\b[^>]*>[\s\S]*?<\/script>|<style\b[^>]*>[\s\S]*?<\/style>|<template\b[^>]*>[\s\S]*?<\/template>)/gi);
 let previous=0;
 const result=parts.map((part,i)=>{
   if(i%2)return part;
   let s=part.replace(/<summary(\b[^>]*)>([\s\S]*?)<\/summary>/gi,(full,attrs,body)=>{
     if(/<h[1-6]\b/i.test(body)||!cleanText(body).endsWith('?'))return full;
     return '<summary'+attrs+'><h3>'+body+'</h3></summary>';
   });
   s=s.replace(/<p(\b[^>]*)>\s*<strong>(Kısa metodoloji)<\/strong>\s*<\/p>/gi,'<h2$1>$2</h2>');
   s=s.replace(/<strong(\b[^>]*)>(Kısa metodoloji)<\/strong>/gi,'<h2$1>$2</h2>');
   if(calculator){
     // Match an exact zero placeholder, never a substring in e.g. 100,00 ₺.
     // Reference tables with actual zero amounts (e.g. tax exemptions) keep TL data.
     s=s.replace(/(?<![\d.,])0,00(?:\s|&nbsp;|&#160;)*₺/g,'—');
   }
   return s.replace(/<h([1-6])(\b[^>]*)>([\s\S]*?)<\/h\1>/gi,(whole,n,attrs,body)=>{
     const label=cleanText(body),level=Number(n);
     if(level!==1&&/^(?:%?\d+(?:[.,]\d+)*%?|[₺]\s*[\d.,]+|[\d.,]+\s*(?:TL|₺)|—)$/.test(label)){
       return '<span'+attrs+' data-ui-value-heading="v1">'+body+'</span>';
     }
     const next=previous?Math.min(level,previous+1):level;
     previous=next;
     return next===level?whole:'<h'+next+attrs+'>'+body+'</h'+next+'>';
   });
 }).join('');
 return result;
}
const css='<style data-prompt9-semantics="v1">summary>h2,summary>h3,summary>h4{display:inline;font:inherit;color:inherit;margin:0;padding:0;letter-spacing:inherit;text-transform:inherit}[data-ui-value-heading="v1"]{display:block;font-weight:700}.historical-payroll-link{margin:20px 0;text-align:center}.historical-payroll-link a{text-decoration:underline;text-underline-offset:3px}</style>';
export const isCalculator=html=>/"@type"\s*:\s*"WebApplication"|id="input-salary"|data-calculator-results|data-historical-payroll-calculator/.test(html);
async function walk(dir,out=[]){
 for(const e of await readdir(dir,{withFileTypes:true})){const p=join(dir,e.name);if(e.isDirectory())await walk(p,out);else if(e.name.endsWith('.html'))out.push(p);}
 return out;
}
export async function applyPrompt9Semantics(dist){
 for(const file of await walk(dist)){
   const before=await readFile(file,'utf8');
   let html=semanticMarkup(before,{calculator:isCalculator(before)});
   if(!html.includes('data-prompt9-semantics="v1"'))html=html.replace('</head>',css+'</head>');
   if(html!==before)await writeFile(file,html);
 }
}
export function auditHeadingOutline(html,route){
 const headings=headingList(html);
 if(headings.filter(h=>h.level===1).length!==1)throw new Error(route+': exactly one H1 required');
 if(headings[0]?.level!==1)throw new Error(route+': headings before H1');
 for(let i=1;i<headings.length;i++)if(headings[i].level>headings[i-1].level+1)throw new Error(route+': skipped heading before '+headings[i].text);
 return headings.length;
}
