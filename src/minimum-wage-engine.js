import { DATA_2026 } from './data-2026.js';
import { multiplyRateRoundedKurus } from './payroll-engine.js';

function assertInteger(value, fieldName, { min = 0, max = Number.MAX_SAFE_INTEGER } = {}) {
  if (!Number.isSafeInteger(value) || value < min || value > max) {
    throw new TypeError(`${fieldName} ${min} ile ${max} arasında bir tamsayı olmalıdır.`);
  }
}

// Common 30-day / 225-hour wage equivalents, rounded in kuruş.
export function minimumWageEquivalents(monthlyGrossKurus, monthlyNetKurus) {
  assertInteger(monthlyGrossKurus, 'Aylık brüt', {min: 1});
  assertInteger(monthlyNetKurus, 'Aylık net', {min: 1, max: monthlyGrossKurus});
  return {
    dailyGrossKurus: Math.round(monthlyGrossKurus / 30),
    dailyNetKurus: Math.round(monthlyNetKurus / 30),
    hourlyGrossKurus: Math.round(monthlyGrossKurus / 225),
    hourlyNetKurus: Math.round(monthlyNetKurus / 225)
  };
}

// Estimated minimum wage assumes the 2026 employee contribution rates and exemptions remain unchanged.
export function estimateMinimumWage2027(raiseBps) {
  assertInteger(raiseBps, 'Artış oranı', {min: 0, max: 30000});
  const payroll = DATA_2026.payroll;
  const monthlyGrossKurus = multiplyRateRoundedKurus(payroll.minimumGrossKurus, (10000 + raiseBps) * 100);
  const employeeSgkKurus = multiplyRateRoundedKurus(monthlyGrossKurus, payroll.employeeRatesPpm.sgk);
  const employeeUnemploymentKurus = multiplyRateRoundedKurus(monthlyGrossKurus, payroll.employeeRatesPpm.unemployment);
  const monthlyNetKurus = monthlyGrossKurus - employeeSgkKurus - employeeUnemploymentKurus;
  return Object.freeze({monthlyGrossKurus, monthlyNetKurus, ...minimumWageEquivalents(monthlyGrossKurus, monthlyNetKurus)});
}

export function calculateMinimumWage2026({ months = 1 } = {}) {
  assertInteger(months, 'Ay sayısı', { min: 1, max: 12 });
  const payroll = DATA_2026.payroll;
  const monthlyGrossKurus = payroll.minimumGrossKurus;
  const employeeSgkKurus = multiplyRateRoundedKurus(monthlyGrossKurus, payroll.employeeRatesPpm.sgk);
  const employeeUnemploymentKurus = multiplyRateRoundedKurus(monthlyGrossKurus, payroll.employeeRatesPpm.unemployment);
  const incomeTaxBaseKurus = monthlyGrossKurus - employeeSgkKurus - employeeUnemploymentKurus;
  const monthlyNetKurus = monthlyGrossKurus - employeeSgkKurus - employeeUnemploymentKurus;

  if (monthlyNetKurus !== payroll.referenceMinimumNetKurus) {
    throw new Error('2026 resmî net asgari ücret referansı ile hesap motoru eşleşmiyor.');
  }

  return Object.freeze({
    year: 2026,
    months,
    monthlyGrossKurus,
    employeeSgkKurus,
    employeeUnemploymentKurus,
    incomeTaxBaseKurus,
    incomeTaxKurus: 0,
    stampTaxKurus: 0,
    monthlyNetKurus,
    ...minimumWageEquivalents(monthlyGrossKurus, monthlyNetKurus),
    periodGrossKurus: monthlyGrossKurus * months,
    periodNetKurus: monthlyNetKurus * months,
    periodEmployeeSgkKurus: employeeSgkKurus * months,
    periodEmployeeUnemploymentKurus: employeeUnemploymentKurus * months
  });
}

export function minimumWageEngineVersion() {
  return Object.freeze({
    year: DATA_2026.year,
    reviewedAt: DATA_2026.checkedAt,
    monthlyGrossKurus: DATA_2026.payroll.minimumGrossKurus,
    referenceMinimumNetKurus: DATA_2026.payroll.referenceMinimumNetKurus,
    sourceKeys: Object.freeze(['minimumWage', 'minimumWageTaxExemption', 'sgk'])
  });
}

// Use only published gross/net; unknown deduction components are not inferred.
export function calculateMinimumWage2027(record, {months=1}={}) {
  assertInteger(months,'Ay sayısı',{min:1,max:12});
  if(!['announced','official'].includes(record.status)) throw new Error('2027 asgari ücret henüz açıklanmadı.');
  const monthlyGrossKurus=record.grossKurus,monthlyNetKurus=record.netKurus;
  return Object.freeze({year:2027,months,monthlyGrossKurus,monthlyNetKurus,...minimumWageEquivalents(monthlyGrossKurus,monthlyNetKurus),periodGrossKurus:monthlyGrossKurus*months,periodNetKurus:monthlyNetKurus*months});
}
