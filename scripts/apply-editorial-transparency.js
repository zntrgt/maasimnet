import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { indexableBlogPosts,blogRoute } from '../content/blog-manifest.js';
import { GEO_CONTENT_ROUTES,getPageMetadata,formatSiteDateTr } from '../content/site-metadata.js';
import { renderEditorialSignature } from '../content/editorial-authority.js';
import { DATA_2026 } from '../src/data-2026.js';
import { readPublishedPayrollAudit } from '../content/payroll-audit-report.js';
import { DATA_2027 } from '../src/data-2027.js';
import { KADEMELI_EMEKLILIK as RETIREMENT } from '../content/kademeli-emeklilik.js';
import { HISTORICAL_YEARS, getHistoricalParameterSources } from '../src/historical-payroll-data.js';

export const TRANSPARENCY_ROUTES=Object.freeze([...new Set([
 ...indexableBlogPosts.map(blogRoute),...GEO_CONTENT_ROUTES,
 '/senaryolar/','/temmuz-zam-senaryosu/','/100000-brut-maas-hesaplama/','/net-maastan-kidem-tazminati-hesaplama/',
 '/is-goremezlik-odenegi-hesaplama/','/gunluk-ucret-hesaplama/',
 '/kademeli-emeklilik/','/veriler/2026/','/veriler/2027/'
])]);
const esc=s=>String(s??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const time=d=>'<time datetime="'+esc(d)+'">'+esc(formatSiteDateTr(d))+'</time>';
const row=(label,value)=>'<div><dt>'+esc(label)+'</dt><dd>'+value+'</dd></div>';
const link=(url,label)=>'<a href="'+esc(url)+'">'+esc(label)+'</a>';
const records=[
 ...Object.values(DATA_2026.sources),
 {institution:'Hazine ve Maliye Bakanlığı / Gelir İdaresi Başkanlığı',documentTitle:DATA_2027.revaluation.sourceTitle||'2026 yeniden değerleme oranı',legalBasis:'Vergi Usul Kanunu Genel Tebliği',url:DATA_2027.revaluation.sourceUrl,publishedAt:DATA_2027.revaluation.publishedAt}
];
// General payroll references are clearly distinguished from a page's matched sources.
export const GENERAL_PAYROLL_SOURCES=Object.freeze([DATA_2026.sources.minimumWage,DATA_2026.sources.incomeTax,DATA_2026.sources.sgk]);
const institutionNames=new Map([
 ['Çalışma ve Sosyal Güvenlik Bakanlığı','ÇSGB'],
 ['Gelir İdaresi Başkanlığı','GİB'],
 ['Sosyal Güvenlik Kurumu','SGK'],
 ['Türkiye İş Kurumu (İŞKUR)','İŞKUR'],
 ['Hazine ve Maliye Bakanlığı / Gelir İdaresi Başkanlığı','Hazine ve Maliye Bakanlığı / GİB']
]);
export function exactSourceLinks(html){
 const urls=new Set([...html.matchAll(/<a\b[^>]*\bhref=["']([^"']+)["']/gi)].map(m=>m[1].replace(/&amp;/g,'&')));
 return records.filter(s=>urls.has(s.url));
}
function sourceRecords(matches){
 const items=matches.map(s=>{
 const host=new URL(s.url).hostname;
 const primary=host.endsWith('.gov.tr')||host==='gov.tr'||(s.institution==='Emeklilik Gözetim Merkezi'&&['egm.org.tr','www.egm.org.tr'].includes(host));
 const details=[s.legalBasis?esc(s.legalBasis):'',s.publishedAt?'Yayın: '+time(s.publishedAt):'',s.reviewedAt?'Kaynağa özel kontrol: '+time(s.reviewedAt):''].filter(Boolean);
 return '<li><strong>'+esc(s.institution)+'</strong> — '+link(s.url,s.documentTitle)+(primary?'':' (belgenin üçüncü taraf kopyası)')+(details.length?'<br><small>'+details.join(' · ')+'</small>':'')+'</li>';
 });
 return '<ul>'+items.join('')+'</ul>';
}
const monthly2026=new Set(['/','/senaryolar/','/temmuz-zam-senaryosu/','/100000-brut-maas-hesaplama/','/isveren-maliyeti-hesaplama/','/vergi-dilimi-hesaplama/','/asgari-ucret-hesaplama/','/asgari-ucret-isveren-maliyeti/','/emekli-calisan-maas-hesaplama/','/net-maastan-kidem-tazminati-hesaplama/','/prim-ikramiye-maas-hesaplama/','/sgk-prim-hesaplama/','/veriler/2026/']);
const year2026=new Set([...monthly2026,'/tazminat-hesaplama/','/kidem-tazminati-hesaplama/','/ihbar-tazminati-hesaplama/','/issizlik-maasi-hesaplama/','/fazla-mesai-hesaplama/','/yillik-izin-ucreti-hesaplama/','/resmi-tatil-mesai-ucreti-hesaplama/','/hafta-tatili-ucreti-hesaplama/','/part-time-maas-hesaplama/','/eksik-gun-maas-hesaplama/','/gunluk-ucret-hesaplama/','/is-goremezlik-odenegi-hesaplama/']);
function basisText(matches,path){
 const isGeneral=matches.length===0;
 const sources=isGeneral?GENERAL_PAYROLL_SOURCES:matches;
 const groups=new Map();
 for(const source of sources){
   const name=institutionNames.get(source.institution)||source.institution;
   if(!groups.has(name))groups.set(name,link(source.url,name));
 }
 const institutions=[...groups.values()];
 const names=institutions.length>1?institutions.slice(0,-1).join(', ')+' ve '+institutions.at(-1):institutions[0];
 if(isGeneral)return names+' tarafından yayımlanan 2026 bordro belgeleri (genel başvuru kaynakları).';
 const period=year2026.has(path)&&path!=='/asgari-ucret-hesaplama/'?'2026 bordro dönemine ilişkin ':'';
 return names+' tarafından yayımlanan '+period+'belgeler.';
}
export const RETIREMENT_SOURCES=Object.freeze([
 {institution:'SGK',documentTitle:'4/A Hizmet Akdi ile Çalışanlar',url:RETIREMENT.sources.sgk4a},
 {institution:'Resmî Gazete',documentTitle:'7438 sayılı Kanun',url:RETIREMENT.sources.officialGazetteEyt},
 {institution:'TBMM',documentTitle:'2/2755 sayılı teklif',url:RETIREMENT.sources.proposal2755},
 {institution:'TBMM',documentTitle:'2/2959 sayılı teklif',url:RETIREMENT.sources.proposal2959},
 {institution:'TBMM',documentTitle:'2/3988 sayılı teklif',url:RETIREMENT.sources.proposal3988},
 {institution:'TBMM',documentTitle:'2/4068 komisyon kaydı',url:RETIREMENT.sources.proposal4068Withdrawn}
]);
const css='<style data-editorial-transparency-style="v1">.editorial-transparency{margin:28px 0;color:inherit;border:1px solid #dddddd;border-radius:12px;padding:16px}.editorial-transparency h2{font-size:18px;margin:0 0 12px}.editorial-transparency p,.editorial-transparency li,.editorial-transparency dd,.editorial-transparency dt{font-size:14px;line-height:1.6;overflow-wrap:anywhere}.editorial-transparency dl{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin:12px 0}.editorial-transparency dt{font-weight:700}.editorial-transparency dd{margin:0}.editorial-transparency summary{cursor:pointer;font-weight:600}.editorial-transparency a{text-decoration:underline;text-underline-offset:2px}@media(max-width:640px){.editorial-transparency dl{grid-template-columns:1fr}}</style>';
// Tarihsel yıl sayfaları 2026 belgelerine değil, kendi yılının kaynaklarına dayanır.
export function historicalYearOf(path){
 const m=/^\/(\d{4})-maas-hesaplama\/$/.exec(path);
 return m&&HISTORICAL_YEARS.includes(Number(m[1]))?Number(m[1]):null;
}
export function historicalTransparency(year){
 const src=getHistoricalParameterSources(year);
 const pek=src.pek.map(p=>link(p.url,'SGK '+p.number+' genelgesi')+' (belgenin üçüncü taraf kopyası)');
 const basis=link(src.wage,'ÇSGB')+', '+link(src.tax,'GİB')+' ve SGK tarafından yayımlanan '+year+' yılı asgari ücret, ücret vergisi tarifesi ve prime esas kazanç belgeleri.';
 const documents='<ul><li><strong>Çalışma ve Sosyal Güvenlik Bakanlığı</strong> — '+link(src.wage,'Yıllar itibarıyla asgari ücret')+'</li><li><strong>Gelir İdaresi Başkanlığı</strong> — '+link(src.tax,year+' ücret geliri rehberi ve tarifesi')+'</li>'+pek.map(x=>'<li><strong>Sosyal Güvenlik Kurumu</strong> — '+x+'</li>').join('')+'</ul>';
 return {basis,documents};
}
export function addTransparencyBlock(html,path,audit=readPublishedPayrollAudit()){
 if(html.includes('data-editorial-transparency="v1"'))return html;
 const matches=exactSourceLinks(html);
 const retirement=path===RETIREMENT.path;
 const basis=retirement?link(RETIREMENT.sources.sgk4a,'SGK')+', '+link(RETIREMENT.sources.officialGazetteEyt,'Resmî Gazete')+' ve '+link(RETIREMENT.sources.proposal3988,'TBMM')+' tarafından yayımlanan emeklilik ve yasama belgeleri. '+link(RETIREMENT.sources.emadderPresentation,'EMADDER öneri belgesi')+' ayrı bir sivil toplum kaynağıdır.':basisText(matches,path);
 const control=retirement?'Son kayıtlı içerik / kaynak kontrolü: '+time(RETIREMENT.reviewedAt)+' · '+link('#tbmm-teklifleri','Tekliflerin durumunu inceleyin'):link('/hesaplama-metodolojisi/#test-raporu',audit.passed+'/'+audit.total+' standart 2026 bordro sınır testi')+(audit.executedAt?' · Son kayıtlı başarılı test: '+time(audit.executedAt):'');
 const hist=historicalYearOf(path)&&historicalTransparency(historicalYearOf(path));
 const documents=hist?hist.documents:retirement?sourceRecords(RETIREMENT_SOURCES)+'<p>Sivil toplum kaynağı (yasa değildir): '+link(RETIREMENT.sources.emadderPresentation,'EMADDER öneri belgesi')+'</p>':sourceRecords(matches.length ? matches : GENERAL_PAYROLL_SOURCES);
 const disclaimer=retirement?'Bu sayfa ve koşullu senaryo resmî SGK emeklilik kararı veya kişisel hak tespiti yerine geçmez.':'Bu araç resmî bordro veya vergi danışmanlığı yerine geçmez.';
 const fields=[
 ['Dayanak',hist?hist.basis:basis],
 ['Kontrol',control]
 ];
 const block='<section class="editorial-transparency" id="sayfa-kaynaklari" data-editorial-transparency="v1" aria-label="Yayın ve kaynak şeffaflığı"><h2>Yayın, kaynak ve kontrol bilgileri</h2>'+renderEditorialSignature()+'<dl>'+fields.map(([l,v])=>row(l,v)).join('')+'</dl><details><summary>Kaynak belgeleri</summary>'+documents+'</details><p>'+disclaimer+'</p><p>'+link('/editoryal-politika/','Editoryal politika')+' · '+link('/iletisim/','Hata veya kaynak düzeltmesi bildir')+'</p></section>';
 const at=html.lastIndexOf('</main>');
 const fallback=html.lastIndexOf('</article>');
 const i=at>=0?at:fallback;
 if(i<0)throw new Error('A14 içerik kapanışı bulunamadı: '+path);
 return (html.slice(0,i)+block+html.slice(i)).replace(/<\/head>/i,css+'</head>');
}
export async function applyEditorialTransparency(dist,audit){
 for(const path of TRANSPARENCY_ROUTES){
 const file=join(dist,path.replace(/^\/+|\/+$/g,''),'index.html');
 const html=await readFile(file,'utf8');
 const updated=addTransparencyBlock(html,path,audit);
 // Legacy block linked each exact central record plus policy, test, contact and (for monthly pages) methodology.
 const before=[...(path===RETIREMENT.path?RETIREMENT_SOURCES.map(s=>s.url):[...exactSourceLinks(html).map(s=>s.url),'/hesaplama-metodolojisi/#test-raporu']),'/editoryal-politika/','/kaynak-politikasi/','/iletisim/',...(monthly2026.has(path)?['/hesaplama-metodolojisi/']:[])];
 const block=updated.match(/<section\b[^>]*data-editorial-transparency="v1"[^>]*>[\s\S]*?<\/section>/i)?.[0]||'';
 const after=[...block.matchAll(/<a\b[^>]*href="([^"]+)"/g)].map(m=>m[1].replace(/&amp;/g,'&'));
 for(const url of before)if(!after.includes(url))throw new Error(path+': önceki kaynak bağlantısı kayboldu: '+url);
 console.log('Prompt 7 bağlantı denetimi '+path+': '+before.length+' → '+after.length);
 await writeFile(file,updated,'utf8');
 }
 console.log('A14 yayın şeffaflığı: '+TRANSPARENCY_ROUTES.length+' sayfa.');
}
