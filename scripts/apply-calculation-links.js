import { readFile,writeFile } from 'node:fs/promises';
import { join } from 'node:path';
const replaceRequired=(s,old,next,label)=>{
 if(typeof old==='string'? !s.includes(old):!old.test(s))throw new Error('Calculation link: '+label);
 return s.replace(old,next);
};
// Capture before CMP and any analytics. Private copied links use fragments.
export const captureScript='<script data-calculation-link-capture="v1" data-cookieconsent="ignore">(()=>{const u=new URL(location.href),keys=["brut","net","zam","emekli","engel","tesvik","aylar","ek","asgari","tavan","dilim","manuel","ozel"];if(!u.hash.startsWith("#hesap=")&&!keys.some(k=>u.searchParams.has(k)))return;window.__maasimCalculationLocation={search:u.search,hash:u.hash};window.__maasimSharedVisit=true;for(const k of keys)u.searchParams.delete(k);if(u.hash.startsWith("#hesap="))u.hash="";window.__maasimCalculationLocation.pageLocation=u.origin+u.pathname+u.search;try{history.replaceState(history.state,"",u.pathname+u.search+u.hash);}catch{}})();</script>';
const button=(id,status)=>'<div class="calculation-share"><button type="button" id="'+id+'" class="calculation-share__button" disabled>Bu hesabın bağlantısını kopyala</button><p class="calculation-share__note">Bağlantı, maaş tutarını ve hesap ayarlarını içerir. Yalnızca paylaşmak istediğin kişilerle gönder. Sonuç, yürürlükteki parametreler değişirse güncellenebilir.</p><p id="'+status+'" class="calculation-share__status" role="status" aria-live="polite"></p></div>';
const css='<style data-calculation-link-css="v1">.calculation-share{margin:14px 0;min-width:0}.calculation-share__button{font:inherit;font-size:14px;font-weight:700;padding:11px 15px;border:1px solid #94a3b8;border-radius:10px;background:#fff;color:#222222;cursor:pointer}.calculation-share__button:disabled{opacity:.55;cursor:not-allowed}.calculation-share__note,.calculation-share__status{font-size:12px;line-height:1.5;overflow-wrap:anywhere;margin:6px 0}.calculation-share__note{color:inherit}.calculation-share__status{user-select:text}</style>';
export function patchHomeApp(app){
 app="import { incomingCalculation, calculationShareUrl, bindCalculationCopy, focusCalculationResult } from './calculation-link.js';\n"+app;
 app=replaceRequired(app,"  if(csv){csv.disabled=!valid;csv.setAttribute('aria-disabled',String(!valid));}","  if(csv){csv.disabled=!valid;csv.setAttribute('aria-disabled',String(!valid));}\n  const share=document.getElementById('home-share-link');\n  if(share)share.disabled=!valid;",'committed share state');
 app=replaceRequired(app,"  csvButton.disabled = !hasValidResult;\n  csvButton.setAttribute('aria-disabled', String(!hasValidResult));","  const share=document.getElementById('home-share-link');\n  const committed=document.body.dataset.calculationCommitted==='true'&&hasValidResult;\n  csvButton.disabled = !committed;\n  csvButton.setAttribute('aria-disabled', String(!committed));\n  if(share)share.disabled=!committed;",'result update state');
 app=replaceRequired(app,"  setCommittedResultState(true);\n  return true;","  setCommittedResultState(hasValidResult);\n  return hasValidResult;",'commit valid result only');
 app=replaceRequired(app,"  payrolls = [];\n}\n\nObject.assign(window,",[
 "  payrolls = [];",
 "  const share=document.getElementById('home-share-link');",
 "  bindCalculationCopy(share,document.getElementById('home-share-status'),()=>{",
 "    if(share.disabled||document.body.dataset.calculationCommitted!=='true'||!hasValidResult)return null;",
 "    const state={mode:currentMode,salary:parseMoneyInput(salaryInput.value),...getCalculatorOptions()};",
 "    if(currentMode==='gross'){state.base=monthlyBaseGrossKurus.map(kurusToTl);state.extra=monthlyExtraGrossKurus.map(kurusToTl);}",
 "    return calculationShareUrl(state,2026,location.origin);",
 "  });",
 "  const incoming=incomingCalculation(2026);",
 "  if(incoming.state){",
 "    const state=incoming.state;",
 "    document.getElementById('check-retired').checked=state.retired;",
 "    document.getElementById('select-disability').value=String(state.disabilityDegree);",
 "    document.getElementById('select-employer-scheme').value=state.employerScheme;",
 "    if(state.mode==='net')setMode('net');",
 "    salaryInput.value=formatInputMoney(state.salary);",
 "    salaryInput.dataset.rawValue=String(state.salary);",
 "    handleMainSalaryInput({currentTarget:salaryInput});",
 "    if(state.mode==='gross'){if(state.base)monthlyBaseGrossKurus=state.base.map(tlToKurus);if(state.extra)monthlyExtraGrossKurus=state.extra.map(tlToKurus);}",
 "    if(calculateAndShowPayroll())focusCalculationResult(document.querySelector('.metric-hero'));",
 "  }","}","","Object.assign(window,"
 ].join('\n'),'home initializer');
 return app;
}
export function withCapture(html){
 if(!/<head\b[^>]*>/i.test(html))throw Error('Missing head');
 return html.replace(/<head\b[^>]*>/i,tag=>tag+'<meta name="referrer" content="no-referrer">'+captureScript).replace('</head>',css+'</head>');
}
export const scenarios={
 '100000-brut-maas-hesaplama':'brut=100000',
 'temmuz-zam-senaryosu':'brut=100000&aylar=100000,100000,100000,100000,100000,100000,150000,150000,150000,150000,150000,150000',
 'prim-ikramiye-maas-hesaplama':'brut=100000&ek=0,0,0,0,0,50000,0,0,0,0,0,0'
};
export function scenarioCta(html,params){
 const url='/?'+params.replaceAll('&','&amp;')+'#hesaplayici';
 let replaced=0;
 html=html.replace(/<a\b([^>]*\bhref=["'])\/#hesaplayici(["'][^>]*)>([\s\S]*?)<\/a>/gi,(all,a,b,label)=>{
   if(/\bsite-header__cta\b/.test(a+b))return all;
   replaced++;
   return '<a'+a+url+b+' data-calculation-cta="v1">Kendi rakamlarınla hesapla →</a>';
 });
 if(!replaced)html=html.replace(/<\/h1>/i,'</h1><p><a href="'+url+'" data-calculation-cta="v1">Kendi rakamlarınla hesapla →</a></p>');
 return html;
}
export async function applyCalculationLinks(dist){
 const appPath=join(dist,'assets','app.js');
 await writeFile(appPath,patchHomeApp(await readFile(appPath,'utf8')));
 const home=join(dist,'index.html'),estimate=join(dist,'2027-maas-hesaplama','index.html');
 let html=await readFile(home,'utf8');
 html=replaceRequired(html,/<p id="stat-avg-net-context"[^>]*>[\s\S]*?<\/p>/,m=>m+button('home-share-link','home-share-status'),'home result share');
 await writeFile(home,withCapture(html));
 html=await readFile(estimate,'utf8');
 html=replaceRequired(html,/<p id="estimate-assumption-summary"[^>]*>[\s\S]*?<\/p>/,m=>m+button('estimate-share-link','estimate-share-status'),'2027 result share');
 await writeFile(estimate,withCapture(html));
 for(const [slug,params] of Object.entries(scenarios)){
  const file=join(dist,slug,'index.html');await writeFile(file,scenarioCta(await readFile(file,'utf8'),params));
 }
}
