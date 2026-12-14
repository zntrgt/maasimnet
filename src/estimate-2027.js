import { reveal } from './calculator-actions.js';
import { incomingCalculation, calculationShareUrl, bindCalculationCopy, focusCalculationResult } from './calculation-link.js';
import {
  calculatePayrollYear,
  solveMonthlyGrossForFixedNet,
  summarizePayroll,
  tlToKurus,
  kurusToTl
} from './payroll-engine.js';

import { ESTIMATE_PRESETS_2027, estimateSgkCeiling, officialValue, publishedValue, PARAMETERS_2027, PAYROLL_RULE_REVIEW_2027, payrollTaxRates2027, OFFICIAL_PAYROLL_2027 } from './data-2027.js';
import { PAYROLL_PARAMETERS_2026 } from './parameters-2026.js';

const MONTHS = ['Ocak','Şubat','Mart','Nisan','Mayıs','Haziran','Temmuz','Ağustos','Eylül','Ekim','Kasım','Aralık'];
const resultLabel = text => OFFICIAL_PAYROLL_2027 ? text.replace(/^Tahmini /,'').replace(/^aylık /,'Aylık ').replace(/^yıllık /,'Yıllık ').replace('aylık tahmini ','aylık ').replace(' · 2027 tahmin',' · 2027 hesaplanan') : text;
let currentMode = 'gross';
let entryMode = 'raise';
let selectedRaise = '30';
export const DEFAULT_ESTIMATE_SALARY_TL = 50000;
const salaryByMode = { raise: { gross: String(DEFAULT_ESTIMATE_SALARY_TL), net: '' }, direct: { gross: '', net: '' } };
export const STANDARD_RAISES = Object.freeze([2700,3000,3500]);
const MAX_SALARY_TL = 10_000_000;
const MAX_PARAM_TL = 100_000_000;

const money = (value) => new Intl.NumberFormat('tr-TR', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2
}).format(value) + ' ₺';

