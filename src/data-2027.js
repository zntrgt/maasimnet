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
const wageKeys = ['asgari_ucret_brut','asgari_ucret_net'];
export const ANNOUNCED_LABEL = 'Açıklandı, Resmî Gazete bekleniyor';
export const ANNOUNCED_NOTE = "Resmî Gazete’de yayımlanınca kesinleşecek.";
function wageSourceHost(p) {
  const url = new URL(p.source_url);
  if (url.protocol !== 'https:' || url.username || url.password || url.port) throw new Error('Geçersiz asgari ücret kaynağı');
  const allowed = p.status === 'duyuruldu' ? ['csgb.gov.tr','www.csgb.gov.tr'] : ['resmigazete.gov.tr','www.resmigazete.gov.tr'];
  if (!allowed.includes(url.hostname)) throw new Error('Asgari ücret durumuna uygun kaynak gerekli');
}
export function publishedValue(key, records=PARAMETERS_2027) {
  const p=records.find(r=>r.key===key);
  if(!['aciklandi','duyuruldu'].includes(p?.status)) return null;
  if(p.status==='duyuruldu'&&!wageKeys.includes(key)) throw new Error('Duyuru durumu yalnızca asgari ücret için geçerli');
  if(!Number.isSafeInteger(p.value)||p.value<0||!p.source_name||!p.source_date||!p.source_url||!p.last_checked||(key!=='yeniden_degerleme'&&!p.effective_from)||!/^https:\/\//.test(p.source_url)) throw new Error('Eksik resmî parametre: '+key);
  if(wageKeys.includes(key)){
    wageSourceHost(p);
    if(p.value<=0||!/^2027-\d{2}-\d{2}$/.test(p.effective_from)||!/^\d{4}-\d{2}-\d{2}$/.test(p.source_date)||!/^\d{4}-\d{2}-\d{2}$/.test(p.last_checked)) throw new Error('Geçersiz asgari ücret kaydı');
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
  if(gross!==null&&(net>gross||p.status!==n.status||p.effective_from!==n.effective_from||p.source_url!==n.source_url||p.source_date!==n.source_date)) throw new Error('Asgari ücret kayıtları uyumsuz');
  return Object.freeze({status:gross===null?'pending':p.status==='duyuruldu'?'announced':'official',grossKurus:gross,netKurus:net,sourceDate:p.source_date,sourceUrl:p.source_url,effectiveFrom:p.effective_from,lastChecked:p.last_checked});
}
export function parameterStatus2027(records=PARAMETERS_2027) {
  const payrollRecords=records.filter(p=>p.key!=='yeniden_degerleme');
  const total=payrollRecords.length, announced=payrollRecords.filter(p=>officialValue(p.key,records)!==null).length;
  const provisional=payrollRecords.filter(p=>p.status==='duyuruldu'&&publishedValue(p.key,records)!==null).length;
  const minimum=minimumWageRecord2027(records);
  const wage=minimum.status==='official';
  const tax=[1,2,3,4].every(i=>officialValue('gv_esik_'+i,records)!==null);
  const ceiling=officialValue('sgk_tavan',records)!==null;
  const partial=announced+provisional>0;
  const text=(partial?(announced>0?'Kısmen resmî':'Duyuru aşaması')+' · Asgari ücret '+(wage?'resmî':minimum.status==='announced'?'açıklandı, Resmî Gazete bekleniyor':'tahmini')+'; vergi dilimleri '+(tax?'resmî':'tahmini')+'; SGK tavanı '+(ceiling?'resmî':'tahmini')+'.':'Tahmin aracı · Sonuçlar resmî değildir; parametreler açıklanınca güncellenecek.')+' ('+announced+'/'+total+' bordro parametresi açıklandı'+(provisional?'; '+provisional+' duyuruldu, Resmî Gazete bekleniyor':'')+')';
  return {announced,total,text,wage,tax,ceiling,partial,provisional};
}
export const DATA_2027 = Object.freeze({
  year:2027, checkedAt:PARAMETERS_2027.reduce((date,p)=>p.last_checked>date?p.last_checked:date,checkedAt),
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
