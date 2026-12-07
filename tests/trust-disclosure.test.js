import test from 'node:test';
import assert from 'node:assert/strict';
import { renderTrustStrip } from '../scripts/apply-humanized-ux.js';
import { DATA_2026 } from '../src/data-2026.js';
import { runPayrollAudit } from '../src/payroll-audit.js';
test('A16 evidence links and counts derive from actual audit and data',()=>{
 const html=renderTrustStrip(),audit=runPayrollAudit();
 assert.equal((html.match(/<article class="enterprise-trust-item">/g)||[]).length,0);
 assert.ok(html.includes('Bu hesap neye dayanıyor?'));
 assert.ok(html.includes('ÇSGB · GİB · SGK'));
 assert.ok(html.includes('href="/hesaplama-metodolojisi/#net-maas-formulu"'));
 assert.ok(html.includes('data-cookiebot-renew'));
 assert.ok(html.includes(audit.passed+'/'+audit.total+' bordro sınır testi geçti'));
 assert.ok(html.includes('href="/hesaplama-metodolojisi/#test-raporu"'));
 assert.ok(html.includes('href="/veriler/2026/"'));
 assert.ok(html.includes('href="/gizlilik/"'));
 assert.match(html,/İstatistik izniyle ücret aralığı/);
 assert.doesNotMatch(html,/verilerin asla paylaşılmaz|%100 doğru|uzman onaylı/i);
});
