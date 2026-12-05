import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, readFile, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { runPayrollAudit } from '../src/payroll-audit.js';
import { readPublishedPayrollAudit, PAYROLL_AUDIT_REPORT_URL } from '../content/payroll-audit-report.js';
import { addPayrollTestReport } from '../scripts/add-payroll-test-report.js';

test('build renders committed audit date and does not rewrite report evidence', async () => {
  const before=await readFile(PAYROLL_AUDIT_REPORT_URL,'utf8');
  const published=JSON.parse(before);
  const dir=await mkdtemp(join(tmpdir(),'payroll-audit-report-'));
  try {
    await mkdir(join(dir,'hesaplama-metodolojisi'));
    await writeFile(join(dir,'hesaplama-metodolojisi','index.html'),'<main></main>');
    for (let i=0;i<2;i++) {
      const audit=await addPayrollTestReport(dir);
      const report=await readFile(join(dir,'test-raporu','index.html'),'utf8');
      assert.equal(audit.executedAt,published.executedAt);
      assert.ok(report.includes('<time data-payroll-audit-run datetime="'+published.executedAt+'">'));
      assert.equal(await readFile(PAYROLL_AUDIT_REPORT_URL,'utf8'),before);
    }
  } finally {
    await rm(dir,{recursive:true,force:true});
  }
});

test('stale or unsuccessful audit results cannot be published', () => {
  const audit=runPayrollAudit();
  assert.equal(readPublishedPayrollAudit(audit).passed,audit.passed);
  assert.throws(()=>readPublishedPayrollAudit({...audit,total:audit.total+1}),/record:payroll-audit/);
  assert.throws(()=>readPublishedPayrollAudit({...audit,failed:1,status:'failed'}),/record:payroll-audit/);
});
