import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { renderMethodology } from '../content/auditable-payroll-methodology.js';
import { htmlFiles, pageRoute } from './apply-prompt14.js';

const BASE='/hesaplama-metodolojisi/';
const styles='<style data-audit-method-style="v1">.audit-method-section{margin:32px 0;padding:20px;border:1px solid #e2e8f0;border-radius:12px;scroll-margin-top:96px;min-width:0}.audit-method-section h2,.audit-method-section h3{margin:16px 0 10px}.audit-method-section p,.audit-method-section li{line-height:1.65;overflow-wrap:anywhere}.audit-method-section article{margin:20px 0}.audit-formula{padding:12px;background:#f1f5f9;color:#0f172a;border-radius:8px}.audit-formula code{white-space:normal;overflow-wrap:anywhere}.audit-table-wrap{overflow-x:auto;max-width:100%}.audit-table-wrap table{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums}.audit-table-wrap th,.audit-table-wrap td{padding:9px;border-bottom:1px solid #e2e8f0;text-align:left;vertical-align:top}.audit-table-wrap td a{overflow-wrap:anywhere}[data-auditable-methodology] nav ul{display:flex;flex-wrap:wrap;gap:8px 24px;padding-left:20px}[data-auditable-methodology] a{text-decoration:underline;overflow-wrap:anywhere}[data-auditable-methodology] [id]{scroll-margin-top:96px}@media(max-width:640px){.audit-method-section{padding:12px}}</style>';

