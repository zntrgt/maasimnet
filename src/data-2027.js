import { DATA_2026 } from './data-2026.js';

// Monetary values are integer kuruş; rates are ppm, except YDO (basis points).
const checkedAt = '2026-11-25';
const pending = (key,label,unit) => Object.freeze({key,label,unit,value:null,status:'bekleniyor',effective_from:null,source_name:null,source_url:null,source_date:null,last_checked:checkedAt});
const ydo = Object.freeze({key:'yeniden_degerleme',label:'2026 yılı yeniden değerleme oranı',unit:'bps',value:2783,status:'aciklandi',effective_from:null,source_name:'Resmî Gazete — 599 sıra numaralı VUK Genel Tebliği',source_url:'https://www.resmigazete.gov.tr/eskiler/2026/11/20261124-3.htm',source_date:'2026-11-24',last_checked:checkedAt});
export const PARAMETERS_2027 = Object.freeze([
  pending('asgari_ucret_brut','Brüt asgari ücret','kurus'),
  pending('asgari_ucret_net','Net asgari ücret','kurus'),
  pending('sgk_taban','Aylık SGK tabanı','kurus'),
  pending('sgk_tavan','Aylık SGK tavanı','kurus'),
  ...[1,2,3,4].map(i=>pending('gv_esik_'+i,'Ücret gelir vergisi '+i+'. dilim üst sınırı','kurus')),
  pending('damga_vergisi','Damga vergisi oranı','ppm'),
  pending('sgk_isci','SGK çalışan oranı','ppm'),
  pending('sgk_isveren_imalat','SGK işveren oranı (imalat, indirimli)','ppm'),
  pending('sgk_isveren_diger','SGK işveren oranı (diğer, indirimli)','ppm'),
  pending('sgk_isveren_indirimsiz','SGK işveren oranı (indirimsiz)','ppm'),
  pending('issizlik_isci','İşsizlik sigortası çalışan oranı','ppm'),
  pending('issizlik_isveren','İşsizlik sigortası işveren oranı','ppm'),
  pending('kidem_tavani','Ocak–Haziran kıdem tazminatı tavanı','kurus'),
  ydo
]);
// Review separately from numeric parameters: the engine implements the existing cumulative
// minimum-wage income tax exemption and stamp-tax exemption for standard full-month 4/a.
export const PAYROLL_RULE_REVIEW_2027 = Object.freeze({
  status:'bekleniyor', effective_from:null, source_date:null, last_checked:null,
  tax_rate_source_url:null, income_exemption_source_url:null, stamp_exemption_source_url:null,
  standard_full_month_source_url:null, tax_rates_ppm:null, model:null
});
const requiredPayrollKeys = ['asgari_ucret_brut','asgari_ucret_net','sgk_taban','sgk_tavan',
  ...[1,2,3,4].map(i=>'gv_esik_'+i),'damga_vergisi','sgk_isci','sgk_isveren_imalat',
  'sgk_isveren_diger','sgk_isveren_indirimsiz','issizlik_isci','issizlik_isveren'];
const validDate = s => typeof s==='string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s)) && new Date(s).toISOString().slice(0,10)===s;
const trustedSource = s => {
  try {const u=new URL(s);return u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&
    ['resmigazete.gov.tr','gib.gov.tr','sgk.gov.tr','csgb.gov.tr','mevzuat.gov.tr'].some(host=>u.hostname===host||u.hostname.endsWith('.'+host));}catch{return false;}
};
function validateOfficialPayroll2027(records,review){
  if(review.status!=='aciklandi') return false;
  if(!requiredPayrollKeys.every(k=>officialValue(k,records)!==null)) throw new Error('Tam resmî mod için gerekli bordro kayıtları eksik');
  if(review.model!=='standard-4a-cumulative-exemption-v1'||review.effective_from!=='2027-01-01'||
    !validDate(review.source_date)||!validDate(review.last_checked)||review.last_checked<review.source_date||
    !['tax_rate_source_url','income_exemption_source_url','stamp_exemption_source_url','standard_full_month_source_url'].every(k=>trustedSource(review[k]))||
    !Array.isArray(review.tax_rates_ppm)||review.tax_rates_ppm.length!==5||
    !review.tax_rates_ppm.every((v,i,a)=>Number.isSafeInteger(v)&&v>0&&v<=1000000&&(i===0||v>a[i-1]))) throw new Error('2027 bordro kuralı doğrulaması eksik veya desteklenmiyor');
  for(const key of requiredPayrollKeys){
    const p=records.find(r=>r.key===key);
    if(!trustedSource(p.source_url)||p.effective_from!=='2027-01-01'||!validDate(p.source_date)||!validDate(p.last_checked)||p.last_checked<p.source_date) throw new Error('2027 bordro kaynağı veya geçerlilik tarihi eksik: '+key);
    if(p.unit==='ppm'&&p.value>1000000) throw new Error('Geçersiz oran: '+key);
  }
  const v=k=>officialValue(k,records);
  const wage=minimumWageRecord2027(records);
  const thresholds=[1,2,3,4].map(i=>v('gv_esik_'+i));
  if(wage.status!=='official'||v('sgk_taban')!==wage.grossKurus||v('sgk_tavan')<wage.grossKurus||
    thresholds.some((n,i)=>n<=0||(i>0&&n<=thresholds[i-1]))||
    wage.grossKurus-Math.round(wage.grossKurus*v('sgk_isci')/1000000)-Math.round(wage.grossKurus*v('issizlik_isci')/1000000)!==wage.netKurus)
    throw new Error('2027 bordro parametreleri motorun desteklediği standart kapsamla uyuşmuyor');
  return true;
}
export function officialPayrollValidation2027(records=PARAMETERS_2027,review=PAYROLL_RULE_REVIEW_2027){
  try{return {ready:validateOfficialPayroll2027(records,review),error:null};}catch(error){return {ready:false,error:error.message};}
}
export function officialPayrollReady2027(records=PARAMETERS_2027,review=PAYROLL_RULE_REVIEW_2027){
  return officialPayrollValidation2027(records,review).ready;
}
export function payrollTaxRates2027(records=PARAMETERS_2027,review=PAYROLL_RULE_REVIEW_2027){
  return officialPayrollReady2027(records,review)?review.tax_rates_ppm:DATA_2026.payroll.incomeTaxBrackets.map(b=>b.ratePpm);
}

