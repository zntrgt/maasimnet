import { reveal } from './calculator-actions.js';
import { attachActions } from './result-actions.js';
import {
  calculatePayrollYear,
  solveMonthlyGrossForFixedNet,
  summarizePayroll,
  tlToKurus,
  kurusToTl
} from './payroll-engine.js';

import { benefitBreakdown } from './benefit-engine.js';
import { carryWarning } from './annual-planning.js';
const MONTHS = ['Ocak','Şubat','Mart','Nisan','Mayıs','Haziran','Temmuz','Ağustos','Eylül','Ekim','Kasım','Aralık'];
const remember = document.getElementById('comparison-remember');
const STORAGE_KEY = 'maasim-offer-comparison-v1';

const parseMoney = (value) => Math.max(0, Number(String(value || '').replace(/\./g, '').replace(',', '.')) || 0);
const money = (kurus) => new Intl.NumberFormat('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(kurusToTl(kurus)) + ' ₺';

function getValue(id) {
  return document.getElementById(id)?.value || '';
}

function readPackage(prefix) {
  return {
    food: tlToKurus(parseMoney(getValue(`${prefix}-food`))),
    travel: tlToKurus(parseMoney(getValue(`${prefix}-road`))),
    days: Number(getValue(`${prefix}-days`)),
    early: Number(getValue(`${prefix}-early`)),
    bonus: parseMoney(getValue(`${prefix}-bonus`)),
    month: Number(getValue(`${prefix}-month`)),
    taxable: parseMoney(getValue(`${prefix}-taxable`)),
    mode: getValue(`${prefix}-mode`),
    salaryTl: parseMoney(getValue(`${prefix}-salary`)),
    extraTl: parseMoney(getValue(`${prefix}-extra`)),
    benefitTl: parseMoney(getValue(`${prefix}-benefit`))
  };
}

function grossesFor(mode, monthlyValueTl) {
  if (mode === 'net') {
    return solveMonthlyGrossForFixedNet({ targetNetKurus: tlToKurus(monthlyValueTl), employerScheme: 'other' });
  }
  return Array(12).fill(tlToKurus(monthlyValueTl));
}

function firstBracketMonth(rows, ratePpm) {
  const row = rows.find((item) => item.incomeTaxRatesPpm.includes(ratePpm));
  return row ? MONTHS[row.month] : 'Yıl içinde girilmiyor';
}

function calculateScenario({ currentPackage, offerPackage = null, startMonth = 0 }) {
  const currentGrosses = grossesFor(currentPackage.mode, currentPackage.salaryTl);
  const offerGrosses = offerPackage ? grossesFor(offerPackage.mode, offerPackage.salaryTl) : currentGrosses;
  const baseGrossKurusByMonth = currentGrosses.map((gross, month) => month < startMonth ? gross : offerGrosses[month]);
  const active = month => month < startMonth || !offerPackage ? currentPackage : offerPackage;
  baseGrossKurusByMonth.forEach((_, month) => { baseGrossKurusByMonth[month] += tlToKurus(active(month).taxable); });
  const extraGrossKurusByMonth = Array.from({ length: 12 }, (_, month) => {
    const extraTl = month < startMonth || !offerPackage ? currentPackage.extraTl : offerPackage.extraTl;
    const pkg = active(month);
    return tlToKurus(extraTl) + (pkg.month === month ? tlToKurus(pkg.bonus) : 0);
  });
  const annualBenefitsKurus = Array.from({ length: 12 }, (_, month) => {
    const benefitTl = month < startMonth || !offerPackage ? currentPackage.benefitTl : offerPackage.benefitTl;
    return tlToKurus(benefitTl);
  }).reduce((sum, value) => sum + value, 0);

  const cashAllowances = Array.from({length:12},(_,month)=>{
    const {food, travel, days, early}=active(month);
    if(days>28) throw new Error('Aylık gün sayısı 28’i aşamaz.');
    const split=food ? early : Math.min(days,16);
    return benefitBreakdown({month,food,travel,days,early:split});
  });
  const rows = calculatePayrollYear({ baseGrossKurusByMonth, extraGrossKurusByMonth, cashAllowances, employerScheme: 'other' });
  const summary = summarizePayroll(rows);

  return {
    rows,
    summary,
    annualBenefitsKurus,
    cashAllowances,
    totalPackageKurus: summary.annualNetKurus + annualBenefitsKurus,
    first27Month: firstBracketMonth(rows, 270000),
    first35Month: firstBracketMonth(rows, 350000)
  };
}

function setText(id, value) {
  const element = document.getElementById(id);
  if (element) element.textContent = value;
}

function signedMoney(valueKurus) {
  const sign = valueKurus > 0 ? '+' : valueKurus < 0 ? '-' : '';
  return sign + money(Math.abs(valueKurus));
}

function render(event) {
  setText('comparison-status','');
  const panel=document.querySelector('.compare-results');
  panel.hidden=false;
  try {
    update();
    attachActions(panel);
    if (event?.type === 'input') document.dispatchEvent(new Event('maasim-ad-eligible'));
  }
  catch(error){
    panel.hidden=true;
    panel.nextElementSibling?.matches('[data-result-actions]') && panel.nextElementSibling.remove();
    setText('offer-warning',error.message);
  }
}
function update() {
  const startMonth = Number(getValue('offer-start-month') || 0);
  const currentPackage = readPackage('current');
  const offerPackage = readPackage('offer');
  const current = calculateScenario({ currentPackage });
  const offer = calculateScenario({ currentPackage, offerPackage, startMonth });

  const annualNetDiff = offer.summary.annualNetKurus - current.summary.annualNetKurus;
  const averageNetDiff = offer.summary.averageNetKurus - current.summary.averageNetKurus;
  const packageDiff = offer.totalPackageKurus - current.totalPackageKurus;
  const employerCostDiff = offer.summary.annualEmployerCostKurus - current.summary.annualEmployerCostKurus;

  setText('compare-annual-net-diff', signedMoney(annualNetDiff));
  setText('compare-average-net-diff', signedMoney(averageNetDiff));
  setText('compare-package-diff', signedMoney(packageDiff));
  setText('compare-employer-cost-diff', signedMoney(employerCostDiff));
  setText('current-annual-net', money(current.summary.annualNetKurus));
  setText('offer-annual-net', money(offer.summary.annualNetKurus));
  setText('current-average-net', money(current.summary.averageNetKurus));
  setText('offer-average-net', money(offer.summary.averageNetKurus));
  setText('current-first-27', current.first27Month);
  setText('offer-first-27', offer.first27Month);
  setText('current-first-35', current.first35Month);
  setText('offer-first-35', offer.first35Month);

  for(const [key,scenario] of [['current',current],['offer',offer]]){
    const total=field=>scenario.cashAllowances.reduce((sum,a)=>sum+a[field],0);
    setText(key+'-cash',money(total('cash')));
    setText(key+'-gv',money(total('exemptTax')));
    setText(key+'-sgk',money(total('exemptSgk')));
    setText(key+'-other',money(scenario.annualBenefitsKurus));
    setText(key+'-package',money(scenario.totalPackageKurus));
  }
  const verdict = annualNetDiff > 0
    ? `Yeni teklif yıllık net gelirde ${money(annualNetDiff)} avantaj sağlıyor.`
    : annualNetDiff < 0
      ? `Yeni teklif yıllık net gelirde ${money(Math.abs(annualNetDiff))} daha düşük kalıyor.`
      : 'İki senaryonun yıllık net geliri aynı.';
  setText('comparison-verdict', verdict);
  setText('offer-warning', [
    offerPackage.bonus && offerPackage.month < startMonth ? 'Yeni prim başlangıç ayından önce olduğu için dışarıda bırakıldı.' : '',
    carryWarning(current.rows) || carryWarning(offer.rows)
  ].filter(Boolean).join(' '));

  if (!remember.checked) return;
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify({
    optedIn: true,
    extras: Object.fromEntries([...document.querySelectorAll('#comparison-form details [data-compare-input]')].map(el => [el.id,el.value])),
    currentMode: getValue('current-mode'), currentSalary: getValue('current-salary'), currentExtra: getValue('current-extra'), currentBenefit: getValue('current-benefit'),
    offerMode: getValue('offer-mode'), offerSalary: getValue('offer-salary'), offerExtra: getValue('offer-extra'), offerBenefit: getValue('offer-benefit'),
    offerStartMonth: getValue('offer-start-month')
   }));
    setText('storage-status','Bu cihazda kayıt açık.');
  } catch {
    remember.checked = false;
    setText('storage-status','Kayıt yapılamadı. Eski kayıt varsa silmek için tarayıcıdaki site verilerini temizleyin.');
  }
}

