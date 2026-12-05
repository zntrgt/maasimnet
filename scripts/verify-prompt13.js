import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { HISTORICAL_YEARS,getHistoricalPayrollData,getHistoricalParameterSources } from '../src/historical-payroll-data.js';
import { historicalExamples,historicalExampleTable,historicalParameterTable,historicalDefaultRows,pageTitle } from './add-historical-payroll-calculators.js';
import { canonicalOf } from '../content/html-attrs.js';

export async function auditPrompt13(dist){
 const reports=[];
 for(const year of HISTORICAL_YEARS){
  const html=await readFile(join(dist,year+'-maas-hesaplama','index.html'),'utf8');
  const data=getHistoricalPayrollData(year),sources=getHistoricalParameterSources(year);
  assert.equal(canonicalOf(html),'https://maasim.net/'+year+'-maas-hesaplama/');
  assert.ok(html.includes('<title>'+pageTitle(year)+'</title>'),year+' exact title');
  assert.ok(html.includes('<h2>'+year+' resmî bordro parametreleri</h2>'));
  const parameters=html.match(/<table[^>]*data-historical-parameters="[^"]+"[^>]*>[\s\S]*?<\/table>/)?.[0]||'';
  assert.equal(parameters,historicalParameterTable(year).match(/<table\b[\s\S]*?<\/table>/)[0]);
  assert.equal([...parameters.matchAll(/<tr>/g)].length,2*data.periods.length+7);
  assert.ok(sources.pek.length===data.periods.length);
  assert.ok(html.includes('<h2>'+year+' brütten nete örnekleri</h2>'));
  const examples=html.match(/<table[^>]*data-historical-examples="[^"]+"[^>]*>[\s\S]*?<\/table>/)?.[0]||'';
  assert.equal(examples,historicalExampleTable(year).match(/<table\b[\s\S]*?<\/table>/)[0]);
  assert.equal([...examples.matchAll(/<tr>/g)].length,4);
  const rows=html.match(/<tbody data-historical-table>([\s\S]*?)<\/tbody>/)?.[1]||'';
  assert.equal(rows,historicalDefaultRows(year),year+' default raw HTML');
  assert.equal([...rows.matchAll(/<tr>/g)].length,12);
  assert.match(html,/<input id="first-amount"[^>]*value="[^"]+"/);
  assert.doesNotMatch(html,/<aside[^>]*data-historical-results[^>]*\bhidden\b/);
  assert.equal([...html.matchAll(/data-other-years="v1"/g)].length,1);
  const other=html.match(/<p[^>]*data-other-years="v1"[^>]*>[\s\S]*?<\/p>/)?.[0]||'';
  for(const y of HISTORICAL_YEARS)assert.equal(other.includes('href="/'+y+'-maas-hesaplama/"'),y!==year);
  if(year===2024)assert.ok(html.includes('<h2>2024 netten brüte maaş hesaplama</h2>'));
  const context=html.match(/data-year-context="[^"]+"[^>]*>[\s\S]*?<\/section>/)?.[0]||'';
  assert.ok(context&&context.includes(String(year)));
  if(data.periods.length>1)assert.match(context,/Temmuz/);
  const e=historicalExamples(year)[1];
  reports.push({year,periods:data.periods.length,examples:3,rows:12,defaultGross:e.first/100,januaryNet:e.rows[0].netKurus/100,decemberNet:e.rows[11].netKurus/100});
 }
 console.log('Prompt 13: '+JSON.stringify(reports));
}
