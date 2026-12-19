import test from 'node:test';
import assert from 'node:assert/strict';
import { THIN_NOINDEX_PATHS } from '../content/thin-content.js';
import { INDEXABLE_STATIC_PATHS } from '../content/site-metadata.js';
import { applyThinNoindexToHtml, THIN_ROBOTS_META } from '../scripts/apply-thin-noindex.js';
import { minimumWageFaq, bracketFaq } from '../scripts/add-historical-payroll-calculators.js';
import { getHistoricalPayrollData } from '../src/historical-payroll-data.js';

test('thin pages are excluded from indexable static paths', () => {
  for (const path of THIN_NOINDEX_PATHS) assert.ok(!INDEXABLE_STATIC_PATHS.includes(path), path);
});

test('thin noindex replaces an existing robots meta and inserts one when missing', () => {
  assert.equal(applyThinNoindexToHtml('<head><meta name="robots" content="index, follow"></head>', '/x/'), '<head>' + THIN_ROBOTS_META + '</head>');
  assert.equal(applyThinNoindexToHtml('<head></head>', '/x/'), '<head>' + THIN_ROBOTS_META + '</head>');
});

test('historical FAQ answers are year specific', () => {
  const a = minimumWageFaq(2023, getHistoricalPayrollData(2023))[1];
  assert.match(a, /Temmuz–Aralık/);
  assert.match(a, /13\.414,50/);
  const b = bracketFaq(2020, getHistoricalPayrollData(2020))[1];
  assert.match(b, /22\.000,00 tutarına kadar %15/);
  assert.match(b, /600\.000,00 üzeri %40/);
});
