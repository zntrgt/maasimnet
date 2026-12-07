import { readPublishedPayrollAudit } from '../content/payroll-audit-report.js';
import { rm } from 'node:fs/promises';
import { join } from 'node:path';

// The public report now lives inside the methodology page; the legacy route is a Worker 301.
export async function addPayrollTestReport(distDir) {
  const audit = readPublishedPayrollAudit();
  if (audit.failed !== 0) throw new Error('Bordro test raporu başarısız.');
  await rm(join(distDir,'test-raporu'),{recursive:true,force:true});
  return audit;
}
