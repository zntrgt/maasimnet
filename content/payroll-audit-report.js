import { readFileSync } from 'node:fs';
import { runPayrollAudit } from '../src/payroll-audit.js';

// Publication metadata, not the deployment clock. Only the explicit report
// recording command writes this file, which must then be committed.
export const PAYROLL_AUDIT_REPORT_URL = new URL('./payroll-audit-report.json', import.meta.url);

export function readPublishedPayrollAudit(current = runPayrollAudit()) {
  const record = JSON.parse(readFileSync(PAYROLL_AUDIT_REPORT_URL, 'utf8'));
  const date = record.executedAt;
  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
      Number.isNaN(Date.parse(date)) || new Date(date).toISOString().slice(0,10) !== date) {
    throw new Error('Kaydedilmiş bordro test tarihi geçersiz.');
  }
  if (record.status !== 'passed' || record.passed !== record.total ||
      current.failed !== 0 || current.status !== 'passed' ||
      ['calculationYear','engineVersion','passed','total'].some(key => record[key] !== current[key])) {
    throw new Error('Bordro test raporu güncel başarılı testlerle eşleşmiyor. npm run record:payroll-audit çalıştır ve raporu commit et.');
  }
  return Object.freeze({...current, executedAt: date});
}