// Accept Turkish grouping/comma decimals and ungrouped dot decimals; reject malformed and negative inputs.
export function parseEstimateNumber(value) {
  const raw = String(value ?? '').trim().replace(/\s/g,'');
  if(!raw) return NaN;
  if(/^\d{1,3}(\.\d{3})+(,\d{1,2})?$/.test(raw)) return Number(raw.replace(/\./g,'').replace(',','.'));
  if(/^\d+([.,]\d{1,2})?$/.test(raw)) return Number(raw.replace(',','.'));
  return NaN;
}
const numberValue = id => parseEstimateNumber(document.getElementById(id)?.value);
export function estimateParameters(minimum,ceiling,thresholdsTl, records=PARAMETERS_2027, review=PAYROLL_RULE_REVIEW_2027) {
  const RATE_PPM=payrollTaxRates2027(records,review);
  const value=(k,f)=>publishedValue(k,records)??f;
  minimum=value('asgari_ucret_brut',minimum*100)/100;
  ceiling=value('sgk_tavan',ceiling*100)/100;
  thresholdsTl=thresholdsTl.map((v,i)=>value('gv_esik_'+(i+1),v*100)/100);
  if(![minimum,ceiling,...thresholdsTl].every(v=>Number.isFinite(v)&&v>0&&v<=MAX_PARAM_TL)||thresholdsTl.length!==4) throw new Error('Tahmini bordro parametreleri pozitif ve geçerli olmalıdır.');
  const thresholds=thresholdsTl.map(tlToKurus);
  if(thresholds.some((v,i)=>i>0&&v<=thresholds[i-1])) throw new Error('Vergi dilimi eşikleri küçükten büyüğe sıralanmalıdır.');
  if(ceiling<minimum) throw new Error('Tahmini SGK tavanı, tahmini brüt asgari ücretten düşük olamaz.');
  return {
    ...PAYROLL_PARAMETERS_2026,
    year:2027,
    minimumGrossKurus:tlToKurus(minimum),
    referenceMinimumNetKurus:value('asgari_ucret_net',0),
    stampTaxRatePpm:value('damga_vergisi',PAYROLL_PARAMETERS_2026.stampTaxRatePpm),
    employeeRatesPpm:{...PAYROLL_PARAMETERS_2026.employeeRatesPpm,sgk:value('sgk_isci',PAYROLL_PARAMETERS_2026.employeeRatesPpm.sgk),unemployment:value('issizlik_isci',PAYROLL_PARAMETERS_2026.employeeRatesPpm.unemployment)},
    employerRatesPpm:{...PAYROLL_PARAMETERS_2026.employerRatesPpm,manufacturing:value('sgk_isveren_imalat',PAYROLL_PARAMETERS_2026.employerRatesPpm.manufacturing),other:value('sgk_isveren_diger',PAYROLL_PARAMETERS_2026.employerRatesPpm.other),none:value('sgk_isveren_indirimsiz',PAYROLL_PARAMETERS_2026.employerRatesPpm.none),unemployment:value('issizlik_isveren',PAYROLL_PARAMETERS_2026.employerRatesPpm.unemployment)},
    sgkCeilingKurus:tlToKurus(ceiling),
    incomeTaxBrackets:thresholds.map((upToKurus,index)=>({upToKurus,ratePpm:RATE_PPM[index]})).concat({upToKurus:Infinity,ratePpm:RATE_PPM[4]})
  };
}
export function resolveEstimateCeiling(minimum, manual, manualCeiling) {
  return officialValue('sgk_tavan')!==null ? officialValue('sgk_tavan')/100 : manual ? manualCeiling : estimateSgkCeiling(minimum);
}
function syncEstimateCeiling(){
 const manual = document.getElementById('estimate-sgk-manual').checked;
 const field = document.getElementById('estimate-sgk-ceiling');
 field.readOnly = !manual || officialValue('sgk_tavan')!==null;
 if (!manual || officialValue('sgk_tavan')!==null) {
  const ceiling = resolveEstimateCeiling(numberValue('estimate-minimum-gross'), false);
  field.value = Number.isFinite(ceiling) ? String(ceiling).replace('.', ',') : '';
 }
}
function buildParameters(){
 const minimum = numberValue('estimate-minimum-gross');
 const ceiling = resolveEstimateCeiling(minimum, document.getElementById('estimate-sgk-manual').checked, numberValue('estimate-sgk-ceiling'));
 return estimateParameters(minimum,ceiling,[1,2,3,4].map(i=>numberValue('estimate-bracket-'+i)));
}
function salaryKurus(tl){
 if(!Number.isFinite(tl)||tl<=0||tl>MAX_SALARY_TL) throw new Error('0 TL üzerinde ve en fazla 10.000.000 TL tutarında geçerli maaş gir.');
 return tlToKurus(tl);
}
export function raiseSalaryKurus(baseKurus,rateBps){
 if(!Number.isSafeInteger(baseKurus)||baseKurus<=0||!Number.isInteger(rateBps)||rateBps<0||rateBps>30000) throw new Error('Zam oranı %0 ile %300 arasında olmalıdır.');
 return Math.round(baseKurus*(10000+rateBps)/10000);
}
export function rowsFor(parameters, salaryTl, mode=currentMode) {
 const amount=salaryKurus(salaryTl);
 if(!['gross','net'].includes(mode)) throw new Error('Hesaplama yönü geçersiz.');
 // Full-month standard 4/a only. A fixed target net is solved separately in each month.
 const baseGrossKurusByMonth=mode==='net'
  ?solveMonthlyGrossForFixedNet({targetNetKurus:amount,employerScheme:'other',parameters})
  :Array(12).fill(amount);
 return calculatePayrollYear({baseGrossKurusByMonth,employerScheme:'other',parameters});
}
export function compareRaises({salaryTl,mode,parameters,rates=STANDARD_RAISES}){
 const base=salaryKurus(salaryTl);
 const baselineRows=rowsFor(PAYROLL_PARAMETERS_2026,salaryTl,mode);
 const baseline=summarizePayroll(baselineRows);
 const scenarios=rates.map(rateBps=>{
  const targetKurus=raiseSalaryKurus(base,rateBps);
  const rows=rowsFor(parameters,kurusToTl(targetKurus),mode);
  const summary=summarizePayroll(rows);
  return {rateBps,targetKurus,rows,summary,belowMinimum:rows.some(row=>row.grossKurus<parameters.minimumGrossKurus),netDeltaKurus:summary.annualNetKurus-baseline.annualNetKurus};
 });
 return {baselineRows,baseline,baselineBelowMinimum:baselineRows.some(row=>row.grossKurus<PAYROLL_PARAMETERS_2026.minimumGrossKurus),scenarios};
}
const formatRates = (rates) => rates.map((rate) => '%' + (rate / 10000)).join(' → ') || '—';

