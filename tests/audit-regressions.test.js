import test from 'node:test';
import assert from 'node:assert/strict';
import { markConsentIndependentCalculatorScripts } from '../scripts/apply-consent-management.js';
import { calculatePayrollYear } from '../src/payroll-engine.js';
import { resolveEstimateCeiling } from '../src/estimate-2027.js';

test('only essential calculator scripts run outside CMP auto-blocking', () => {
  const scripts = [
    '<script type="module" src="/assets/app.js?rev=123"></script>',
    '<script type="module" src="/assets/estimate-2027.js"></script>',
    '<script src="/assets/mobile-calculator-ux.js" defer></script>',
    '<script src="/assets/calculator-analytics.js"></script>',
    '<script src="https://example.com/assets/app.js"></script>',
    '<script data-src="/assets/app.js"></script>'
  ];
  const output = markConsentIndependentCalculatorScripts(scripts.join('\n'));
  const lines = output.split('\n');
  assert(lines.slice(0, 3).every(line => line.includes('data-cookieconsent="ignore"')));
  assert.deepEqual(lines.slice(3), scripts.slice(3));
  assert.equal(markConsentIndependentCalculatorScripts(output), output);
});

const months = (salary, bonuses = {}) => calculatePayrollYear({
  baseGrossKurusByMonth: Array.isArray(salary) ? salary : Array(12).fill(salary),
  extraGrossKurusByMonth: Array.from({length:12}, (_, i) => bonuses[i] ?? 0)
});

test('bonus over SGK ceiling goes into available room next two months only', () => {
  const rows = months(25_000_000, {5:10_000_000});
  assert.deepEqual(rows.slice(5, 9).map(r => r.sgkBaseKurus), [29_727_000, 29_727_000, 25_546_000, 25_000_000]);
  assert.deepEqual(rows.slice(5, 9).map(r => r.sgkCarryAppliedKurus), [0, 4_727_000, 546_000, 0]);
  assert.equal(rows[6].grossKurus, 25_000_000);
  assert.equal(rows[6].employeeSgkKurus, 4_161_780);
  assert.equal(rows[6].employeeUnemploymentKurus, 297_270);
  assert.equal(rows[6].employerUnemploymentKurus, 594_540);
});

test('only bonuses carry, current month has priority, and unused carry expires', () => {
  const high = months([35_000_000, 25_000_000, ...Array(10).fill(25_000_000)]);
  assert.equal(high[1].sgkBaseKurus, 25_000_000);
  const expired = months([25_000_000, 29_727_000, 29_727_000, ...Array(9).fill(25_000_000)], {0:10_000_000});
  assert.equal(expired[3].sgkCarryAppliedKurus, 0);
  const current = months(25_000_000, {0:10_000_000,1:3_000_000});
  assert.deepEqual(current.slice(0,4).map(r => r.sgkCarryAppliedKurus), [0, 1_727_000, 3_546_000, 0]);
});

test('2027 SGK ceiling is linked to the estimated minimum unless explicitly overridden', () => {
  assert.equal(resolveEstimateCeiling(42_939, false), 386_451);
  assert.equal(resolveEstimateCeiling(45_000, false, 386_451), 405_000);
  assert.equal(resolveEstimateCeiling(45_000.25, false), 405_002.25);
  assert.equal(resolveEstimateCeiling(45_000, true, 400_000), 400_000);
});
