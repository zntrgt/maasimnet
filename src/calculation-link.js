// URL values are ungrouped decimal TL. No coercion, partial parses, or executable data.
const MAX_SALARY=10_000_000, MAX_PARAMETER=100_000_000;
const keys=['brut','net','zam','emekli','engel','tesvik','aylar','ek','asgari','tavan','dilim','manuel','ozel'];
const parseNumber=(s,min,max)=>typeof s==='string'&&/^\d{1,9}(?:[.,]\d{1,2})?$/.test(s)&&Number.isFinite(Number(s.replace(',','.')))&&Number(s.replace(',','.'))>=min&&Number(s.replace(',','.'))<=max?Number(s.replace(',','.')):null;
const vector=(s,size,min,max)=>{const v=String(s).split(',').map(x=>parseNumber(x,min,max));return v.length===size&&v.every(x=>x!==null)?v:null;};
const query=(search,hash='')=>new URLSearchParams(hash.startsWith('#hesap=')?hash.slice(7):search);
export function readCalculationLink(search='',hash='',year=2026){
 const p=query(search,hash);
 const requested=hash.startsWith('#hesap=')||keys.some(k=>p.has(k));
 if(!requested)return {requested:false,state:null};
 const invalid={requested:true,state:null};
 if(keys.some(k=>p.getAll(k).length>1)||p.has('brut')===p.has('net'))return invalid;
 const mode=p.has('brut')?'gross':'net',salary=parseNumber(p.get(mode==='gross'?'brut':'net'),0.01,MAX_SALARY);
 if(salary===null)return invalid;
 const state={mode,salary};
 if(year===2026){
  if(['zam','asgari','tavan','dilim','manuel','ozel'].some(k=>p.has(k)))return invalid;
  const retired=p.get('emekli')??'0',disability=p.get('engel')??'0',scheme=p.get('tesvik')??'other';
  if(!['0','1'].includes(retired)||!['0','1','2','3'].includes(disability)||!['other','manufacturing','none'].includes(scheme))return invalid;
  Object.assign(state,{retired:retired==='1',disabilityDegree:Number(disability),employerScheme:scheme});
  if(mode==='net'&&(p.has('aylar')||p.has('ek')))return invalid;
  if(p.has('aylar')){state.base=vector(p.get('aylar'),12,0,MAX_SALARY);if(!state.base||state.base[0]!==salary)return invalid;}
  if(p.has('ek')){state.extra=vector(p.get('ek'),12,0,MAX_SALARY);if(!state.extra)return invalid;}
 }else{
  if(['emekli','engel','tesvik','aylar','ek'].some(k=>p.has(k)))return invalid;
  state.raise=p.has('zam')?parseNumber(p.get('zam'),0,300):null;
  if(p.has('zam')&&(state.raise===null||salary*(1+state.raise/100)>MAX_SALARY))return invalid;
  const assumptions=['asgari','tavan','dilim','manuel'];
  if(assumptions.some(k=>p.has(k))){
   if(!assumptions.every(k=>p.has(k)))return invalid;
   const minimum=parseNumber(p.get('asgari'),0.01,MAX_PARAMETER),ceiling=parseNumber(p.get('tavan'),0.01,MAX_PARAMETER),brackets=vector(p.get('dilim'),4,0.01,MAX_PARAMETER);
   if(minimum===null||ceiling===null||ceiling<minimum||!brackets||brackets.some((x,i)=>i>0&&x<=brackets[i-1])||!['0','1'].includes(p.get('manuel')))return invalid;
   Object.assign(state,{minimum,ceiling,brackets,manual:p.get('manuel')==='1'});
  }
  if(p.has('ozel')){state.custom=parseNumber(p.get('ozel'),0,300);if(state.custom===null||state.raise===null||salary*(1+state.custom/100)>MAX_SALARY)return invalid;}
 }
 return {requested:true,state};
}
const decimal=n=>String(Math.round(n*100)/100);
export function calculationParams(state,year=2026){
 const p=new URLSearchParams({[state.mode==='gross'?'brut':'net']:decimal(state.salary)});
 if(year===2026){
  if(state.retired)p.set('emekli','1');
  if(state.disabilityDegree)p.set('engel',String(state.disabilityDegree));
  if(state.employerScheme&&state.employerScheme!=='other')p.set('tesvik',state.employerScheme);
  if(state.base?.some(n=>n!==state.salary))p.set('aylar',state.base.map(decimal).join(','));
  if(state.extra?.some(n=>n!==0))p.set('ek',state.extra.map(decimal).join(','));
 }else{
  if(state.raise!==null&&state.raise!==undefined)p.set('zam',decimal(state.raise));
  if(state.minimum!==undefined){
   p.set('asgari',decimal(state.minimum));p.set('tavan',decimal(state.ceiling));
   p.set('dilim',state.brackets.map(decimal).join(','));p.set('manuel',state.manual?'1':'0');
  }
  if(state.custom!==null&&state.custom!==undefined&&state.raise!==null)p.set('ozel',decimal(state.custom));
 }
 return p.toString();
}
export function calculationShareUrl(state,year=2026,origin='https://maasim.net'){
 const params=calculationParams(state,year);
 if(!readCalculationLink('', '#hesap='+params,year).state)throw new Error('Bu hesap bağlantıyla paylaşılamıyor.');
 // Fragment is not transmitted in an HTTP request. The query form is also accepted for public examples.
 return origin+(year===2026?'/':'/2027-maas-hesaplama/')+'#hesap='+params;
}
export function incomingCalculation(year){
 const captured=globalThis.__maasimCalculationLocation;
 return readCalculationLink(captured?.search??globalThis.location?.search??'',captured?.hash??globalThis.location?.hash??'',year);
}
export function focusCalculationResult(element){
 if(!element)return;
 const focus=()=>element.scrollIntoView?.({behavior:globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'});
 if(typeof requestAnimationFrame==='function')requestAnimationFrame(focus);else focus();
}
export function bindCalculationCopy(button,status,getUrl){
 if(!button||!status)return;
 button.addEventListener('click',async()=>{
  try{
   const url=getUrl();
   if(!url)return;
   await navigator.clipboard.writeText(url);
   status.textContent='Hesap bağlantısı kopyalandı. Bağlantıyı alan kişi maaş ve hesaplama ayarlarını görebilir.';
  }catch{
   try{const url=getUrl();if(url){status.textContent='Bağlantıyı seçip kopyala: '+url;return;}}catch{}
   status.textContent='Bu hesap bağlantıyla paylaşılamıyor.';
  }
 });
}