export function renderEstimateComparisonRows(data, selection) {
  const baseline=data.baseline;
      const cell=n=>money(kurusToTl(n));
      const deltaPercent=delta=>((delta/baseline.annualNetKurus)*100).toLocaleString('tr-TR',{maximumFractionDigits:2,minimumFractionDigits:2})+'%';
      const renderRow=(name,rs,ss,delta,active,below)=>'<tr'+(active?' data-selected="true"':'')+'><th scope="row">'+name+(below?' <small class="estimate-below-min">Asgari varsayımın altında</small>':'')+'</th><td>'+cell(ss.averageGrossKurus)+'</td><td>'+cell(rs[0].netKurus)+'</td><td>'+cell(rs[11].netKurus)+'</td><td>'+cell(ss.averageNetKurus)+'</td><td>'+cell(ss.annualNetKurus)+'</td><td>'+ (delta===null?'—':(delta>=0?'+':'−')+cell(Math.abs(delta)))+'</td><td>'+(delta===null?'—':deltaPercent(delta))+'</td></tr>';
  return renderRow('2026 · hesaplanan',data.baselineRows,baseline,null,false,data.baselineBelowMinimum)+data.scenarios.map(s=>renderRow('%'+(s.rateBps/100).toLocaleString('tr-TR')+' zam'+resultLabel(' · 2027 tahmin'),s.rows,s.summary,s.netDeltaKurus,s===selection,s.belowMinimum)).join('');
}

export function renderEstimateMonthlyRows(rows) {
  return rows.map((row) => `
      <tr>
        <th scope="row">${MONTHS[row.month]}</th>
        <td>${money(kurusToTl(row.grossKurus))}</td>
        <td>${money(kurusToTl(row.incomeTaxBaseKurus))}</td>
        <td>${formatRates(row.incomeTaxRatesPpm)}</td>
        <td>${money(kurusToTl(row.payableIncomeTaxKurus))}</td>
        <td>${money(kurusToTl(row.netKurus))}</td>
      </tr>`).join('');
}