function restore() {
  try {
    const state = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    if (!state) return;
    if (state.optedIn !== true) {
      setText('storage-status','Eski sürümden bir kayıt var. Üzerine yazmak için kutuyu işaretleyin veya silmek için Verileri sıfırla seçeneğini kullanın.');
      return;
    }
    remember.checked = true;
    const mapping = {
      ...Object.fromEntries([...document.querySelectorAll('#comparison-form details [data-compare-input]')].map(el => [el.id,state.extras?.[el.id]])),
      'current-mode': state.currentMode, 'current-salary': state.currentSalary, 'current-extra': state.currentExtra, 'current-benefit': state.currentBenefit,
      'offer-mode': state.offerMode, 'offer-salary': state.offerSalary, 'offer-extra': state.offerExtra, 'offer-benefit': state.offerBenefit,
      'offer-start-month': state.offerStartMonth
    };
    Object.entries(mapping).forEach(([id, value]) => {
      const element = document.getElementById(id);
      if (element && value !== undefined && value !== null) element.value = value;
    });
  } catch {
    // Ignore blocked storage or an invalid saved comparison.
  }
}

function clearSaved() {
  remember.checked = false;
  try {
    localStorage.removeItem(STORAGE_KEY);
    setText('storage-status','Bu tarayıcıda kayıt kapalı.');
  } catch {
    setText('storage-status','Silme doğrulanamadı. Tarayıcıdaki site verilerini temizleyin.');
  }
}

function reset() {
  clearSaved();
  const form=document.getElementById('comparison-form');
  form.reset();
  render();
  setText('comparison-status','Örnek tutarlar geri yüklendi.');
  reveal(document.getElementById('comparison-status'));
}

remember.checked = false;
remember.addEventListener('change', () => remember.checked ? render() : clearSaved());
restore();
document.querySelectorAll('[data-compare-input]').forEach((element) => element.addEventListener('input', render));
document.getElementById('comparison-reset')?.addEventListener('click', reset);
render();