const wageKeys = ['asgari_ucret_brut','asgari_ucret_net'];
export const ANNOUNCED_LABEL = 'Açıklandı, Resmî Gazete bekleniyor';
export const ANNOUNCED_NOTE = "Resmî Gazete’de yayımlanınca kesinleşecek.";
function wageSourceHost(p) {
  const url = new URL(p.source_url);
  if (url.protocol !== 'https:' || url.username || url.password || url.port) throw new Error('Geçersiz asgari ücret kaynağı');
  const csgb=['csgb.gov.tr','www.csgb.gov.tr'], rg=['resmigazete.gov.tr','www.resmigazete.gov.tr'];
  const allowed = p.status === 'duyuruldu' ? csgb : p.key==='asgari_ucret_net' ? [...rg,...csgb] : rg;
  if (!allowed.includes(url.hostname)) throw new Error('Asgari ücret durumuna uygun kaynak gerekli');
}
export function publishedValue(key, records=PARAMETERS_2027) {
  const p=records.find(r=>r.key===key);
  if(!['aciklandi','duyuruldu'].includes(p?.status)) return null;
  if(p.status==='duyuruldu'&&!wageKeys.includes(key)) throw new Error('Duyuru durumu yalnızca asgari ücret için geçerli');
  if(!Number.isSafeInteger(p.value)||p.value<0||!p.source_name||!p.source_date||!p.source_url||!p.last_checked||(key!=='yeniden_degerleme'&&!p.effective_from)||!/^https:\/\//.test(p.source_url)) throw new Error('Eksik resmî parametre: '+key);
  if(wageKeys.includes(key)){
    wageSourceHost(p);
    if(p.value<=0||!validDate(p.effective_from)||!p.effective_from.startsWith('2027-')||!validDate(p.source_date)||!validDate(p.last_checked)||p.last_checked<p.source_date) throw new Error('Geçersiz asgari ücret kaydı');
  }
  return p.value;
}
export function officialValue(key, records=PARAMETERS_2027) {
  const value=publishedValue(key,records);
  return records.find(p=>p.key===key)?.status==='aciklandi'?value:null;
}
export function minimumWageRecord2027(records=PARAMETERS_2027) {
  const gross=publishedValue(wageKeys[0],records),net=publishedValue(wageKeys[1],records);
  const p=records.find(r=>r.key===wageKeys[0]), n=records.find(r=>r.key===wageKeys[1]);
  if((gross===null)!==(net===null)) throw new Error('Brüt ve net asgari ücret birlikte kaydedilmeli');
  if(gross!==null&&(net>gross||p.status!==n.status||p.effective_from!==n.effective_from)) throw new Error('Asgari ücret kayıtları uyumsuz');
  return Object.freeze({status:gross===null?'pending':p.status==='duyuruldu'?'announced':'official',grossKurus:gross,netKurus:net,sourceDate:p.source_date,sourceUrl:p.source_url, grossSourceUrl:p.source_url,grossSourceDate:p.source_date,grossSourceName:p.source_name,netSourceUrl:n.source_url,netSourceDate:n.source_date,netSourceName:n.source_name,effectiveFrom:p.effective_from,lastChecked:[p.last_checked,n.last_checked].sort().at(-1)});
}
export function parameterStatus2027(records=PARAMETERS_2027,review=PAYROLL_RULE_REVIEW_2027) {
  const payrollRecords=records.filter(p=>p.key!=='yeniden_degerleme');
  const total=payrollRecords.length, announced=payrollRecords.filter(p=>officialValue(p.key,records)!==null).length;
  const provisional=payrollRecords.filter(p=>p.status==='duyuruldu'&&publishedValue(p.key,records)!==null).length;
  const minimum=minimumWageRecord2027(records);
  const wage=minimum.status==='official';
  const tax=[1,2,3,4].every(i=>officialValue('gv_esik_'+i,records)!==null);
  const ceiling=officialValue('sgk_tavan',records)!==null;
  const validation=officialPayrollValidation2027(records,review);
  const full=validation.ready;
  const partial=!full&&announced+provisional>0;
  const text=(full?'Tam resmî · Standart 4/a bordro parametreleri ve istisna kuralları doğrulandı.':partial?(announced>0?'Kısmen resmî':'Duyuru aşaması')+' · Asgari ücret '+(wage?'resmî':minimum.status==='announced'?'açıklandı, Resmî Gazete bekleniyor':'tahmini')+'; vergi dilimleri '+(tax?'resmî':'tahmini')+'; SGK tavanı '+(ceiling?'resmî':'tahmini')+'.':'Tahmin aracı · Sonuçlar resmî değildir; parametreler açıklanınca güncellenecek.')+' ('+announced+'/'+total+' bordro parametresi açıklandı'+(provisional?'; '+provisional+' duyuruldu, Resmî Gazete bekleniyor':'')+')';
  return {announced,total,text,wage,tax,ceiling,partial,provisional,full,validationError:validation.error};
}
export const DATA_2027 = Object.freeze({
  year:2027, checkedAt:PARAMETERS_2027.reduce((date,p)=>p.last_checked>date?p.last_checked:date,PAYROLL_RULE_REVIEW_2027.last_checked||checkedAt),
  revaluation:Object.freeze({basisYear:2026,valueBps:ydo.value,status:'official',publishedAt:ydo.source_date,sourceUrl:ydo.source_url,sourceTitle:'599 sıra numaralı Vergi Usul Kanunu Genel Tebliği'}),
  minimumWage:minimumWageRecord2027(),
  pending:Object.freeze(PARAMETERS_2027.filter(p=>p.status==='bekleniyor').map(p=>Object.freeze({label:p.label,status:'pending',value:null})))
});

export const ASSUMED_SGK_CEILING_MULTIPLIER = DATA_2026.publishedData.sgkCeiling.multiplier;
export const estimateSgkCeiling = minimum => Math.round(minimum * ASSUMED_SGK_CEILING_MULTIPLIER * 100) / 100;

const base = DATA_2026.payroll;
function scenario(wageBps, taxBps) {
  const scale = (kurus, bps) => Math.round(kurus * (10000 + bps) / 10000) / 100;
  const minimum = (publishedValue('asgari_ucret_brut') ?? scale(base.minimumGrossKurus, wageBps)*100)/100;
  return Object.freeze({
    status: 'estimated', wageBps, taxBps, minimum,
    ceiling: (officialValue('sgk_tavan') ?? estimateSgkCeiling(minimum)*100)/100,
    brackets: Object.freeze(base.incomeTaxBrackets.filter(b => Number.isFinite(b.upToKurus)).map((b,i) => (officialValue('gv_esik_'+(i+1)) ?? scale(b.upToKurus, taxBps)*100)/100))
  });
}
export const ESTIMATE_PRESETS_2027 = Object.freeze({
  cautious: scenario(2000, 2000),
  middle: scenario(3000, DATA_2027.revaluation.valueBps),
  high: scenario(4000, 4000)
});

// Enable only after the official gross/net and source record have been verified.
export const ASGARI_UCRET_2027_RESMI = DATA_2027.minimumWage.status === 'official';

export const OFFICIAL_PAYROLL_2027 = officialPayrollReady2027();
export const PAYROLL_TITLE_2027 = OFFICIAL_PAYROLL_2027 ? 'Brütten Nete 2027 Maaş Hesaplama: Resmî Parametrelerle | Maaşım.net' : 'Brütten Nete 2027 Maaş Hesaplama (Tahmini) | Maaşım.net';
export const PAYROLL_DESCRIPTION_2027 = OFFICIAL_PAYROLL_2027 ? "2027 asgari ücret, vergi dilimleri ve SGK tavanıyla brüt maaşının netini 12 ay boyunca hesapla. Parametreler Resmî Gazete'ye göre güncellendi." : DATA_2027.minimumWage.status==='pending'?'2027 parametreleri açıklanmadan brüt maaşının tahmini netini %20, %30 ve %40 asgari ücret artışı senaryolarıyla hesapla. Resmî rakamlarla güncellenir.':'2027 açıklanan asgari ücretle brütten nete maaşını hesapla; eksik vergi ve SGK parametreleri tahmini kalır.';
export function scenarioLabels2027(records=PARAMETERS_2027,review=PAYROLL_RULE_REVIEW_2027){
  const status=parameterStatus2027(records,review);
  if(status.full)return ['Resmî 2027 parametreleri'];
  const wage=minimumWageRecord2027(records);
  const names=['Temkinli','Orta','Yüksek'];
  return names.map((name,i)=>wage.status==='pending'?name+' (asgari ücret +%'+[20,30,40][i]+')':name+' (asgari ücret '+(wage.status==='official'?'resmî':'duyurulan')+'; '+(status.tax?'vergi eşikleri resmî':'vergi eşiği +%'+['20','27,83','40'][i])+')');
}
