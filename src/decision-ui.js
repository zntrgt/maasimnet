import { bridge, monthsUntil, compareExit } from './bridge-engine.js';
import { buildDressedGross, calculateSeverance } from './termination-engine.js';
import { calculateRetirement } from './retirement-engine.js';
import { bonusComparison, carryWarning, months } from './annual-planning.js';

const tl = n => (n/100).toLocaleString('tr-TR',{style:'currency',currency:'TRY'});
const date = iso => iso.split('-').reverse().join('.');
const form = document.querySelector('[data-decision]');
if (form) {
  const mode = form.dataset.decision;
  const result = form.querySelector('output');
  const input = key => form.elements.namedItem(key);
  const num = key => input(key).valueAsNumber;
  const val = key => input(key).value;
  const money = key => Math.round(num(key)*100);
  if(mode==='runway' && location.hash==='#sgk'){
    try {
      const key='maasim-bridge-date';
      const data=JSON.parse(sessionStorage.getItem(key));
      sessionStorage.removeItem(key);
      if(data && Date.now()-data.time<60000 && /^\d{4}-\d{2}-\d{2}$/.test(data.target)){
        input('target').value=data.target;
        input('from').value=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Istanbul'}).format(new Date());
        form.querySelector('p').textContent='Yürürlükteki kurallara göre hesaplanan tarih aktarıldı. İlk ödeme farklıysa hedefi düzeltin. Tutarları TL olarak girin.';
      }
    } catch { /* Manual dates are always available. */ }
  }
  const benefits = () => ({
    baseGrossKurus: money('gross'), mealKurus: money('meal'), transportKurus: money('road'),
    regularOtherKurus: money('other'), annualRegularBenefitsKurus: money('annual')
  });
  function evaluate() {
    if (mode === 'bonus') {
      const run = key => {
        const i=Number(val(key));
        const {annual,changes,after}=bonusComparison(money('gross'),money('extra'),i);
        const details = after.slice(i).map(row=>`${months[row.month]} · ${tl(changes[row.month])} · ${tl(row.sgkCarryAppliedKurus)}`);
        return { annual, text:[`${months[i]} ödemesi · Yıllık net fark ${tl(annual)}`,`Ödeme ayı net farkı ${tl(changes[i])}`,carryWarning(after),'Ay · Net fark · Önceki primden kullanılan matrah',...details].filter(Boolean).join('\n') };
      };
      const a=run('monthA'), b=run('monthB');
      return `İkinci seçeneğin 2026 net farkı ${tl(b.annual-a.annual)}\n\n${a.text}\n\n${b.text}`;
    }
    if (mode === 'dressed') {
      const r=buildDressedGross(benefits());
      return `Giydirilmiş aylık brüt ${tl(r.dressedGrossKurus)}\nDüzenli yıllık primin aylık payı ${tl(r.annualRegularBenefitsMonthlyKurus)}\nToplam aylık ek menfaat ${tl(r.dressedGrossKurus-money('gross'))}`;
    }
    if (mode === 'exit') {
      const r=compareExit({period:num('period'),delay:num('delay'),netWage:money('net'),pension:money('pension'),
        afterWage:money('after'),now:money('now'),later:money('later')});
      return `Hemen emeklilik ${tl(r.immediate)}\nErtelenmiş emeklilik ${tl(r.deferred)}\nErtelemenin toplam nakit farkı ${tl(r.difference)}`;
    }
    const budget = {savings:money('savings'),income:money('income'),expense:money('expense'),inflation:num('inflation'),yieldRate:num('yieldRate')};
    const report = months => {
      const r=bridge({...budget,months});
      return [`Plan süresi ${months} ay`,r.firstGap ? `İlk açık ${r.firstGap}. ayda` : 'Dönem boyunca açık yok',
        `Bugün gereken ek birikim (yaklaşık) ${tl(r.extra)}`,`Dönem boyunca karşılanamayan toplam ${tl(r.shortfall)}`,`Kalan bakiye ${tl(r.cash)}`].join('\n');
    };
    if(mode==='runway'){
      let summary='';
      if(input('include').checked) {
        if (!val('entry') || !val('leave') || !money('gross')) throw new Error('Kıdem için giriş, çıkış ve brüt ücreti doldurun.');
        const s=calculateSeverance({...benefits(),startIso:val('entry'),endIso:val('leave')});
        if(!s.eligibleByDuration) throw new Error('Kıdem için bir yıllık süre tamamlanmamış. Kıdem seçimini kaldırarak devam edin.');
        budget.savings+=s.netKurus;
        summary=`Dahil edilen tahmini net kıdem ${tl(s.netKurus)}\n`;
      }
      if(val('target')<val('from')) throw new Error('Hedef tarih bütçe başlangıcından önce olamaz.');
      if(input('include').checked && val('leave')>val('from')) throw new Error('Başlangıçta henüz alınmamış kıdemi birikime eklemeyin.');
      return summary+report(monthsUntil(val('from'),val('target')));
    }
    const asOf = new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Istanbul'}).format(new Date());
    const r=calculateRetirement({gender:val('gender'),birthDate:val('birth'),startDate:val('start'),asOf,
      currentDays:num('days'),daysPerYear:num('rate'),status:'4a'});
    if(r.regime!=='transition') throw new Error('Bu senaryo yalnızca 9 Eylül 1999 – 30 Nisan 2008 arası 4/a girişlerini kapsar.');
    const describe = (title,option) => {
      if(!option?.eligibleDate) return title+'\nPrim varsayımıyla tarih hesaplanamıyor.';
      const n=monthsUntil(asOf,option.eligibleDate);
      return title+' · '+date(option.eligibleDate)+'\n'+report(n);
    };
    const delta = r.proposalGainDays == null ? '' : `\n\nMevcut tarih eksi öneri tarihi · ${r.proposalGainDays} gün`;
    return describe('Yürürlükteki 4/a',r.earliest)+'\n\n'+describe('EMADDER varsayımı, yasalaşmadı',r.proposal)+delta;
  }
  const optional=form.querySelector('fieldset');
  function sync(){
    result.textContent='';
    if(optional) optional.hidden=optional.disabled=!input('include').checked;
  }
  sync();
  form.addEventListener('input',sync);
  form.addEventListener('submit',event=>{
    event.preventDefault();
    try {result.textContent=evaluate();} catch(err) {result.textContent=err.message;}
    result.scrollIntoView({block:'nearest'});
  });
}
