import { formFeedback } from './result-feedback.js';
import { months, pensionSupport, bonusComparison, carryWarning } from './annual-planning.js';

const money = n => (n / 100).toLocaleString('tr-TR', {style:'currency', currency:'TRY'});
const form = document.querySelector('[data-planning]');
if (form) {
  const result = form.querySelector('output');
  const feedback=formFeedback(form,result);
  const amount = key => Math.round(form.elements.namedItem(key).valueAsNumber * 100);
  form.addEventListener('input', () => { result.textContent = ''; });
  form.addEventListener('submit', event => {
    event.preventDefault();
    try {
      if (form.dataset.planning === 'bonus') {
        const month = Number(form.elements.namedItem('month').value);
        const { after, changes, annual } = bonusComparison(amount('base'), amount('bonus'), month);
        const lines = [
          `${months[month]} net farkı ${money(changes[month])}`,
          `2026 toplam net farkı ${money(annual)}`,
          `SGK tavanını aşan prim ${money(after[month].pendingBonusKurus)}`,
          carryWarning(after), '', 'Ay · Net farkı · Devreden primden kullanılan matrah'
        ];
        after.slice(month).forEach(row => lines.push(`${months[row.month]} · ${money(changes[row.month])} · ${money(row.sgkCarryAppliedKurus)}`));
        result.textContent = lines.join('\n');
      } else {
        const count = form.elements.namedItem('count').valueAsNumber;
        result.textContent = ['BES', 'OKS'].map(key => {
          const r = pensionSupport(amount(key+'Paid'), amount(key+'Monthly'), count);
          return `${key} • Yıl toplamı ${money(r.total)}\nTahmini devlet katkısı ${money(r.support)}\nLimite kalan kişisel ödeme ${money(r.remaining)}`;
        }).join('\n\n');
      }
    feedback.show();
    } catch (error) { feedback.fail(error.message); }
  });
}