let initialExample=true;
function render() {
  const salaryField=document.getElementById('estimate-salary');
  document.getElementById('estimate-salary-feedback')?.remove();
  salaryField.removeAttribute('aria-invalid');
  const errorBox = document.getElementById('estimate-error');
  errorBox.hidden = true;
  const share=document.getElementById('estimate-share-link');
  if(share)share.disabled=true;
  if(!document.getElementById('estimate-salary').value.trim()){
    for(const id of ['estimate-primary-value','estimate-metric-one','estimate-employer-cost','estimate-effective-rate'])document.getElementById(id).textContent='—';
    for(const id of ['estimate-compare-body','estimate-table-body','estimate-compare-summary'])document.getElementById(id).innerHTML='';
    document.getElementById('estimate-assumption-summary').textContent='Maaşını gir, 12 aylık tablo burada görünsün.';
    document.getElementById('estimate-minimum-warning').hidden=true;
    return;
  }

  try {
    const salary = numberValue('estimate-salary');
    const parameters = buildParameters();
    let target=salary;
    let rows;
    const compact=document.getElementById('estimate-compare-summary');
    const minimumNote=document.getElementById('estimate-minimum-warning');
    compact.hidden=entryMode!=='raise';
    minimumNote.hidden=true;
    const comparison=document.getElementById('estimate-compare');
    comparison.hidden=entryMode!=='raise';
    if(entryMode==='raise'){
      const customRaw=document.getElementById('estimate-custom-rate').value.trim();
      const custom=customRaw===''?null:parseEstimateNumber(customRaw);
      if(custom!==null&&(!Number.isFinite(custom)||custom<0||custom>300))throw new Error('Özel zam oranı %0–%300 arasında olmalıdır.');
      const customBps=custom===null?null:Math.round(custom*100);
      const rates=customBps===null?STANDARD_RAISES:[...new Set([...STANDARD_RAISES,customBps])];
      const data=compareRaises({salaryTl:salary,mode:currentMode,parameters,rates});
      const chosen=selectedRaise==='custom'?customBps:Number(selectedRaise)*100;
      const selection=data.scenarios.find(s=>s.rateBps===chosen)||data.scenarios.find(s=>s.rateBps===3000);
      rows=selection.rows;
      target=kurusToTl(selection.targetKurus);
      const cell=n=>money(kurusToTl(n));
      const deltaPercent=delta=>((delta/data.baseline.annualNetKurus)*100).toLocaleString('tr-TR',{maximumFractionDigits:2,minimumFractionDigits:2})+'%';
      document.getElementById('estimate-compare-body').innerHTML=renderEstimateComparisonRows(data,selection);
      compact.innerHTML=data.scenarios.map(s=>'<article'+(s===selection?' data-selected="true"':'')+'><span>%'+(s.rateBps/100).toLocaleString('tr-TR')+' zam</span><strong>'+cell(s.summary.averageNetKurus)+'</strong><small>Ort. net · '+deltaPercent(s.netDeltaKurus)+' net artış</small>'+(s.belowMinimum?'<small class="estimate-below-min">Asgari varsayımın altında</small>':'')+'</article>').join('');
      document.getElementById('estimate-compare-note').textContent=currentMode==='net'?'Net ücret sabit hedef olarak kabul edilir; zam doğrudan net hedefe uygulanır. Gereken brüt her ay yeniden hesaplanır.':'Brüt zammın nete etkisi 2026 bordrosuyla karşılaştırılır; 2027 vergi varsayımları tüm zam seçeneklerinde aynıdır.';
    }else {rows=rowsFor(parameters,salary);compact.innerHTML='';}
    minimumNote.hidden=!rows.some(row=>row.grossKurus<parameters.minimumGrossKurus);
    const summary = summarizePayroll(rows);
    const averageNet = kurusToTl(summary.averageNetKurus);
    const averageGross = kurusToTl(summary.averageGrossKurus);

    document.getElementById('estimate-primary-label').textContent = currentMode === 'net'
      ? resultLabel('Tahmini aylık ortalama brüt')
      : resultLabel('Tahmini aylık ortalama net');
    document.getElementById('estimate-primary-value').textContent = money(currentMode === 'net' ? averageGross : averageNet);
    document.getElementById('estimate-metric-one-label').textContent = currentMode === 'net'
      ? resultLabel('Tahmini yıllık toplam brüt')
      : resultLabel('Tahmini yıllık toplam net');
    document.getElementById('estimate-metric-one').textContent = money(kurusToTl(
      currentMode === 'net' ? summary.annualGrossKurus : summary.annualNetKurus
    ));
    document.getElementById('estimate-employer-cost').textContent = money(kurusToTl(summary.averageEmployerCostKurus));
    document.getElementById('estimate-effective-rate').textContent = averageGross > 0
      ? '%' + (((averageGross - averageNet) / averageGross) * 100).toFixed(2).replace('.', ',')
      : '%0,00';
    document.getElementById('estimate-table-title').textContent = currentMode === 'net'
      ? resultLabel('2027 netten brüte aylık tahmini maaş akışı')
      : resultLabel('2027 brütten nete aylık tahmini maaş akışı');

    document.getElementById('estimate-table-body').innerHTML = renderEstimateMonthlyRows(rows);

    document.getElementById('estimate-assumption-summary').textContent =
      `${currentMode === 'net' ? money(target) + ' hedef net' : money(target) + ' brüt'}; ${money(parameters.minimumGrossKurus/100)} ${officialValue('asgari_ucret_brut')!==null?'resmî':publishedValue('asgari_ucret_brut')!==null?'duyurulan (Resmî Gazete bekleniyor)':'tahmini'} asgari brüt ve ${money(parameters.sgkCeilingKurus/100)} ${officialValue('sgk_tavan')!==null?'resmî':'tahmini'} SGK tavanıyla hesaplandı.`;
    if(share)share.disabled=false;
    if(!initialExample) document.dispatchEvent(new Event('maasim-ad-eligible'));
  } catch (error) {
    for(const id of ['estimate-primary-value','estimate-metric-one','estimate-employer-cost','estimate-effective-rate'])document.getElementById(id).textContent='—';
    for(const id of ['estimate-compare-body','estimate-table-body'])document.getElementById(id).innerHTML='';
    document.getElementById('estimate-assumption-summary').textContent='Geçerli maaş ve varsayımlar gir.';
    document.getElementById('estimate-compare-note').textContent='';
    document.getElementById('estimate-compare-summary').innerHTML='';
    document.getElementById('estimate-minimum-warning').hidden=true;
    errorBox.textContent = error.message || 'Tahmin hesaplanamadı.';
    errorBox.hidden = false;
  }
}

