// Brütten nete aylık ortalama kesinti dağılımı (Design v3, PR 2).
// Hesap motorunun satırlarını kullanır; yeni bir hesaplama yapmaz.

export const BREAKDOWN_ITEMS = Object.freeze([
  { key: 'sgk', label: 'SGK primi (işçi payı)', tone: 'sgk' },
  { key: 'unemployment', label: 'İşsizlik sigortası primi', tone: 'unemployment' },
  { key: 'incomeTax', label: 'Gelir vergisi', tone: 'income-tax' },
  { key: 'stampTax', label: 'Damga vergisi', tone: 'stamp-tax' }
]);

function sum(rows, pick) {
  return rows.reduce((total, row) => total + pick(row), 0);
}

export function summarizeDeductions(rows) {
  if (!Array.isArray(rows) || rows.length === 0) throw new TypeError('rows boş olmayan bir bordro dizisi olmalıdır.');
  const count = rows.length;
  const average = (pick) => Math.round(sum(rows, pick) / count);
  const grossKurus = average((row) => row.grossKurus);
  const netKurus = average((row) => row.netKurus);
  const sgk = average((row) => (row.employeeSgkKurus || 0) + (row.employeeSgdpKurus || 0));
  const unemployment = average((row) => row.employeeUnemploymentKurus || 0);
  const stampTax = average((row) => row.payableStampTaxKurus || 0);
  // Yuvarlama farkı gelir vergisi satırında toplanır; böylece brüt − kesintiler = net birebir tutar.
  const incomeTax = grossKurus - netKurus - sgk - unemployment - stampTax;
  return Object.freeze({ grossKurus, netKurus, deductions: Object.freeze({ sgk, unemployment, incomeTax, stampTax }) });
}

function percent(part, whole) {
  return whole > 0 ? Math.max(0, (part / whole) * 100) : 0;
}

export function renderDeductionBreakdown(summary, formatKurus) {
  const { grossKurus, netKurus, deductions } = summary;
  const totalDeductions = grossKurus - netKurus;
  const segments = [
    { tone: 'net', value: netKurus },
    ...BREAKDOWN_ITEMS.map((item) => ({ tone: item.tone, value: deductions[item.key] }))
  ].filter((segment) => segment.value > 0)
    .map((segment) => `<span class="result-breakdown__segment result-breakdown__segment--${segment.tone}" style="flex-grow:${percent(segment.value, grossKurus).toFixed(3)}"></span>`)
    .join('');
  const rows = BREAKDOWN_ITEMS.map((item) => `<div class="result-breakdown__row">
      <dt><span class="result-breakdown__dot result-breakdown__dot--${item.tone}" aria-hidden="true"></span>${item.label}</dt>
      <dd>−${formatKurus(deductions[item.key])}</dd>
    </div>`).join('');
  return `<div class="result-breakdown__bar" aria-hidden="true">${segments}</div>
    <dl class="result-breakdown__list">
      <div class="result-breakdown__row result-breakdown__row--gross"><dt>Brüt maaş</dt><dd>${formatKurus(grossKurus)}</dd></div>
      ${rows}
      <div class="result-breakdown__row result-breakdown__row--total"><dt>Toplam kesinti <small>(%${percent(totalDeductions, grossKurus).toLocaleString('tr-TR', { maximumFractionDigits: 1 })})</small></dt><dd>−${formatKurus(totalDeductions)}</dd></div>
      <div class="result-breakdown__row result-breakdown__row--net"><dt><span class="result-breakdown__dot result-breakdown__dot--net" aria-hidden="true"></span>Net maaş</dt><dd>${formatKurus(netKurus)}</dd></div>
    </dl>`;
}