// Explicit per-tool routes: non-standard engines are not represented as covered by the 2026 payroll audit.
const groups=[
 ['net-maas-formulu','Standart bordro','payroll-engine.js',['/','/100000-brut-maas-hesaplama/','/prim-ikramiye-maas-hesaplama/','/senaryolar/','/temmuz-zam-senaryosu/']],
 ['isveren-maliyeti','İşveren maliyeti','employer-cost-engine.js',['/isveren-maliyeti-hesaplama/','/asgari-ucret-isveren-maliyeti/']],
 ['metot-asgari','Asgari ücret','minimum-wage-engine.js',['/asgari-ucret-hesaplama/']],
 ['metot-vergi','Vergi dilimi','tax-bracket-engine.js',['/vergi-dilimi-hesaplama/','/is-degisikligi-vergi-matrahi/']],
 ['metot-emekli-calisan','Emekli çalışan','retired-worker-engine.js',['/emekli-calisan-maas-hesaplama/']],
 ['metot-2027','2027 maaş tahmini / resmî parametre modu','estimate-2027.js',['/2027-maas-hesaplama/']],
 ['metot-tarihsel','Tarihsel bordro','historical-payroll-engine.js',Array.from({length:6},(_,i)=>'/'+(2020+i)+'-maas-hesaplama/')],
 ['metot-zam','Maaş zammı','salary-raise-engine.js',['/maas-zam-hesaplama/']],
 ['metot-teklif','İş teklifi karşılaştırması','offer-comparison.js',['/maas-teklifi-karsilastirma/']],
 ['metot-tazminat','Kıdem ve ihbar tazminatı','termination-engine.js',['/tazminat-hesaplama/','/kidem-tazminati-hesaplama/','/ihbar-tazminati-hesaplama/']],
 ['metot-net-kidem','Net maaştan kıdem tazminatı','net-salary-severance-engine.js',['/net-maastan-kidem-tazminati-hesaplama/']],
 ['metot-issizlik','İşsizlik ödeneği','unemployment-engine.js',['/issizlik-maasi-hesaplama/']],
 ['metot-mesai','Fazla mesai','overtime-engine.js',['/fazla-mesai-hesaplama/']],
 ['metot-izin','Yıllık izin ücreti','annual-leave-engine.js',['/yillik-izin-ucreti-hesaplama/']],
 ['metot-calisma','Çalışma süresi ve SGK','worktime-engines.js',['/resmi-tatil-mesai-ucreti-hesaplama/','/hafta-tatili-ucreti-hesaplama/','/part-time-maas-hesaplama/','/eksik-gun-maas-hesaplama/','/sgk-prim-hesaplama/']],
 ['metot-gunluk','Günlük ücret','daily-wage-engine.js',['/gunluk-ucret-hesaplama/']],
 ['metot-rapor','İş göremezlik ödeneği','temporary-benefit-engine.js',['/is-goremezlik-odenegi-hesaplama/']],
 ['metot-emeklilik','Emeklilik','retirement-engine.js',['/emeklilik-hesaplama/','/kademeli-emeklilik/']],
 ['metot-borclanma','Borçlanma','borrowing-engine.js',['/borclanma-hesaplama/']],
 ['metot-kira','Kira artışı','rent-engine.js',['/kira-artis-orani-hesaplama/']],
 ['metot-emekli-memur-zam','Emekli ve memur zammı','zam-2027-engine.js',['/emekli-zammi-hesaplama/','/memur-zammi-hesaplama/']],
 ['metot-en-dusuk-emekli','En düşük emekli maaşı','min-pension-engine.js',['/en-dusuk-emekli-maasi/']],
 ['metot-promosyon','Emekli promosyonu','promo-engine.js',['/emekli-promosyonu/']]
];
export const METHOD_ANCHORS=Object.freeze(Object.fromEntries(groups.flatMap(([id,,,routes])=>routes.map(route=>[route,id]))));
function otherMethods(){
  return groups.filter(([id])=>id.startsWith('metot-')).map(([id,title,file,routes])=>'<div id="'+id+'"><h3>'+title+'</h3><p>Bu araç ayrı bir hesaplama kapsamına sahiptir. Yöntemin kaynak kodu: <a href="https://github.com/zntrgt/maasimnet/blob/main/src/'+file+'">'+file+'</a>. Aracın kendi sayfasındaki formül ve varsayımları inceleyin: '+routes.map(route=>'<a href="'+route+'">'+route+'</a>').join(' · ')+'</p></div>').join('');
}
export function anchorForRoute(route){return METHOD_ANCHORS[route]||null;}
export function patchMethodLinks(html,route){
 const anchor=anchorForRoute(route);
 // Rewrite legacy links everywhere; only change Yöntem link labels, not footer navigation.
 let next=html.replace(/(href=["'])(https:\/\/maasim\.net)?\/test-raporu\/?(["'])/gi,'$1$2'+BASE+'#test-raporu$3');
 if(anchor)next=next.replace(/(<a\b[^>]*\bhref=["'])\/hesaplama-metodolojisi\/(["'][^>]*>\s*Yöntem\s*<\/a>)/gi,'$1'+BASE+'#'+anchor+'$2');
 return next;
}

export function addResultMethodStrip(html,route){
 const anchor=anchorForRoute(route);
 if(!anchor||route==='/'||html.includes('data-result-method-strip')||!html.includes('id="sayfa-kaynaklari"'))return html;
 const open=/<(div|section|aside|article)\b[^>]*(?:\bdata-calculator-results\b|\bdata-historical-results\b|\bid="(?:dw-result|tb-result|ns-results|employer-cost-results|tax-bracket-results|emadder-scenario-result)"|\bclass="(?:estimate-results|compare-results)")[^>]*>/i.exec(html);
 if(!open)return html;
 const tag=open[1],scan=new RegExp('<(/?)'+tag+'\\b[^>]*>','gi');
 scan.lastIndex=open.index+open[0].length;
 let depth=1,m;
 while((m=scan.exec(html))){
  depth+=m[1]?-1:1;
  if(depth===0){
   const at=scan.lastIndex;
   const strip='<p data-result-method-strip="v1" style="font-size:.875rem;line-height:1.5;margin:.75rem 0;overflow-wrap:anywhere">Hesaplama dayanağı: <a href="#sayfa-kaynaklari">Kaynak belgeleri</a> · <a href="'+BASE+'#'+anchor+'">Yöntem</a></p>';
   return html.slice(0,at)+strip+html.slice(at);
  }
 }
 throw Error('Sonuç kapsayıcısı kapanmadı: '+route);
}

export async function addAuditableMethodology(dist,audit){
 const file=join(dist,'hesaplama-metodolojisi','index.html');
 let html=await readFile(file,'utf8');
 if(html.includes('data-auditable-methodology'))throw Error('Metodoloji zaten eklenmiş');
 if(!/<\/main>/i.test(html))throw Error('Metodoloji ana içerik bulunamadı');
 // Preserve existing scope/disclaimer and shared shell; the detailed sections supersede the summary.
 let body=renderMethodology(audit);
 body=body.replace(/(<section class="audit-method-section" id="diger-hesaplayicilar">[\s\S]*?)(<\/section>)/,(_,head,close)=>head+otherMethods()+close);
 html=html.replace('Brüt asgari ücret / SGK tabanı','Brüt asgari ücret')
  .replace(/<\/main>/i,()=>body+'</main>').replace(/<\/head>/i,styles+'</head>');
 await writeFile(file,html,'utf8');
}
export async function applyMethodAnchors(dist){
 const methodology=await readFile(join(dist,'hesaplama-metodolojisi','index.html'),'utf8');
 for(const id of new Set(Object.values(METHOD_ANCHORS)))if(!methodology.includes('id="'+id+'"'))throw Error('Yöntem çapası eksik: '+id);
 for(const file of await htmlFiles(dist)){
   const html=await readFile(file,'utf8'),route=pageRoute(dist,file),next=addResultMethodStrip(patchMethodLinks(html,route),route);
   if(next!==html)await writeFile(file,next,'utf8');
 }
}
