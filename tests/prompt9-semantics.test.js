import test from 'node:test';
import assert from 'node:assert/strict';
import { semanticMarkup, headingList, auditHeadingOutline } from '../scripts/apply-prompt9-semantics.js';
test('heading semantics retain FAQ disclosure and numeric UI value id',()=>{
  const input='<h1>Hesapla</h1><h3>Sonuçlar</h3><h4 id="rate">0%</h4><h2>Sık sorulan sorular</h2><details><summary>Net maaş nedir?</summary><p>Yanıt.</p></details>';
  const output=semanticMarkup(input);
  assert.match(output,/<h2>Sonuçlar<\/h2>/);
  assert.match(output,/<span id="rate" data-ui-value-heading="v1">0%<\/span>/);
  assert.match(output,/<summary><h3>Net maaş nedir\?<\/h3><\/summary>/);
  assert.equal(auditHeadingOutline(output,'fixture'),4);
  assert.throws(()=>auditHeadingOutline('<h1>One</h1><h3>Skip</h3>','fixture'),/skipped heading/);
  assert.throws(()=>auditHeadingOutline('<h1>One</h1><h1>Two</h1>','fixture'),/exactly one H1/);
});
test('semantic pass does not alter script or style text, nonzero currency, or TL reference amount',()=>{
  const input='<h1>Hesap</h1><p id="stat-test">0,00 ₺</p><p>100,00 ₺</p><td>0,00 TL</td><script>const n="0,00 ₺";</script>';
  const output=semanticMarkup(input,{calculator:true});
  assert.ok(output.includes('<p id="stat-test">—</p>'));
  assert.ok(output.includes('<p>100,00 ₺</p>'));
  assert.ok(output.includes('<td>0,00 TL</td>'));
  assert.ok(output.includes('<script>const n="0,00 ₺";</script>'));
});
