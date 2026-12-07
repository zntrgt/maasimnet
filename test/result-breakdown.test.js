import test from 'node:test';
import assert from 'node:assert/strict';
import { calculatePayrollYear, tlToKurus } from '../src/payroll-engine.js';
import { summarizeDeductions, renderDeductionBreakdown } from '../src/result-breakdown.js';

function rowsFor(grossTl) {
  return calculatePayrollYear({ baseGrossKurusByMonth: Array(12).fill(tlToKurus(grossTl)) });
}

test('kesinti dağılımı brüt − kesintiler = net eşitliğini korur', () => {
  for (const gross of [33030, 50000, 100000, 250000]) {
    const rows = rowsFor(gross);
    const summary = summarizeDeductions(rows);
    const { sgk, unemployment, incomeTax, stampTax } = summary.deductions;
    assert.equal(summary.grossKurus - sgk - unemployment - incomeTax - stampTax, summary.netKurus);
    assert.equal(summary.netKurus, Math.round(rows.reduce((t, r) => t + r.netKurus, 0) / 12));
    assert.ok(incomeTax >= 0 && stampTax >= 0);
  }
});

test('100.000 TL brüt için ortalama net, ana sayfa örneğiyle aynı', () => {
  const summary = summarizeDeductions(rowsFor(100000));
  assert.equal(summary.netKurus, 6949014);
});

test('render: tüm kalemler ve net satırı HTML içinde', () => {
  const html = renderDeductionBreakdown(summarizeDeductions(rowsFor(100000)), (k) => `${(k / 100).toFixed(2)} TL`);
  for (const label of ['Brüt maaş', 'SGK primi (işçi payı)', 'İşsizlik sigortası primi', 'Gelir vergisi', 'Damga vergisi', 'Toplam kesinti', 'Net maaş']) assert.ok(html.includes(label), label);
  assert.ok(html.includes('69490.14 TL'));
});

test('boş satırlarda hata verir', () => {
  assert.throws(() => summarizeDeductions([]), TypeError);
});
