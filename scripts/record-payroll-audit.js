import { spawnSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { runPayrollAudit } from '../src/payroll-audit.js';
import { PAYROLL_AUDIT_REPORT_URL } from '../content/payroll-audit-report.js';

const root = fileURLToPath(new URL('../', import.meta.url));
const test = spawnSync(process.execPath, ['--test', 'tests/payroll-audit.test.js'], {cwd:root,stdio:'inherit'});
if (test.error) throw test.error;
if (test.status !== 0) throw new Error('Bordro testleri başarısız; kayıt değiştirilmedi.');
const result = runPayrollAudit();
if (result.failed !== 0 || result.status !== 'passed') throw new Error('Bordro denetimi başarısız; kayıt değiştirilmedi.');
const completed = new Date();
const executedAt = new Intl.DateTimeFormat('en-CA',{year:'numeric',month:'2-digit',day:'2-digit',timeZone:'Europe/Istanbul'}).format(completed);
const {calculationYear,engineVersion,passed,total,status} = result;
const record = {executedAt,calculationYear,engineVersion,passed,total,status,
  evidence:{type:'explicit-payroll-test-run',testCompletedAt:completed.toISOString()}};
writeFileSync(PAYROLL_AUDIT_REPORT_URL,JSON.stringify(record,null,2)+'\n');
console.log('Bordro test kaydı güncellendi. content/payroll-audit-report.json dosyasını incele ve commit et.');
