import test from 'node:test';
import assert from 'node:assert/strict';
import { workedCases, parameterRows, renderMethodology } from '../content/auditable-payroll-methodology.js';
import { readPublishedPayrollAudit } from '../content/payroll-audit-report.js';
import { anchorForRoute, patchMethodLinks, addResultMethodStrip, METHOD_ANCHORS } from '../scripts/apply-auditable-methodology.js';
import worker from '../src/worker.js';
test('methodology examples reproduce six tested payroll cases',()=>{
  assert.equal(workedCases().length,6);
  assert.ok(parameterRows().every(r=>r.length===4&&r[3].includes('https://')));
  const html=renderMethodology(readPublishedPayrollAudit());
  for(const id of ['net-maas-formulu','netten-brute','yuvarlama','cozumlu-testler','test-raporu','parametre-tablosu','degisiklik-gecmisi'])assert.ok(html.includes('id="'+id+'"'));
  assert.match(html,/Sabit maksimum iterasyon sayısı veya ayrı tolerans parametresi tanımlı değildir/);
});
test('old report is a real 301 including slashless route',async()=>{
  for(const path of ['/test-raporu/','/test-raporu']){
    const response=await worker.fetch(new Request('https://maasim.net'+path),{ASSETS:{fetch(){throw Error('redirect must precede asset fetch')}}});
    assert.equal(response.status,301);
    assert.equal(response.headers.get('location'),'https://maasim.net/hesaplama-metodolojisi/#test-raporu');
  }
});
test('method links target route-specific anchors',()=>{
  assert.ok(Object.keys(METHOD_ANCHORS).length>=30);
  for(const route of Object.keys(METHOD_ANCHORS)){
    assert.equal(patchMethodLinks('<a href="/hesaplama-metodolojisi/">Yöntem</a>',route),'<a href="/hesaplama-metodolojisi/#'+anchorForRoute(route)+'">Yöntem</a>');
  }
  assert.equal(patchMethodLinks('<a href="/test-raporu/">Rapor</a>','/'),'<a href="/hesaplama-metodolojisi/#test-raporu">Rapor</a>');
});

test('calculator result strip follows the complete nested result panel and links to actual sources',()=>{
 const html='<div data-calculator-results hidden><div><div>result</div></div></div><section id="sayfa-kaynaklari"></section>';
 const updated=addResultMethodStrip(html,'/kidem-tazminati-hesaplama/');
 assert.match(updated,/<\/div><\/div><\/div><p data-result-method-strip="v1"/);
 assert.ok(updated.includes('href="#sayfa-kaynaklari"'));
 assert.ok(updated.includes('href="/hesaplama-metodolojisi/#metot-tazminat"'));
 assert.equal(addResultMethodStrip(updated,'/kidem-tazminati-hesaplama/'),updated);
});