function updateEntry(){
  const isNet=currentMode==='net',raise=entryMode==='raise';
  document.getElementById('estimate-mode-gross').setAttribute('aria-pressed',String(!isNet));
  document.getElementById('estimate-mode-net').setAttribute('aria-pressed',String(isNet));
  for(const button of document.querySelectorAll('[data-estimate-entry]'))button.setAttribute('aria-pressed',String(button.dataset.estimateEntry===entryMode));
  document.getElementById('estimate-salary-label').textContent=(raise?'2026 ':'2027 beklenen ')+(isNet?'aylık net maaş':'aylık brüt maaş');
  document.getElementById('estimate-salary-note').textContent=isNet?'Sabit net hedef':'Sabit brüt';
  document.getElementById('estimate-raise-controls').hidden=!raise;
  document.getElementById('estimate-compare').hidden=!raise;
  document.getElementById('estimate-salary').value=salaryByMode[entryMode][currentMode];
  render();
}
function setMode(mode){
 if(!['gross','net'].includes(mode)||mode===currentMode)return;
 salaryByMode[entryMode][currentMode]=document.getElementById('estimate-salary').value;
 currentMode=mode;updateEntry();
}
function setEntry(mode){
 if(!['raise','direct'].includes(mode)||mode===entryMode)return;
 salaryByMode[entryMode][currentMode]=document.getElementById('estimate-salary').value;
 entryMode=mode;updateEntry();
}

function applyPreset(name) {
  const preset = ESTIMATE_PRESETS_2027[name];
  if (!preset) return;
  document.getElementById('estimate-minimum-gross').value = String(preset.minimum).replace('.', ',');
  document.getElementById('estimate-sgk-manual').checked = false;
  syncEstimateCeiling();
  preset.brackets.forEach((value, index) => {
    document.getElementById(`estimate-bracket-${index + 1}`).value = String(value).replace('.', ',');
  });
  document.querySelectorAll('[data-estimate-preset]').forEach((button) => {
    button.setAttribute('aria-pressed', String(button.dataset.estimatePreset === name));
  });
  render();
}

