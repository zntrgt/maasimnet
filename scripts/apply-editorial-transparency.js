import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { indexableBlogPosts,blogRoute } from '../content/blog-manifest.js';
import { GEO_CONTENT_ROUTES,getPageMetadata,formatSiteDateTr } from '../content/site-metadata.js';
import { EDITORIAL_AUTHORITY } from '../content/editorial-authority.js';
import { DATA_2026 } from '../src/data-2026.js';
import { readPublishedPayrollAudit } from '../content/payroll-audit-report.js';
import { DATA_2027, OFFICIAL_PAYROLL_2027 } from '../src/data-2027.js';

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
function exactSourceLinks(html){
 const urls=new Set([...html.matchAll(/<a\b[^>]*\bhref=["']([^"']+)["']/gi)].map(m=>m[1].replace(/&amp;/g,'&')));
 return records.filter(s=>urls.has(s.url));
}
function sourceRecords(matches){
 const items=matches.map(s=>{
 const host=new URL(s.url).hostname;
 const primary=host.endsWith('.gov.tr')||host==='gov.tr';
 const details=[s.legalBasis?esc(s.legalBasis):'',s.publishedAt?'Yayın: '+time(s.publishedAt):'',s.reviewedAt?'Kaynağa özel kontrol: '+time(s.reviewedAt):''].filter(Boolean);
 return '<li><strong>'+esc(s.institution)+'</strong> — '+link(s.url,s.documentTitle)+(primary?'':' (belgenin üçüncü taraf kopyası)')+(details.length?'<br><small>'+details.join(' · ')+'</small>':'')+'</li>';
 });
 return '<p>Sayfanın dayandığı belgeler ve kaynak bağlantıları:</p>'+(items.length?'<ul>'+items.join('')+'</ul>':'<p>Sayfadaki konuya özgü kaynak bağlantılarını inceleyebilirsin. '+link('/kaynak-politikasi/','Kaynak politikası')+'</p>');
}
const monthly2026=new Set(['/','/senaryolar/','/temmuz-zam-senaryosu/','/100000-brut-maas-hesaplama/','/isveren-maliyeti-hesaplama/','/vergi-dilimi-hesaplama/','/asgari-ucret-hesaplama/','/asgari-ucret-isveren-maliyeti/','/emekli-calisan-maas-hesaplama/','/net-maastan-kidem-tazminati-hesaplama/','/prim-ikramiye-maas-hesaplama/','/sgk-prim-hesaplama/','/veriler/2026/']);
const year2026=new Set([...monthly2026,'/tazminat-hesaplama/','/kidem-tazminati-hesaplama/','/ihbar-tazminati-hesaplama/','/issizlik-maasi-hesaplama/','/fazla-mesai-hesaplama/','/yillik-izin-ucreti-hesaplama/','/resmi-tatil-mesai-ucreti-hesaplama/','/hafta-tatili-ucreti-hesaplama/','/part-time-maas-hesaplama/','/eksik-gun-maas-hesaplama/','/gunluk-ucret-hesaplama/','/is-goremezlik-odenegi-hesaplama/']);
function scope(path){
 if(path==='/2027-maas-hesaplama/'||path==='/veriler/2027/')return OFFICIAL_PAYROLL_2027?'2027 doğrulanmış bordro parametreleri':'2027 senaryosu / açıklanma durumu';
 if(year2026.has(path))return '2026; ilgili mevzuat, bordro veya fesih dönemi sayfada açıklanır.';
 const historical=path.match(/^\/(202[0-5])-maas-hesaplama\/$/);
 if(historical)return historical[1]+' yılı; dönemsel kurallar kullanılır.';
 return 'İçerikte belirtilen dönem, konu ve örnek koşulları.';
}
const css='<style data-editorial-transparency-style="v1">.editorial-transparency{margin:28px 0;color:inherit;border:1px solid #cbd5e1;border-radius:12px;padding:16px}.editorial-transparency h2{font-size:18px;margin:0 0 12px}.editorial-transparency p,.editorial-transparency li,.editorial-transparency dd,.editorial-transparency dt{font-size:14px;line-height:1.6;overflow-wrap:anywhere}.editorial-transparency dl{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin:12px 0}.editorial-transparency dt{font-weight:700}.editorial-transparency dd{margin:0}.editorial-transparency summary{cursor:pointer;font-weight:600}.editorial-transparency a{text-decoration:underline;text-underline-offset:2px}@media(max-width:640px){.editorial-transparency dl{grid-template-columns:1fr}}</style>';
export function addTransparencyBlock(html,path,audit=readPublishedPayrollAudit()){
 if(html.includes('data-editorial-transparency="v1"'))return html;
 const matches=exactSourceLinks(html);
 const institutions=[...new Set(matches.map(s=>s.institution))];
 const basis=institutions.length?esc(institutions.join(' · '))+' belgeleri; '+esc(scope(path)):'Sayfaya özgü kaynaklar; '+esc(scope(path));
 const control=link('/test-raporu/',audit.passed+'/'+audit.total+' standart 2026 bordro sınır testi')+(audit.executedAt?' · Son kayıtlı başarılı test: '+time(audit.executedAt):'');
 const fields=[
 ['Hazırlayan',link('/editoryal-politika/',EDITORIAL_AUTHORITY.editorialTeam.name)],
 ['Dayanak',basis],
 ['Kontrol',control],
 ['Yöntem',link('/hesaplama-metodolojisi/','Hesaplama metodolojisi')+(monthly2026.has(path)?' · '+esc(DATA_2026.engineVersion):'')]
 ];
 const block='<section class="editorial-transparency" id="sayfa-kaynaklari" data-editorial-transparency="v1" aria-label="Yayın ve kaynak şeffaflığı"><h2>Yayın, kaynak ve kontrol bilgileri</h2><dl>'+fields.map(([l,v])=>row(l,v)).join('')+'</dl><details><summary>Kaynak belgeleri</summary>'+sourceRecords(matches)+'</details><p>Bu araç resmî bordro veya vergi danışmanlığı yerine geçmez.</p><p>'+link('/kaynak-politikasi/','Kaynak politikası')+' · '+link('/iletisim/','Hata veya kaynak düzeltmesi bildir')+'</p></section>';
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
 const before=[...exactSourceLinks(html).map(s=>s.url),'/editoryal-politika/','/test-raporu/','/kaynak-politikasi/','/iletisim/',...(monthly2026.has(path)?['/hesaplama-metodolojisi/']:[])];
 const block=updated.match(/<section\b[^>]*data-editorial-transparency="v1"[^>]*>[\s\S]*?<\/section>/i)?.[0]||'';
 const after=[...block.matchAll(/<a\b[^>]*href="([^"]+)"/g)].map(m=>m[1].replace(/&amp;/g,'&'));
 for(const url of before)if(!after.includes(url))throw new Error(path+': önceki kaynak bağlantısı kayboldu: '+url);
 console.log('Prompt 7 bağlantı denetimi '+path+': '+before.length+' → '+after.length);
 await writeFile(file,updated,'utf8');
 }
 console.log('A14 yayın şeffaflığı: '+TRANSPARENCY_ROUTES.length+' sayfa.');
}
