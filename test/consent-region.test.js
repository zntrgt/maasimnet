import test from 'node:test';
import assert from 'node:assert/strict';
import { needsTcf, TCF_COUNTRIES } from '../src/consent-region.js';

test('TCF stays on for EEA, UK, Switzerland and unknown countries', () => {
  for (const code of ['DE', 'FR', 'NL', 'IE', 'NO', 'IS', 'LI', 'GB', 'CH', 'de']) assert.equal(needsTcf(code), true, code);
  for (const code of [undefined, '', 'XX', 'T1', 'ZZZ']) assert.equal(needsTcf(code), true, String(code));
  assert.equal(TCF_COUNTRIES.size, 32);
});

test('TCF is dropped for Turkey and other non-GDPR countries', () => {
  for (const code of ['TR', 'US', 'AZ', 'tr']) assert.equal(needsTcf(code), false, code);
});
