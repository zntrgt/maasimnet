import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { DATA_2026 } from '../src/data-2026.js';
import { DATA_2027, ESTIMATE_PRESETS_2027, PARAMETERS_2027, parameterStatus2027, PAYROLL_RULE_REVIEW_2027 } from '../src/data-2027.js';
const site = 'https://maasim.net';
const date = DATA_2027.checkedAt;
const ydo = DATA_2027.revaluation;
const money = kurus => (kurus / 100).toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' TL';
const pct = (ydo.valueBps / 100).toLocaleString('tr-TR');
const linkYdo = `<a href="${ydo.sourceUrl}">24 Kasım 2026 · ${ydo.sourceTitle}</a>`;
const source = (key, label) => `<a href="${DATA_2026.sources[key].url}">${label}</a>`;

const esc = v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function parameterTable(records) {
  return '<div style="overflow-x:auto"><table class="table"><thead><tr><th>Parametre</th><th>Değer</th><th>Durum</th><th>Geçerlilik</th><th>Kaynak</th><th>Son kontrol</th></tr></thead><tbody>'+records.map(p=>'<tr><th scope="row">'+esc(p.label)+'</th><td>'+(p.value===null?'Açıklanmadı':p.unit==='kurus'?money(p.value):'%'+(p.value/(p.unit==='bps'?100:10000)).toLocaleString('tr-TR'))+'</td><td>'+({aciklandi:'Resmî',duyuruldu:'Açıklandı, Resmî Gazete bekleniyor',bekleniyor:'Bekleniyor',tahmin:'Tahmini'}[p.status])+'</td><td>'+esc(p.effective_from||'—')+'</td><td>'+(p.source_url?'<a href="'+esc(p.source_url)+'">'+esc(p.source_name)+'</a> · '+esc(p.source_date||'Tarih kayıtlı değil'):'—')+'</td><td>'+esc(p.last_checked||'—')+'</td></tr>').join('')+'</tbody></table></div>';
}
export function parameterCsv(records=PARAMETERS_2027) {
  const fields=['key','label','value','unit','status','effective_from','source_name','source_url','source_date','last_checked'];
  const cell=v=>'"'+String(v??'').replace(/"/g,'""')+'"';
  return '\uFEFF'+[fields.join(','),...records.map(p=>fields.map(k=>cell(p[k])).join(','))].join('\r\n')+'\r\n';
}
function records2026(){
 const d=DATA_2026,p=d.payroll;
 const row=(key,label,value,unit,sourceKey,effective=d.validity.from)=>{const s=d.sources[sourceKey];return {key,label,value,unit,status:'aciklandi',effective_from:effective,source_name:s.institution,source_url:s.url,source_date:s.publishedAt||null,last_checked:s.reviewedAt||d.checkedAt};};
 return [
 row('asgari_ucret_brut','Brüt asgari ücret',p.minimumGrossKurus,'kurus','minimumWage'),
 row('asgari_ucret_net','Net asgari ücret',p.referenceMinimumNetKurus,'kurus','minimumWage'),
 row('sgk_taban','Aylık SGK tabanı',p.minimumGrossKurus,'kurus','sgk'),
 row('sgk_tavan','Aylık SGK tavanı',p.sgkCeilingKurus,'kurus','sgk'),
 ...p.incomeTaxBrackets.filter(b=>Number.isFinite(b.upToKurus)).map((b,i)=>row('gv_esik_'+(i+1),'Ücret gelir vergisi '+(i+1)+'. dilim üst sınırı',b.upToKurus,'kurus','incomeTax')),
 row('damga_vergisi','Damga vergisi oranı',p.stampTaxRatePpm,'ppm','stampTax'),
 row('sgk_isci','SGK çalışan oranı',p.employeeRatesPpm.sgk,'ppm','sgk'),
 ...['manufacturing','other','none'].map((k,i)=>row('sgk_isveren_'+k,'SGK işveren oranı ('+['imalat, indirimli','diğer, indirimli','indirimsiz'][i]+')',p.employerRatesPpm[k],'ppm','sgk')),
 row('issizlik_isci','İşsizlik sigortası çalışan oranı',p.employeeRatesPpm.unemployment,'ppm','minimumWage'),
 row('issizlik_isveren','İşsizlik sigortası işveren oranı',p.employerRatesPpm.unemployment,'ppm','minimumWage'),
 row('kidem_1','Ocak–Haziran kıdem tavanı',d.publishedData.severanceCeiling.firstHalfKurus,'kurus','severanceVerification'),
 row('kidem_2','Temmuz–Aralık kıdem tavanı',d.publishedData.severanceCeiling.secondHalfKurus,'kurus','severanceVerification','2026-07-01')];
}

function page(path, title, description, body, type) {
  const url = site + path;
  const crumbs = [{ '@type':'ListItem', position:1, name:'Ana Sayfa', item:site+'/' }];
  if (path !== '/veriler/') crumbs.push({ '@type':'ListItem', position:2, name:'Veri Merkezi', item:site+'/veriler/' });
  crumbs.push({ '@type':'ListItem', position:crumbs.length+1, name:title, item:url });
  const graph = { '@context':'https://schema.org', '@graph':[
    { '@type':type, '@id':url+'#page', url, name:title, description, datePublished:date, dateModified:date },
    { '@type':'BreadcrumbList', itemListElement:crumbs }
  ] };
  return `<!doctype html><html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title} | Maaşım.net</title><meta name="description" content="${description}"><meta name="robots" content="index,follow"><link rel="canonical" href="${url}"><link rel="stylesheet" href="/assets/p0-content.css"><script type="application/ld+json">${JSON.stringify(graph)}</script></head><body><main class="shell"><p class="crumb"><a href="/">Ana Sayfa</a> / <a href="/veriler/">Veri Merkezi</a></p><h1>${title}</h1><article class="content">${body}<p>Son güncelleme: 25 Kasım 2026</p></article></main></body></html>`;
}
export async function addAnnualDataHub(dist) {
  const p = DATA_2026.payroll;
  const hub = page('/veriler/', 'Resmî Maaş, Vergi ve SGK Verileri',
    'Türkiye’de maaş hesaplamasında kullanılan asgari ücret, gelir vergisi dilimleri, SGK ve kıdem tazminatı tavanlarına ait yıllık verileri ve kaynaklarını incele.',
    `<p class="lead">2026 yılında brüt asgari ücret ${money(p.minimumGrossKurus)}, net asgari ücret ${money(p.referenceMinimumNetKurus)}, aylık SGK tavanı ${money(p.sgkCeilingKurus)}. Kaynak: ${source('minimumWage','ÇSGB (23.12.2025)')} ve ${source('sgk','SGK (14.01.2026)')}.</p>
<h2>Yıllara göre bordro verileri</h2><div class="data-grid"><section class="data-card"><h3><a href="/veriler/2027/">2027 bordro verileri ve açıklanma durumu</a></h3><p>2026 yılı için ilan edilen yeniden değerleme oranı %${pct}. 2027 parametrelerinin güncel durumunu aşağıdaki kayıtlar gösterir.</p></section><section class="data-card"><h3><a href="/veriler/2026/">2026 resmî bordro verileri</a></h3><p>Asgari ücret, gelir vergisi, SGK ve ilgili istisnaları kaynaklarıyla incele.</p></section></div>
<h2>Veriler nasıl güncelleniyor?</h2><p>Her yıl ayrı URL’de saklanır. Yeni parametreler ilgili resmî belgeye dayanarak kaydedilir; açıklanmamış değerler kesin veri sayılmaz. <a href="/kaynak-politikasi/">Kaynak politikası</a>, <a href="/hesaplama-metodolojisi/">hesaplama metodolojisi</a> ve <a href="/test-raporu/">test raporu</a> üzerinden yöntemi kontrol edebilirsin.</p><p><a href="/">Brütten nete maaşını hesapla</a> veya <a href="/2027-maas-hesaplama/">2027 maaş senaryolarını karşılaştır</a>.</p>`, 'CollectionPage');
  const middle = ESTIMATE_PRESETS_2027.middle;
  const status=parameterStatus2027();
  const year = page('/veriler/2027/', '2027 Maaş ve Bordro Verileri',
    '2027 asgari ücret, SGK tavanı ve gelir vergisi dilimlerinin açıklanma durumunu takip et; resmî yeniden değerleme oranını ve tahmin yöntemini kaynaklarıyla incele.',
    `<p class="lead">24 Kasım 2026 tarihinde 2026 yılı yeniden değerleme oranı %${pct} olarak ilan edildi; 2027 parametrelerinin güncel durumunu aşağıdaki kayıtlar gösterir. Kaynak: ${linkYdo}.</p><h2>2027 parametrelerinin açıklanma durumu</h2><p>Resmî olarak açıklanan: ${status.announced}/${status.total} parametre (son kontrol: ${date}).${status.provisional?' Duyurulan: '+status.provisional+' parametre — Açıklandı, Resmî Gazete bekleniyor. Resmî Gazete’de yayımlanınca kesinleşecek.':''}</p>${parameterTable(PARAMETERS_2027)}${status.full?'<h2>Doğrulanmış bordro kuralları</h2><p>'+esc(status.text)+'</p><p>Gelir vergisi oranları: '+PAYROLL_RULE_REVIEW_2027.tax_rates_ppm.map(v=>'%'+(v/10000)).join(', ')+'</p><ul>'+[['tax_rate_source_url','Vergi oranları'],['income_exemption_source_url','Gelir vergisi istisnası'],['stamp_exemption_source_url','Damga vergisi istisnası'],['standard_full_month_source_url','Standart bordro kapsamı']].map(([key,label])=>'<li><a href="'+esc(PAYROLL_RULE_REVIEW_2027[key])+'">'+label+'</a></li>').join('')+'</ul>':''}<p><a href="/veriler/2027/parametreler.csv" download>Parametreleri CSV olarak indir</a></p>
<h2>YDO ile 2027 vergi dilimi senaryosu [TAHMİN]</h2><p>2026 ücret tarifesindeki üst sınırları 1,2783 ile çarparak, yuvarlama veya olası mevzuat değişikliği olmadan aşağıdaki senaryoyu elde ediyoruz. Bunlar resmî 2027 dilimleri değildir. 2026 baz değerleri: ${source('incomeTax','GİB, 332 Seri No.lu Tebliğ (31.12.2025)')}.</p><table class="table"><thead><tr><th scope="col">Vergi oranı (2026)</th><th scope="col">2026 üst sınırı</th><th scope="col">2027 tahmini üst sınır</th></tr></thead><tbody>${(status.tax?p.incomeTaxBrackets.filter(b=>Number.isFinite(b.upToKurus)).map(b=>Math.round(b.upToKurus*1.2783/100)):middle.brackets).map((v,i)=>`<tr><th scope="row">%${p.incomeTaxBrackets[i].ratePpm/10000}</th><td>${money(p.incomeTaxBrackets[i].upToKurus)}</td><td>${money(v*100)}</td></tr>`).join('')}</tbody></table><p>Asgari ücret artışı YDO’dan bağımsızdır. <a href="/2027-maas-hesaplama/">2027 maaş tahmin aracında</a> kendi varsayımlarını değiştir.</p><p><a href="/veriler/">Tüm yılların verileri</a> · <a href="/veriler/2026/">2026 resmî bordro verileri</a> · <a href="/hesaplama-metodolojisi/">Hesaplama metodolojisi</a></p>`, 'WebPage');
  for (const [path,html] of [['veriler',hub],['veriler/2027',year]]) {
    await mkdir(join(dist,path),{recursive:true});
    await writeFile(join(dist,path,'index.html'),html,'utf8');
  }
  await writeFile(join(dist,'veriler','2027','parametreler.csv'),parameterCsv(),'utf8');
  const oldPath = join(dist,'veriler','2026','index.html');
  const old = await readFile(oldPath,'utf8');
  await writeFile(oldPath,old.replace('</main>','<section><h2>2026 parametre bazında kaynaklar</h2>'+parameterTable(records2026())+'</section><p><a href="/veriler/">Tüm yılların bordro verileri</a> · <a href="/veriler/2027/">2027 verilerinin açıklanma durumu</a></p></main>'),'utf8');
  const llmsPath = join(dist,'llms.txt');
  const llms = await readFile(llmsPath,'utf8');
  await writeFile(llmsPath,llms.trimEnd()+'\n- https://maasim.net/veriler/ — Yıllık bordro veri merkezi.\n- https://maasim.net/veriler/2027/ — Resmî açıklanma durumu; tahminler ayrı etiketlidir.\n','utf8');
}
