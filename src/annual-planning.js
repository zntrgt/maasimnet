import { calculatePayrollYear, summarizePayroll } from './payroll-engine.js';

export const months = 'Ocak Şubat Mart Nisan Mayıs Haziran Temmuz Ağustos Eylül Ekim Kasım Aralık'.split(' ');

// EGM 2026: only eligible personal payments. Apply independently per system.
export function pensionSupport(paid, monthly, count) {
  if (![paid, monthly, count].every(n => Number.isSafeInteger(n) && n >= 0) || count > 12)
    throw new RangeError('Katkı tutarını ve ay sayısını kontrol edin.');
  const total = paid + monthly * count;
  if (!Number.isSafeInteger(total)) throw new RangeError('Tutar çok yüksek.');
  const cap = 39636000;
  return { total, support: Math.round(Math.min(cap, total) / 5), remaining: Math.max(0, cap - total) };
}

export function bonusComparison(base, bonus, month) {
  if (!Number.isInteger(month) || month < 0 || month > 11) throw new RangeError('Ödeme ayını seçin.');
  const baseGrossKurusByMonth = Array(12).fill(base);
  const before = calculatePayrollYear({ baseGrossKurusByMonth });
  const extraGrossKurusByMonth = Array(12).fill(0);
  extraGrossKurusByMonth[month] = bonus;
  const after = calculatePayrollYear({ baseGrossKurusByMonth, extraGrossKurusByMonth });
  return {
    after,
    changes: after.map((row, i) => row.netKurus - before[i].netKurus),
    annual: summarizePayroll(after).annualNetKurus - summarizePayroll(before).annualNetKurus
  };
}

export function carryWarning(rows) {
  return rows.at(-1)?.pendingBonusKurus > 0
    ? 'Yıl sonunda devre konu prim kaldı. Ocak ve şubat etkileri bu yılın hesabına dahil değildir. Sonraki yılın bordrosunu ayrıca kontrol edin.'
    : '';
}
