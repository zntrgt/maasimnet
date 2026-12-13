import { DATA_2026 as data } from './data-2026.js';

const {mealAllowance: meal,bes} = data.publishedData;
const requireAmounts = (...values) => {
  if(!values.every(v=>Number.isSafeInteger(v) && v>=0 && v<=1e11))
    throw new RangeError('Tutarları sıfır veya pozitif girin ve üst sınırı kontrol edin.');
};
export function benefitBreakdown({month,days,early=0,food=0,travel=0,card=false,health=0,employerBes=0}){
  requireAmounts(days,early,food,travel,health,employerBes);
  if(!Number.isInteger(month)||month<0||month>11||days>new Date(Date.UTC(2026,month+1,0)).getUTCDate())
    throw new RangeError('Fiilî gün sayısı ayın gün sayısını aşamaz.');
  if(month===3 && (early>16||early>days||days-early>14))
    throw new RangeError('Nisan için ilk 16 gün ve kalan 14 gündeki çalışma sayılarını kontrol edin.');
  const oldDays=month<3?days:month===3?early:0;
  const foodGv=days*Math.min(food,meal.incomeTaxDailyKurus);
  const foodSgk=oldDays*Math.min(food,meal.sgkPreviousDailyKurus)+(days-oldDays)*Math.min(food,meal.sgkDailyKurus);
  // GVK 23/10, 332 sayılı Tebliğ. Only restricted public transit instruments.
  const travelGv=card?days*Math.min(travel,15800):0;
  const coverage=health+employerBes;
  const combinedCap=Math.round(data.payroll.minimumGrossKurus*bes.sgkCombinedMonthlyRatePpm/1e6);
  const insuranceExempt=Math.min(coverage,combinedCap);
  const cash=days*(food+(card?0:travel));
  const exemptTax=foodGv+travelGv;
  const exemptSgk=foodSgk+(card?days*travel:0);
  return {cash,foodGv,foodSgk,travelGv,combinedCap,insuranceExempt,
    insuranceExcess:coverage-insuranceExempt,exemptTax,exemptSgk,
    taxable:days*(food+travel)-exemptTax,sgkBase:days*(food+travel)-exemptSgk};
}

// Voluntary BES, full settlement, no partial withdrawals or prior-period adjustments.
export function besExit({years,reason,paid,balance,statePaid,stateBalance}){
  requireAmounts(years,paid,balance,statePaid,stateBalance);
  if(!['leave','retire','death','disability'].includes(reason)||years>100)
    throw new RangeError('Süreyi ve çıkış nedenini kontrol edin.');
  if(reason==='retire'&&years<10)throw new Error('BES emekliliği için en az 10 yıl ve 56 yaş gerekir. Erken ayrılmayı seçin.');
  const full=reason!=='leave';
  const vested=full?100:years>=10?60:years>=6?35:years>=3?15:0;
  const rate=full?5:years>=10?10:15;
  const state=Math.round(stateBalance*vested/100);
  const gross=balance+state;
  const gain=Math.max(0,gross-paid-Math.round(statePaid*vested/100));
  const tax=Math.round(gain*rate/100);
  return {vested,rate,state,gross,gain,tax,net:gross-tax};
}