if(typeof document!=='undefined'){
for(const [id,key] of [['estimate-minimum-gross','asgari_ucret_brut'],['estimate-sgk-ceiling','sgk_tavan'],...[1,2,3,4].map(i=>['estimate-bracket-'+i,'gv_esik_'+i])]){const v=publishedValue(key);if(v!==null){const field=document.getElementById(id);field.value=String(v/100);field.readOnly=true;const label=document.querySelector('label[for="'+id+'"] small');if(label)label.textContent=officialValue(key)!==null?'Resmî':'Açıklandı, Resmî Gazete bekleniyor';}}
if(officialValue('sgk_tavan')!==null)document.getElementById('estimate-sgk-manual').disabled=true;
document.querySelectorAll('[data-estimate-input]').forEach(input=>input.addEventListener('input',()=>{
 if(input.id==='estimate-minimum-gross') syncEstimateCeiling();
 if(input.id!=='estimate-salary')document.querySelectorAll('[data-estimate-preset]').forEach(b=>b.setAttribute('aria-pressed','false'));
 render();
}));
document.getElementById('estimate-sgk-manual').addEventListener('change', () => {
 syncEstimateCeiling();
 document.querySelectorAll('[data-estimate-preset]').forEach(b=>b.setAttribute('aria-pressed','false'));
 render();
});
document.querySelectorAll('[data-estimate-entry]').forEach(button=>button.addEventListener('click',()=>setEntry(button.dataset.estimateEntry)));
function selectRaise(rate){
 if(rate==='custom'&&!document.getElementById('estimate-custom-rate').value.trim()){
  document.getElementById('estimate-custom-rate').focus();return;
 }
 selectedRaise=rate;
 document.querySelectorAll('[data-estimate-raise]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.estimateRaise===rate)));
 render();
}
document.querySelectorAll('[data-estimate-raise]').forEach(b=>b.addEventListener('click',()=>selectRaise(b.dataset.estimateRaise)));
document.getElementById('estimate-custom-rate')?.addEventListener('input',e=>selectRaise(e.target.value.trim()===''?'30':'custom'));
document.querySelectorAll('[data-estimate-preset]').forEach(button=>button.addEventListener('click',()=>{
 applyPreset(button.dataset.estimatePreset);
 showEstimate();
}));
document.querySelectorAll('[data-estimate-preset-link]').forEach(button=>button.addEventListener('click',()=>{
 applyPreset(button.dataset.estimatePresetLink);
 showEstimate();
}));
function showEstimate(){
 const error=document.getElementById('estimate-error');
 const salary=document.getElementById('estimate-salary');
 if(!salary.value.trim()){
   const message=document.createElement('p');
   message.id='estimate-salary-feedback';
   message.className='estimate-error';
   message.setAttribute('role','alert');
   message.textContent='Senaryoyu hesaplamak için maaşını gir.';
   salary.after(message);
   salary.setAttribute('aria-invalid','true');
   reveal(salary,'center');
 }else reveal(error.hidden?document.querySelector('.estimate-result-hero'):error);
}
document.getElementById('estimate-mode-gross')?.addEventListener('click', () => setMode('gross'));
document.getElementById('estimate-mode-net')?.addEventListener('click', () => setMode('net'));
document.getElementById('estimate-reset')?.addEventListener('click', () => { applyPreset('middle'); showEstimate(); });
const incoming=incomingCalculation(2027);
initialExample=!incoming.requested;
const share=document.getElementById('estimate-share-link');
bindCalculationCopy(share,document.getElementById('estimate-share-status'),()=>{
  if(share.disabled)return null;
  const params=buildParameters(), customRaw=document.getElementById('estimate-custom-rate').value.trim();
  return calculationShareUrl({mode:currentMode,salary:numberValue('estimate-salary'),
    raise:entryMode==='raise'?(selectedRaise==='custom'?parseEstimateNumber(customRaw):Number(selectedRaise)):null,
    custom:entryMode==='raise'&&customRaw?parseEstimateNumber(customRaw):null,
    minimum:params.minimumGrossKurus/100,ceiling:params.sgkCeilingKurus/100,
    brackets:params.incomeTaxBrackets.slice(0,4).map(b=>b.upToKurus/100),
    manual:document.getElementById('estimate-sgk-manual').checked},2027,location.origin);
});
if(incoming.requested){
  const state=incoming.state;
  if(!state){salaryByMode.raise.gross='';updateEntry();}
  else{
    currentMode=state.mode;entryMode=state.raise===null?'direct':'raise';
    salaryByMode[entryMode][currentMode]=String(state.salary).replace('.',',');
    if(state.minimum!==undefined){
      for(const [id,value,key] of [['estimate-minimum-gross',state.minimum,'asgari_ucret_brut'],['estimate-sgk-ceiling',state.ceiling,'sgk_tavan'],...state.brackets.map((v,i)=>['estimate-bracket-'+(i+1),v,'gv_esik_'+(i+1)])]){
        if(publishedValue(key)===null)document.getElementById(id).value=String(value).replace('.',',');
      }
      document.getElementById('estimate-sgk-manual').checked=state.manual&&officialValue('sgk_tavan')===null;
      syncEstimateCeiling();
      document.querySelectorAll('[data-estimate-preset]').forEach(b=>b.setAttribute('aria-pressed','false'));
    }
    if(state.raise!==null){
      selectedRaise=[27,30,35].includes(state.raise)?String(state.raise):'custom';
      const custom=state.custom??(selectedRaise==='custom'?state.raise:null);
      document.getElementById('estimate-custom-rate').value=custom===null?'':String(custom).replace('.',',');
      if(selectedRaise==='custom')document.getElementById('estimate-custom-rate').value=String(state.raise).replace('.',',');
      document.querySelectorAll('[data-estimate-raise]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.estimateRaise===selectedRaise)));
    }
    updateEntry();
    if(!share?.disabled)focusCalculationResult(document.querySelector('.estimate-result-hero'));
  }
}else updateEntry();
initialExample=false;
}
