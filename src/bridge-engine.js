// All amounts in kuruş. Income stays nominal, costs and capital compound monthly.
export function bridge({months, savings, expense, income, inflation = 0, yieldRate = 0}) {
  if (![months,savings,expense,income].every(x=>Number.isSafeInteger(x)&&x>=0) ||
      months>720 || ![inflation,yieldRate].every(x=>Number.isFinite(x)&&x>=0&&x<=100))
    throw new Error('Süre 0–720 ay, oranlar %0–100 ve tutarlar sıfır veya pozitif olmalı.');
  const growth = (1+yieldRate/100)**(1/12);
  let cash=savings, shortfall=0, firstGap=null, required=0, discounted=0;
  for(let m=1;m<=months;m++){
    const gap=Math.round(expense*(1+inflation/100)**((m-1)/12))-income;
    cash=Math.round(cash*growth)-gap;
    discounted+=gap/growth**m;
    required=Math.max(required,discounted);
    if(cash<0){
      firstGap??=m;
      shortfall-=cash;
      cash=0;
    }
    if(![cash,shortfall,gap].every(Number.isSafeInteger)||!Number.isSafeInteger(Math.round(required)))
      throw new Error('Bu süre ve oranlar hesap sınırını aşıyor. Varsayımları azaltın.');
  }
  return {firstGap,shortfall,cash,extra:firstGap ? Math.max(1,Math.ceil(required)-savings) : 0};
}

export function monthsUntil(from,to) {
  const a=new Date(from), b=new Date(to);
  if (![a,b].every(d=>Number.isFinite(d.valueOf()))) throw new Error('Geçerli bir tarih girin.');
  return Math.max(0,12*(b.getUTCFullYear()-a.getUTCFullYear()) + b.getUTCMonth()-a.getUTCMonth() + Number(b.getUTCDate()>a.getUTCDate()));
}

export function compareExit({period,delay,netWage,pension,afterWage,now,later}) {
  if (![period,delay,netWage,pension,afterWage,now,later].every(x=>Number.isSafeInteger(x)&&x>=0)||delay>period||period>720)
    throw new Error('Karşılaştırma süresi bekleme süresinden kısa olamaz. Tutarları kontrol edin.');
  const immediate=now+(pension+afterWage)*period;
  const deferred=later+netWage*delay+(pension+afterWage)*(period-delay);
  if(![immediate,deferred].every(Number.isSafeInteger)) throw new Error('Tutar çok yüksek.');
  return { immediate, deferred, difference:deferred-immediate };
}
