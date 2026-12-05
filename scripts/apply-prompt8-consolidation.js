import assert from 'node:assert/strict';
import { mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { DATA_2026 } from '../src/data-2026.js';
import { CONSOLIDATED_REDIRECTS, consolidatedRedirectFor } from '../src/consolidated-redirects.js';
import { RETIRED_GUIDE_REDIRECTS } from '../src/retired-guide-redirects.js';
import { benefitsHub, consolidatedBlogSlugs } from '../content/blog-manifest.js';
import { coreSourcePosts } from './add-core-blog-cluster.js';
import { benefitSourcePosts } from './add-benefits-blog-cluster.js';
import { createGross100kScenarioData, formatTlFromKurus } from './render-scenarios.js';

const ORIGIN='https://maasim.net';
const hubPath='/blog/yan-haklar-ve-vergi/';
const hubTitle='2026 Yan Haklar ve Vergi Rehberi: Çalışanlar ve İşverenler İçin';
const hubDescription='2026 yemek kartı, işveren katkılı BES, ev ofis desteği ve esnek yan hakların gelir vergisi ve SGK etkilerini, bordro verileri ve kaynaklarıyla inceleyin.';
export const gross100kDescription='100.000 TL brüt maaşın 2026 yılı için 12 aylık netini, yıllık toplam kazancı, vergi dilimlerini ve işveren maliyetini hesaplanan örnek tabloyla karşılaştırın.';
const scenarioDescriptions=Object.freeze({
  "senaryolar": "2026 maaş senaryolarında sabit brüt ve net ücretleri, Temmuz zammını, prim ödemesini ve emekli çalışan örneklerini yıllık net gelir açısından karşılaştırın.",
  "temmuz-zam-senaryosu": "2026 yılında Temmuz ayında 100.000 TL brüt ücretin 150.000 TL’ye yükselmesinin aylık ve yıllık net maaşa etkisini zam yapılmayan senaryo ile karşılaştırın.",
  "prim-ikramiye-maas-hesaplama": "2026 yılında 100.000 TL brüt maaşa eklenen 50.000 TL primin Nisan ve Haziran aylarında net ücrete, vergi dilimine ve yıllık kazanca etkisini inceleyin.",
  "is-degisikligi-vergi-matrahi": "2026 iş değişikliğinde kümülatif gelir vergisi matrahının net maaşa etkisini, örnek hesapları ve birden fazla işverenden alınan ücret kurallarını inceleyin."
});
const esc=v=>String(v??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const fileFor=(dist,route)=>join(dist,route.replace(/^\/+|\/+$/g,''),'index.html');
const sourceRoute=slug=>'/blog/'+slug+'/';
const bodyHeading=(id,title,body)=>'<section id="'+id+'" class="consolidated-content"><h2>'+esc(title)+'</h2>'+body+'</section>';
const lowerHeadings=html=>html.replace(/<h([23])\b([^>]*)>/gi,(_,n,attrs)=>'<h'+(Number(n)+1)+attrs+'>').replace(/<\/h([23])>/gi,(_,n)=>'</h'+(Number(n)+1)+'>');
const link=(url,label)=>'<a href="'+esc(url)+'">'+esc(label)+'</a>';
const core=slug=>{const p=coreSourcePosts.find(x=>x.slug===slug);assert.ok(p,slug+' source');return p;};
const benefit=slug=>{const p=benefitSourcePosts.find(x=>x.slug===slug);assert.ok(p,slug+' source');return p;};
const money=k=>new Intl.NumberFormat('tr-TR',{maximumFractionDigits:2}).format(k/100)+' TL';

// All legal rates and the minimum wage come from the 2026 source records.
const pct=ppm=>'%'+new Intl.NumberFormat('tr-TR').format(ppm/10000);
const rateAmount=(kurus,ppm)=>Math.round(kurus*ppm/1000000);
export function besLimits2026(data=DATA_2026){
  const b=data.publishedData.bes;
  const monthlyMinimumKurus=data.payroll.minimumGrossKurus;
  const annualMinimumKurus=monthlyMinimumKurus*12;
  return {monthlyMinimumKurus,annualMinimumKurus,
    monthlySgkLimitKurus:rateAmount(monthlyMinimumKurus,b.sgkCombinedMonthlyRatePpm),
    maxStateContributionKurus:rateAmount(annualMinimumKurus,b.stateContributionRatePpm),
    incomeTaxMonthlyRatePpm:b.incomeTaxMonthlyRatePpm,
    sgkCombinedMonthlyRatePpm:b.sgkCombinedMonthlyRatePpm,
    stateContributionRatePpm:b.stateContributionRatePpm};
}
export function besPayrollSection(data=DATA_2026){
  const b=data.publishedData.bes, limits=besLimits2026(data), sources=data.sources;
  const gross=10000000, contribution=500000;
  const monthlyTaxLimit=rateAmount(gross,limits.incomeTaxMonthlyRatePpm);
  const annualContribution=contribution*12;
  const taxLink=link(sources[b.incomeTaxSourceKey].url,'Gelir Vergisi Kanunu, madde 40/9');
  const sgkLink=link(sources[b.sgkSourceKey].url,'SGK prime esas kazanç miktarları');
  const egmLink=link(sources[b.stateContributionSourceKey].url,'EGM devlet katkısı bilgileri');
  return '<p>İşveren katkısı sabit, maaşa bağlı veya çalışan katkısıyla eşleşen bir modelde olabilir. Hak ediş, fon giderleri ve ayrılma şartları gerçek paket değerini etkiler.</p>'+
    '<h3>Gelir vergisi yönünden sınır</h3><p>GVK 40/9 kapsamında işverenin çalışan adına ödediği BES katkıları, ücretle ilişkilendirilmeksizin ticari kazancın tespitinde gider olarak dikkate alınabilir. Bu katkılar ile GVK 63/1-3 kapsamındaki indirilebilir şahıs sigortası primleri birlikte, ödemenin yapıldığı ayda elde edilen ücretin '+pct(limits.incomeTaxMonthlyRatePpm)+'’ini ve yıllık brüt asgari ücret toplamını ('+money(limits.annualMinimumKurus)+') aşamaz. '+taxLink+'.</p>'+
    '<h3>SGK yönünden sınır</h3><p>İşverenin çalışan adına ödediği BES katkısı ve özel sağlık sigortası primlerinin aylık toplamında, brüt asgari ücretin '+pct(limits.sgkCombinedMonthlyRatePpm)+'’una kadar olan bölüm prime esas kazanca dahil edilmez. 2026 aylık brüt asgari ücret '+money(limits.monthlyMinimumKurus)+' olduğundan ortak sınır '+money(limits.monthlySgkLimitKurus)+'’dir; aşan bölüm prime esas kazanca eklenir. '+sgkLink+'.</p>'+
    '<h3>İşveren katkısına devlet katkısı gelir mi?</h3><p>Hayır. İşveren tarafından çalışan adına ödenen BES katkılarına devlet katkısı verilmez. Katılımcının kendi uygun ödemeleri için 2026 devlet katkısı '+pct(limits.stateContributionRatePpm)+'; yıllık katkı üst sınırına esas tutar '+money(limits.annualMinimumKurus)+' ve azami devlet katkısı '+money(limits.maxStateContributionKurus)+'’dir. Çalışanın kendi BES katkı payı ücret matrahından indirilemez. '+egmLink+' · '+link(sources.incomeTax.url,'GİB ücret geliri rehberi')+'.</p>'+
    '<h3 id="bes-ornek">Örnek senaryo: Aylık '+money(contribution)+' işveren BES katkısı</h3><p>Aylık brüt ücret '+money(gross)+', işveren BES katkısı '+money(contribution)+'; aynı ayda başka işveren özel sağlık primi ve GVK 63/1-3 kapsamında indirilebilir başka şahıs sigortası primi bulunmadığı varsayılır.</p>'+
    '<div class="table-scroll" tabindex="0" role="region" aria-label="BES örnek hesabı"><table class="table" data-bes-example="v1"><thead><tr><th scope="col">Kontrol</th><th scope="col">Hesap</th><th scope="col">Sonuç</th><th scope="col">Kaynak</th></tr></thead><tbody>'+
    '<tr><th scope="row">Gelir vergisi aylık sınırı</th><td>'+money(gross)+' × '+pct(limits.incomeTaxMonthlyRatePpm)+'</td><td>'+money(monthlyTaxLimit)+'</td><td>'+taxLink+'</td></tr>'+
    '<tr><th scope="row">Yıllık BES katkısı</th><td>'+money(contribution)+' × 12</td><td>'+money(annualContribution)+'</td><td>Örnek varsayımı</td></tr>'+
    '<tr><th scope="row">GVK yıllık üst sınırı</th><td>'+money(limits.monthlyMinimumKurus)+' × 12</td><td>'+money(limits.annualMinimumKurus)+'</td><td>'+taxLink+'</td></tr>'+
    '<tr><th scope="row">SGK aylık sınırı</th><td>'+money(limits.monthlyMinimumKurus)+' × '+pct(limits.sgkCombinedMonthlyRatePpm)+'</td><td>'+money(limits.monthlySgkLimitKurus)+'</td><td>'+sgkLink+'</td></tr></tbody></table></div>'+
    '<p>'+money(contribution)+' katkı bu örnekte aylık '+money(monthlyTaxLimit)+' gelir vergisi sınırının ve '+money(limits.monthlySgkLimitKurus)+' SGK sınırının altındadır; yıllık '+money(annualContribution)+' katkı da '+money(limits.annualMinimumKurus)+' yıllık sınırın altındadır. Ancak çalışan işveren katkısı üzerinden devlet katkısı alamaz. Diğer sigorta ödemeleri ve yıl içindeki toplam katkılar sonucu değiştirebilir. BES likit maaşın yerine geçmez.</p>';
}

export function benefitSummaryTable(){
  const m=DATA_2026.publishedData.mealAllowance, b=DATA_2026.publishedData.bes, s=DATA_2026.sources, limits=besLimits2026();
  const rows=[
    ['Yemek bedeli – gelir vergisi',m.incomeTaxDailyKurus,'Fiilî çalışma günü; işyerinde yemek verilmemesi',s[m.incomeTaxSourceKey]],
    ['Yemek bedeli – SGK (güncel)',m.sgkDailyKurus,'Günlük, '+m.sgkChangedAt+' tarihinden itibaren',s[m.sgkSourceKey]],
    ['Yemek bedeli – SGK (önceki dönem)',m.sgkPreviousDailyKurus,'Günlük, 1 Ocak–16 Nisan 2026',s[m.sgkSourceKey]],
    ['İşveren BES – GVK 40/9 yıllık gider üst sınırı',limits.annualMinimumKurus,'Aylık ücretin '+pct(limits.incomeTaxMonthlyRatePpm)+'’i ve yıllık brüt asgari ücret toplamı; GVK 63/1-3 primleriyle birlikte',s[b.incomeTaxSourceKey],s.minimumWage],
    ['İşveren BES + özel sağlık – SGK aylık istisnası',limits.monthlySgkLimitKurus,'Aylık brüt asgari ücretin '+pct(limits.sgkCombinedMonthlyRatePpm)+'’u; iki ödeme birlikte',s[b.sgkSourceKey],s.minimumWage]
  ];
  return '<div class="table-scroll" tabindex="0" role="region" aria-label="Kaynaklı istisna ve gider sınırları"><table class="table" data-benefit-parameter-table="v1"><caption>2026: merkezi veri setinden hesaplanan istisnalar ve gider sınırları</caption><thead><tr><th scope="col">Yan hak ve kesinti</th><th scope="col">İstisna / sınır</th><th scope="col">Koşul / dönem</th><th scope="col">Kaynak</th></tr></thead><tbody>'+rows.map(([name,value,condition,source,minimumSource])=>{
    assert.ok(Number.isFinite(value)&&source?.url,name+' doğrulanmış parametre ve kaynak gerekli');
    return '<tr><th scope="row">'+esc(name)+'</th><td>'+esc(money(value))+'</td><td>'+esc(condition)+'</td><td>'+link(source.url,source.documentTitle)+(minimumSource?' · '+link(minimumSource.url,'2026 brüt asgari ücret'):'')+'</td></tr>';
  }).join('')+'</tbody></table></div><p>Ev ofis, esnek bütçe ve diğer haklar için merkezi veri setinde ayrı doğrulanmış bir tutar/oran bulunmadığından tabloya rakam eklenmemiştir. BES gider indirimi ile SGK istisnası birbirinden farklı kurallardır. Ödeme biçimine ve geçerli mevzuata göre değerlendirilir.</p>';
}

function sourceLinks(htmls,posts=[]){
 const links=new Map();
 for(const p of posts)for(const [url,label] of p.sources||[])if(/^https?:\/\//.test(url))links.set(url,label);
 for(const html of htmls){
   for(const match of html.matchAll(/<ol\b[^>]*class="[^"]*\bsources\b[^"]*"[^>]*>([\s\S]*?)<\/ol>/gi)){
     for(const a of match[1].matchAll(/<a\b[^>]*href="(https?:\/\/[^"]+)"[^>]*>([\s\S]*?)<\/a>/gi)){
       const url=a[1].replace(/&amp;/g,'&');
       if(!links.has(url))links.set(url,a[2].replace(/<[^>]+>/g,'').replace(/&amp;/g,'&'));
     }
   }
 }
 return '<ul class="sources">'+[...links].map(([url,label])=>'<li>'+link(url,label)+'</li>').join('')+'</ul>';
}
function originalBlock(html,secondary=false){
 const block=[...html.matchAll(/<section\b[^>]*class="[^"]*\bmaasim-original-data\b[^"]*"[^>]*>[\s\S]*?<\/section>/gi)].map(m=>m[0]).find(s=>secondary===s.includes('maasim-original-data-secondary'));
 assert.ok(block,'Taşınacak özgün hesaplama bloğu bulunamadı.');
 return block;
}
const hubFaq=[
 ['2026 yemek kartı istisnası ne kadar?','Fiilî çalışma günü başına gelir vergisi istisnası '+money(DATA_2026.publishedData.mealAllowance.incomeTaxDailyKurus)+', SGK istisnası '+money(DATA_2026.publishedData.mealAllowance.sgkDailyKurus)+' (17 Nisan 2026 itibarıyla).'],
 ['Yemek bedeli istisnası her gün uygulanır mı?','Hayır. Fiilen çalışılan günler ve işyerinde yemek verilmemesi koşulları dikkate alınır.'],
 ['İşveren BES katkısı devlet katkısına girer mi?','Hayır. İşveren tarafından ödenen katkılar devlet katkısı hesabına dahil edilmez.'],
 ['Ev ofis ödeneği otomatik olarak vergiden istisna mı?','Hayır. Şirket mülkiyetindeki ekipman, belgeli masraf ve nakit ödeme ayrı değerlendirilir.'],
 ['Esnek yan hak bütçesindeki bütün seçenekler aynı şekilde mi vergilenir?','Hayır. Hak kategorisi, ödeme şekli ve belgelendirme koşulları belirleyicidir.'],
 ['Vergi dışı yan hakların değeri nasıl ölçülür?','Çalışan erişimi, gerçek kullanım, ihtiyaç ve mahremiyet birlikte değerlendirilir.']
];
const faqMarkup=items=>'<section class="faq"><h2 id="sss">Sık sorulan sorular</h2>'+items.map(([q,a])=>'<details><summary>'+esc(q)+'</summary><p>'+esc(a)+'</p></details>').join('')+'</section>';
const faqSchema=items=>({'@type':'FAQPage',mainEntity:items.map(([name,text])=>({'@type':'Question',name,acceptedAnswer:{'@type':'Answer',text}}))});
function stripFaqSchema(html){
 return html.replace(/<script\b([^>]*type="application\/ld\+json"[^>]*)>([\s\S]*?)<\/script>/gi,(full,attrs,json)=>{
   const data=JSON.parse(json);
   const isFaq=n=>n?.['@type']==='FAQPage'||Array.isArray(n?.['@type'])&&n['@type'].includes('FAQPage');
   if(isFaq(data))return '';
   if(Array.isArray(data))return '<script'+attrs+'>'+JSON.stringify(data.filter(n=>!isFaq(n)))+'</script>';
   if(Array.isArray(data['@graph']))return '<script'+attrs+'>'+JSON.stringify({...data,'@graph':data['@graph'].filter(n=>!isFaq(n))})+'</script>';
   return full;
 });
}
function withFaqSchema(html,faq){
 return stripFaqSchema(html).replace(/<\/head>/i,'<script type="application/ld+json">'+JSON.stringify({'@context':'https://schema.org',...faqSchema(faq)})+'</script></head>');
}
function setMeta(html,title,description){
 return html.replace(/<title>[\s\S]*?<\/title>/i,'<title>'+esc(title)+' | Maaşım.net</title>').replace(/<meta\b[^>]*name="description"[^>]*>/i,'<meta name="description" content="'+esc(description)+'">').replace(/(<meta\b[^>]*(?:property="og:title"|name="twitter:title")[^>]*content=")[^"]*"/gi,'$1'+esc(title)+'"').replace(/(<meta\b[^>]*(?:property="og:description"|name="twitter:description")[^>]*content=")[^"]*"/gi,'$1'+esc(description)+'"');
}
function insertArticle(html,section){
 if(/<\/article>/i.test(html))return html.replace(/<\/article>/i,section+'</article>');
 assert.ok(/<\/main>/i.test(html),'Hedef içerik alanı yok');
 return html.replace(/<\/main>/i,section+'</main>');
}
async function buildBenefitsHub(dist,sourceHtml){
 const mealSlug='2026-yemek-karti-istisnasi';
 const template=sourceHtml.get(mealSlug);
 const hero=template.match(/<figure\b[^>]*>[\s\S]*?<\/figure>/i)?.[0];
 assert.ok(hero,'Yan hak rehberi kapak görseli eksik');
 const meal=core(mealSlug), bes=benefit('isveren-katkili-bes'), home=benefit('ev-ofis-destegi-vergi'), flex=benefit('esnek-yan-hak-butcesi');
 const sport=benefit('sirket-destekli-spor-wellness'), mental=benefit('mental-saglik-yan-haklari-burnout'), life=benefit('yasam-evresine-gore-yan-haklar');
 const all=[meal,bes,home,flex,sport,mental,life];
 const hubSources=[...sourceHtml].filter(([slug])=>!['is-degisikliginde-vergi-matrahi','100000-tl-brut-maas-neti-2026','prim-ikramiye-net-maasi-neden-dusurur'].includes(slug)).map(([,html])=>html);
 const article='<article><header><span class="tag">Yan haklar · 2026</span><h1>'+esc(hubTitle)+'</h1><p class="lead">'+esc(hubDescription)+'</p></header><section class="answer"><h2>Kısa cevap</h2><p>2026 yılında yan hakların gelir vergisi ve SGK etkisi, hakkın niteliği ve ödeme biçimine göre değişir. Yemek yardımı günlük istisnaları ile işveren BES katkısının gelir vergisi ve SGK sınırları merkezi bordro verilerinden hesaplanır; diğer hakların vergi durumu ayrı değerlendirilir.</p></section><section class="ai-quick-facts"><h2>2026 yan haklar ve vergi karşılaştırması</h2>'+benefitSummaryTable()+'</section><div class="body">'+hero+
 bodyHeading('yemek-karti','Yemek kartı ve vergi istisnaları',lowerHeadings(meal.body)+originalBlock(template,true))+
 bodyHeading('isveren-katkili-bes','İşveren katkılı BES ve SGK',besPayrollSection())+
 bodyHeading('ev-ofis-destegi','Ev ofis desteğinin vergilendirilmesi',lowerHeadings(home.body))+
 bodyHeading('esnek-yan-haklar','Esnek yan hak bütçesi ve bordro',lowerHeadings(flex.body))+
 bodyHeading('vergi-disi-yan-haklar','Vergi dışı yan haklar: finansal sağlık, mental sağlık ve yaşam evresi',
 '<h3>Finansal sağlık</h3><p>Ücret yetersizliği ücret politikasıyla ele alınmalıdır; eğitim tek başına borç sorununu çözmez. Gizli, kişiye özel borç danışmanlığı ve uzun vadeli tasarruf desteği farklı ihtiyaçlara yanıt verir. Programı maaş zammının alternatifi olarak sunmayın.</p><h3>Mental sağlık</h3><p>'+esc(mental.answer)+'</p><p>İş yükünü ve çalışan kontrolünü iyileştirin; danışmanlık verilerini yöneticilerin performans değerlendirmesinden ayrı tutun.</p><h3>Yaşam evresi</h3><p>Yaşam koşullarına göre ihtiyaçlar değişir. Seçimi çalışana bırakmak, yaş ve aile durumuna göre katı paketler tanımlamaktan daha esnek olabilir. Gereksiz kişisel veri toplamadan kullanım ve erişimi izleyin.</p><h3>Spor ve wellness</h3><p>'+esc(sport.answer)+'</p><p>Aktif kullanım ve çalışan başına gerçek maliyeti izleyin. Kaynaklarda bu destek için ayrı doğrulanmış bir vergi istisnası bulunmadığından genel bir muafiyet varsaymayın.</p>')+
 faqMarkup(hubFaq)+'<h2 id="kaynakca">Kaynaklar ve yöntem</h2>'+sourceLinks(hubSources,all)+'<p class="editorial-review">Veriler ve uygulama koşulları için <a href="/veriler/2026/">2026 bordro kaynakları</a> ve <a href="/hesaplama-metodolojisi/">hesaplama metodolojisi</a> kullanılmaktadır.</p></div></article>';
 let html=setMeta(template,hubTitle,hubDescription);
 const start=html.search(/<article\b/i),end=html.indexOf('</article>',start);
 assert.ok(start>=0&&end>start,'Hub şablonu bulunamadı');
 html=html.slice(0,start)+article+html.slice(end+'</article>'.length);
 // The meal page is only a layout source; replace inherited structured identity.
 const image=html.match(/<meta\b[^>]*property="og:image"[^>]*content="([^"]+)"/i)?.[1];
 assert.ok(image,'Hub OG kapak görseli eksik');
 html=html.replace(/<script\b[^>]*type="application\/ld\+json"[^>]*>[\s\S]*?<\/script>/gi,'');
 const url=ORIGIN+hubPath;
 const graph={'@context':'https://schema.org','@graph':[
 {'@type':'Article',headline:hubTitle,description:hubDescription,mainEntityOfPage:url,url,datePublished:benefitsHub.publishedAt,dateModified:benefitsHub.modifiedAt,inLanguage:'tr-TR',image},
 {'@type':'BreadcrumbList',itemListElement:[{'@type':'ListItem',position:1,name:'Ana Sayfa',item:ORIGIN+'/'},{'@type':'ListItem',position:2,name:'Blog',item:ORIGIN+'/blog/'},{'@type':'ListItem',position:3,name:hubTitle,item:url}]},
 faqSchema(hubFaq)]};
 html=html.replace(/<\/head>/i,'<script type="application/ld+json">'+JSON.stringify(graph)+'</script></head>');
 html=html.replaceAll(ORIGIN+sourceRoute(mealSlug),url);
 // The old sidebar and breadcrumb labels were specific to the meal guide.
 html=html.replace(/<div class="crumb">[\s\S]*?<\/div>/i,'<div class="crumb"><a href="/">Ana Sayfa</a> › <a href="/blog/">Blog</a> › '+esc(hubTitle)+'</div>');
 html=html.replace(/<aside class="sidebar">[\s\S]*?<\/aside>/i,'<aside class="sidebar"><div class="side"><h2>Bu rehberde</h2>'+[['yemek-karti','Yemek kartı'],['isveren-katkili-bes','BES'],['ev-ofis-destegi','Ev ofis'],['esnek-yan-haklar','Esnek yan haklar'],['vergi-disi-yan-haklar','Vergi dışı yan haklar']].map(([id,label])=>link('#'+id,label)).join('')+'</div><div class="side dark"><h2>Toplam ücret paketi</h2><a href="/maas-teklifi-karsilastirma/">Teklifi karşılaştır</a></div></aside>');
 html=html.replace(/<\/head>/i,'<style>.consolidated-content{scroll-margin-top:90px}.consolidated-content .table{max-width:100%}.table-scroll{overflow-x:auto;max-width:100%}</style></head>');
 await mkdir(join(dist,hubPath),{recursive:true});
 await writeFile(fileFor(dist,hubPath),html);
}
export function julyNetExplanation(rows){
 const june=rows[5],july=rows[6];
 const delta=july.netKurus-june.netKurus;
 const exemptionDelta=july.minimumWageIncomeTaxExemptionKurus-june.minimumWageIncomeTaxExemptionKurus;
 assert.ok(delta>0&&exemptionDelta===delta,'Temmuz net artışı yalnız istisna farkıyla eşleşmiyor; açıklamayı kontrol et.');
 return 'Temmuz neti Haziran’a göre '+formatTlFromKurus(delta)+' artar; hesap motorunda asgari ücret gelir vergisi istisnası aynı tutarda yükselirken diğer kesintilerin toplam etkisi değişmez.';
}
function patchScenario(html){
 html=html.replace(/<meta\b[^>]*name="description"[^>]*>/i,'<meta name="description" content="'+esc(gross100kDescription)+'">').replace(/(<meta\b[^>]*(?:property="og:description"|name="twitter:description")[^>]*content=")[^"]*"/gi,'$1'+esc(gross100kDescription)+'"');
 const text='Asgari ücret vergi istisnasındaki değişim nedeniyle net bazı aylarda yeniden artabilir.';
 assert.ok(html.includes(text),'Temmuz açıklaması bağlantı noktası yok');
 return html.replace(text,julyNetExplanation(createGross100kScenarioData().rows));
}
function expandSgdp(html){
 return html.replace(/(<body\b[^>]*>)([\s\S]*?)(<\/body>)/i,(_,open,body,close)=>{
   const pieces=body.split(/(<script\b[^>]*>[\s\S]*?<\/script>|<style\b[^>]*>[\s\S]*?<\/style>|<[^>]*>)/gi);
   let found=false;
   const output=pieces.map((part,i)=>{
     if(found||i%2||!/\bSGDP\b/.test(part))return part;
     found=true;
     if(/Sosyal Güvenlik Destek Primi\s*\(SGDP\)/.test(part))return part;
     return part.replace(/\bSGDP\b/,'Sosyal Güvenlik Destek Primi (SGDP)');
   }).join('');
   return open+output+close;
 });
}
export function rewritePrompt8Links(html){
 // Rewrite href values, preserving only explicit old deep links whose IDs are retained.
 return html.replace(/(\bhref\s*=\s*)(["'])([^"']+)\2/gi,(full,prefix,quote,raw)=>{
   if(raw.startsWith('#'))return full;
   let u;try{u=new URL(raw.replace(/&amp;/g,'&'),ORIGIN);}catch{return full;}
   if(u.origin!==ORIGIN)return full;
   const target=consolidatedRedirectFor(u.pathname);
   if(!target)return full;
   return prefix+quote+(raw.startsWith('http')?ORIGIN:'')+target+quote;
 });
}
async function walk(dir,out=[]){
 for(const entry of await readdir(dir,{withFileTypes:true})){const path=join(dir,entry.name);if(entry.isDirectory())await walk(path,out);else if(/\.(html|txt)$/.test(entry.name))out.push(path);}
 return out;
}
function updateIndex(html){
 let card='';
 const filtered=html.replace(/<a\b[^>]*class="[^"]*\bcard\b[^"]*"[^>]*>[\s\S]*?<\/a>/gi,match=>{
   const slug=match.match(/href="\/blog\/([^/]+)\/"/)?.[1];
   if(!consolidatedBlogSlugs.has(slug))return match;
   if(slug==='2026-yemek-karti-istisnasi'){
     card=match.replace('href="'+sourceRoute(slug)+'"','href="'+hubPath+'"').replace(/<h2>[\s\S]*?<\/h2>/i,'<h2>'+esc(hubTitle)+'</h2>').replace(/<p>[\s\S]*?<\/p>/i,'<p>'+esc(hubDescription)+'</p>');
   }
   return '';
 });
 assert.ok(card,'Hub blog kartı üretilemedi');
 return filtered.replace(/<(section|div)\s+class="cards"[^>]*>/i,match=>match+card);
}
export async function applyPrompt8Consolidation(dist){
 const originals=new Map();
 for(const slug of consolidatedBlogSlugs)originals.set(slug,await readFile(fileFor(dist,sourceRoute(slug)),'utf8'));
 await buildBenefitsHub(dist,originals);
 for(const [slug,target,title,secondary] of [
 ['is-degisikliginde-vergi-matrahi','/is-degisikligi-vergi-matrahi/','2026 iş değişikliği ve beyanname örnekleri',true],
 ['100000-tl-brut-maas-neti-2026','/100000-brut-maas-hesaplama/','100.000 TL Brüt Maaş Teklifi Nasıl Değerlendirilir?',false],
 ['prim-ikramiye-net-maasi-neden-dusurur','/prim-ikramiye-maas-hesaplama/','Nisan ve Haziran prim karşılaştırması',false]
 ]){
   const p=core(slug),old=originals.get(slug),file=fileFor(dist,target);
   let html=await readFile(file,'utf8');
   // Consolidated targets must explicitly remain indexable, including static scenario pages.
   if(!/<meta\b[^>]*name="robots"/i.test(html))html=html.replace(/<\/head>/i,'<meta name="robots" content="index,follow,max-image-preview:large,max-snippet:-1"></head>');
   const block=bodyHeading('birlesik-rehber',title,'<p>'+esc(p.answer)+'</p>'+originalBlock(old,secondary)+lowerHeadings(p.body)+'<h3>Kaynaklar</h3>'+sourceLinks([old],[p]));
   html=insertArticle(html,block);
   if(slug==='100000-tl-brut-maas-neti-2026')html=patchScenario(html);
   if(slug==='prim-ikramiye-net-maasi-neden-dusurur'){
     const faq=[...p.faq,['Brüt ve net prim aynı mı?','Hayır. Net prim taahhüdü için gerekli brüt tutar ayrıca çözülür.'],['Prim SGK tavanını aşarsa ne olur?','Ücret dışı primin aşan kısmı koşullarına göre takip eden en fazla iki ayın prime esas kazancına taşınabilir.'],['Prim ayı net artışı nasıl hesaplanır?','Primli ve primsiz aynı ayın net tutarlarının farkı alınır.'],['Prim ödeme ayı neden önemlidir?','Ödeme ayı kümülatif vergi matrahına geçişi değiştirebilir; yıllık fark ayrıca karşılaştırılır.']];
     html=html.replace(/<section\b[^>]*class="[^"]*\bfaq\b[^"]*"[^>]*>[\s\S]*?<\/section>/gi,'');
     html=insertArticle(html,faqMarkup(faq));
     html=withFaqSchema(html,faq);
   }
   html=html.replace(/<\/head>/i,'<link rel="stylesheet" href="/assets/blog.css"><style>.consolidated-content{margin:24px 0;scroll-margin-top:90px}.consolidated-content .table-scroll{overflow-x:auto;max-width:100%}</style></head>');
   await writeFile(file,html);
 }
 const indexPath=fileFor(dist,'/blog/');
 await writeFile(indexPath,updateIndex(await readFile(indexPath,'utf8')));
 for(const slug of consolidatedBlogSlugs)await rm(join(dist,'blog',slug),{recursive:true,force:true});
 let rewritten=0;
 for(const file of await walk(dist)){
   const old=await readFile(file,'utf8');
   let html=rewritePrompt8Links(old);
   if(file.endsWith('.txt')){
     for(const [from,to] of Object.entries({...CONSOLIDATED_REDIRECTS,...RETIRED_GUIDE_REDIRECTS}))html=html.split(ORIGIN+from).join(ORIGIN+to);
   }
   if(file.endsWith('.html')&&/(100000-brut-maas-hesaplama|prim-ikramiye-maas-hesaplama|is-degisikligi-vergi-matrahi|senaryolar|temmuz-zam-senaryosu|emekli-calisan-maas-hesaplama|isveren-maliyeti-hesaplama|asgari-ucret-isveren-maliyeti|vergi-dilimi-hesaplama)\/index\.html$/.test(file))html=expandSgdp(html);
   const scenarioSlug=file.match(/([^/]+)\/index\.html$/)?.[1];
   const description=scenarioDescriptions[scenarioSlug];
   if(description)html=html.replace(/<meta\b[^>]*name="description"[^>]*>/i,'<meta name="description" content="'+esc(description)+'">').replace(/(<meta\b[^>]*(?:property="og:description"|name="twitter:description")[^>]*content=")[^"]*"/gi,'$1'+esc(description)+'"');
   if(html!==old){await writeFile(file,html);rewritten++;}
 }
 console.log('Prompt 8 içerik birleştirme: '+consolidatedBlogSlugs.size+' eski yazı, 1 yeni yan haklar rehberi; '+rewritten+' bağlantı/metin dosyası güncellendi.');
}
