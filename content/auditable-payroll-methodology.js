import { calculatePayrollYear, solveMonthlyGrossForFixedNet, summarizePayroll, tlToKurus } from '../src/payroll-engine.js';
import { PAYROLL_PARAMETERS_2026 as P } from '../src/parameters-2026.js';
import { DATA_2026 } from '../src/data-2026.js';
import assert from 'node:assert/strict';

const esc = s => String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const money = k => (k/100).toLocaleString('tr-TR',{minimumFractionDigits:2,maximumFractionDigits:2})+' TL';
const pct = p => '%'+(p/10000).toLocaleString('tr-TR',{maximumFractionDigits:3});
const source = (url,label) => '<a href="'+esc(url)+'">'+esc(label)+'</a>';
const codeLink = (file,label=file) => source('https://github.com/zntrgt/maasimnet/blob/main/'+file,label);
const section = (id,title,body) => '<section class="audit-method-section" id="'+id+'"><h2>'+title+'</h2>'+body+'</section>';
const formula = (title,expression,explanation) => '<h3>'+title+'</h3><p class="audit-formula"><code>'+esc(expression)+'</code></p><p>'+explanation+'</p>';
const table = (headers,rows) => '<div class="audit-table-wrap" tabindex="0" role="region" aria-label="Hesaplama tablosu"><table><thead><tr>'+headers.map(h=>'<th scope="col">'+esc(h)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map(x=>'<td>'+x+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
const twelve = k => Array(12).fill(k);
const fixed = (k,options={}) => calculatePayrollYear({baseGrossKurusByMonth:twelve(k),...options});
const MONTHS = ['Ocak','Şubat','Mart','Nisan','Mayıs','Haziran','Temmuz','Ağustos','Eylül','Ekim','Kasım','Aralık'];
export function workedCases() {
  const minimum=fixed(P.minimumGrossKurus), normal=fixed(tlToKurus(100000)), high=fixed(tlToKurus(500000)), retired=fixed(tlToKurus(100000),{retired:true});
  const raise=twelve(tlToKurus(100000)); raise.fill(tlToKurus(125000),2);
  const changed=calculatePayrollYear({baseGrossKurusByMonth:raise});
  const target=tlToKurus(100000), solved=solveMonthlyGrossForFixedNet({targetNetKurus:target});
  const inverse=calculatePayrollYear({baseGrossKurusByMonth:solved});
  // Independent expectations are the same assertions as tests/payroll-engine.test.js.
  assert.ok(minimum.every(r=>r.netKurus===P.referenceMinimumNetKurus&&r.payableIncomeTaxKurus===0&&r.payableStampTaxKurus===0));
  assert.equal(normal[0].netKurus,7595303); assert.equal(normal[11].netKurus,6715680);
  assert.equal(summarizePayroll(normal).annualNetKurus,83388163);
  assert.ok(high.every(r=>r.sgkBaseKurus===29727000));
  assert.equal(retired[0].employeeUnemploymentKurus,0); assert.equal(retired[0].employerUnemploymentKurus,0); assert.equal(retired[0].employerCostKurus,12475000);
  assert.deepEqual(changed.map(r=>r.baseGrossKurus),raise);
  assert.ok(inverse.every(r=>r.netKurus===target)); assert.equal(summarizePayroll(inverse).annualNetKurus,120000000);
  const crossing=normal.findIndex(r=>r.incomeTaxRatesPpm.length>1);
  assert.ok(crossing>=0);
  return [
    {id:'vaka-asgari',title:'Asgari ücret',input:'12 ay '+money(P.minimumGrossKurus)+' sabit brüt.',expected:'Her ay '+money(P.referenceMinimumNetKurus)+' net; ödenecek gelir ve damga vergisi 0 TL.',rows:[minimum[0],minimum[11]]},
    {id:'vaka-dilim',title:'Gelir vergisi dilimi geçişi',input:'12 ay 100.000 TL sabit brüt.',expected:'Ocak neti 75.953,03 TL; Aralık neti 67.156,80 TL; yıllık net 833.881,63 TL (testte sabit beklenen değerler).',rows:[normal[0],normal[crossing],normal[11]]},
    {id:'vaka-tavan',title:'SGK tavanı üzerindeki maaş',input:'12 ay 500.000 TL sabit brüt.',expected:'Her ay SGK matrahı 297.270,00 TL (testin beklenen değeri).',rows:[high[0]]},
    {id:'vaka-emekli',title:'Emekli çalışan',input:'12 ay 100.000 TL brüt; emekli=true.',expected:'Ocakta çalışan ve işveren işsizlik primi 0 TL; işveren maliyeti 124.750,00 TL.',rows:[retired[0]]},
    {id:'vaka-zam',title:'Yıl içinde aylık brüt değişikliği',input:'Ocak–Şubat 100.000 TL; Mart–Aralık 125.000 TL.',expected:'Test, aylık brüt dizisinin aynen korunduğunu doğrular. Ay ortasında gün bazlı zam değildir.',rows:[changed[1],changed[2]]},
    {id:'vaka-netten-brute',title:'Sabit netten brüte',input:'Her ay 100.000 TL hedef net.',expected:'12 ayın her birinde tam 100.000 TL net; yıllık net 1.200.000 TL.',rows:[inverse[0],inverse[11]]}
  ];
}
const fields=[['Brüt','grossKurus'],['SGK matrahı','sgkBaseKurus'],['SGK devri','sgkCarryAppliedKurus'],['Çalışan SGK','employeeSgkKurus'],['Çalışan SGDP','employeeSgdpKurus'],['İşsizlik primi','employeeUnemploymentKurus'],['GV matrahı','incomeTaxBaseKurus'],['Kümülatif GV matrahı','cumulativeTaxBaseKurus'],['Hesaplanan GV','calculatedIncomeTaxKurus'],['GV istisnası','minimumWageIncomeTaxExemptionKurus'],['Ödenecek GV','payableIncomeTaxKurus'],['Hesaplanan DV','calculatedStampTaxKurus'],['DV istisnası','minimumWageStampTaxExemptionKurus'],['Ödenecek DV','payableStampTaxKurus'],['Toplam çalışan kesintisi','totalEmployeeDeductionsKurus'],['Net','netKurus'],['İşveren maliyeti','employerCostKurus']];
const renderCase = c => '<article id="'+c.id+'"><h3>'+c.title+'</h3><p><strong>Girdi:</strong> '+c.input+'</p><p><strong>Beklenen:</strong> '+c.expected+'</p>'+table(['Ara adım',...c.rows.map(r=>MONTHS[r.month])],[...fields.map(([label,key])=>[label,...c.rows.map(r=>money(r[key]))]),['Uygulanan GV oranları',...c.rows.map(r=>r.incomeTaxRatesPpm.map(pct).join(' / '))]])+'</article>';
const s=DATA_2026.sources;
const tariff='https://cdn.gib.gov.tr/api/gibportal-file/file/getFile?objectKey=MEVZUAT_TEBLIGLER%2FUNIVERSAL%2F2025%2F193_Teblig332.pdf';
const premiums='https://sgk.gov.tr/Content/Post/c7812ea8-5087-413f-aeb5-d3c1d153e11a/Isveren-Prim-Oranlari-2026-01-13-04-52-38';
export function parameterRows(){
  const period=DATA_2026.validity.from+' – '+DATA_2026.validity.to;
  const rows=[];
  const add=(name,value,url,label)=>rows.push([name,value,period,source(url,label)]);
  add('Brüt asgari ücret',money(P.minimumGrossKurus),s.minimumWage.url,'ÇSGB 2026 net ücret ve maliyet tablosu');
  add('Referans net asgari ücret',money(P.referenceMinimumNetKurus),s.minimumWage.url,'ÇSGB 2026 net ücret ve maliyet tablosu');
  add('SGK tavanı',money(P.sgkCeilingKurus),s.sgk.url,s.sgk.documentTitle);
  add('SGK işçi payı',pct(P.employeeRatesPpm.sgk),premiums,'SGK prim oranları');
  add('İşsizlik işçi payı',pct(P.employeeRatesPpm.unemployment),premiums,'SGK prim oranları');
  add('Emekli çalışan SGDP',pct(P.employeeRatesPpm.retiredSgdp),premiums,'SGK prim oranları');
  add('Damga vergisi',pct(P.stampTaxRatePpm),s.stampTax.url,s.stampTax.documentTitle);
  const employerLabels={manufacturing:'İmalat',other:'Diğer sektör',none:'İndirimsiz',unemployment:'İşveren işsizlik',retiredSgdp:'İşveren SGDP'};
  for(const [key,label] of Object.entries(employerLabels))add(label,pct(P.employerRatesPpm[key]),key==='retiredSgdp'?premiums:s.minimumWage.url,key==='retiredSgdp'?'SGK prim oranları':'ÇSGB 2026 maliyet tablosu');
  for(const degree of [1,2,3])add(degree+'. derece engellilik indirimi',money(P.disabilityDeductionKurus[degree]),tariff,'332 Seri No.lu GVK Genel Tebliği');
  P.incomeTaxBrackets.forEach((b,i)=>add('GV dilimi '+(i+1)+' üst sınır / oran',(Number.isFinite(b.upToKurus)?money(b.upToKurus):'Sınırsız')+' / '+pct(b.ratePpm),tariff,'332 Seri No.lu GVK Genel Tebliği'));
  add('Asgari ücret GV ve DV istisnası','Aylık hesaplanır',s.minimumWageTaxExemption.url,s.minimumWageTaxExemption.documentTitle);
  return rows;
}
export function renderMethodology(audit) {
  const steps= [
    formula('1. Brüt ücret ve SGK matrahı','B = temel brüt + ek brüt; S = min(B, tavan) + uygulanan devir','Ek brütün tavanı aşan kısmı, temel brüt pozitifse kullanılabilir boşluk kadar sonraki iki ayın SGK matrahına taşınabilir. Takvim yılı dışına devir yoktur; motor alt matrah sınırı uygulamaz.'),
    formula('2. SGK işçi payı / SGDP','SGK = round(S × çalışan oranı)','Normal çalışan oranı '+pct(P.employeeRatesPpm.sgk)+'; emekli çalışanda SGK yerine '+pct(P.employeeRatesPpm.retiredSgdp)+' SGDP hesaplanır.'),
    formula('3. İşsizlik sigortası işçi payı','İS = emekli ? 0 : round(S × işsizlik oranı)','Normal çalışan için '+pct(P.employeeRatesPpm.unemployment)+'; emekli çalışan için sıfır.'),
    formula('4. Gelir vergisi matrahı','M = max(0, B − SGK/SGDP − İS − engellilik indirimi)','Matrah sıfırın altına düşmez.'),
    formula('5. Kümülatif matrah ve dilim geçişi','K = K_önceki + M; GV_hesaplanan = round(Σ(dilimdeki matrah × dilim oranı))','Ocakta kümülatif matrah sıfırdan başlar. Ayın matrahı kalan dilim boşluklarına bölünür; tüm tutar tek bir oranla çarpılmaz. Dilimlerin vergileri yuvarlanmadan toplanır, toplam bir kez yuvarlanır.'),
    formula('6. Asgari ücret gelir vergisi istisnası','A = asgari brüt − round(asgari brüt × SGK oranı) − round(asgari brüt × İS oranı); KA = KA_önceki + A; GV = max(0, GV_hesaplanan − progresifVergi(KA,A))','Asgari ücret için ayrı kümülatif matrah kullanılır; standart çalışan prim oranları emekli senaryosunda da istisnanın hesabında değişmez.'),
    formula('7. Damga vergisi ve istisnası','DV = max(0, round(B × DV oranı) − round(asgari brüt × DV oranı))','Hesaplanan vergi ve istisna ayrı ayrı en yakın kuruşa yuvarlanır.'),
    formula('8. Net maaş','Net = B − SGK/SGDP − İS − GV − DV','Kuruş cinsinden kesintiler çıkarılır; ayrıca net tutar yuvarlanmaz.')
  ].join('');
  return '<div data-auditable-methodology="v1"><p>Bu bölümler standart 2026 bordro motorunun davranışını açıklar. Kaynak kod: '+codeLink('src/payroll-engine.js')+'; parametreler: '+codeLink('src/parameters-2026.js')+' ve '+codeLink('src/data-2026.js')+'.</p>'+
    '<nav aria-label="Metodoloji bölümleri"><ul>'+[['net-maas-formulu','Net maaş formülü'],['netten-brute','Netten brüte'],['yuvarlama','Yuvarlama'],['cozumlu-testler','Çözümlü test vakaları'],['test-raporu','Açık test raporu'],['parametre-tablosu','Parametre tablosu'],['isveren-maliyeti','İşveren maliyeti'],['diger-hesaplayicilar','Diğer hesaplayıcılar'],['degisiklik-gecmisi','Değişiklik geçmişi']].map(([id,label])=>'<li><a href="#'+id+'">'+label+'</a></li>').join('')+'</ul></nav>'+
    section('net-maas-formulu','Net maaş formülü, adım adım','<p>Tutarlar kuruş, oranlar milyonda bir (ppm) biriminde işlenir. Formüllerde round en yakın kuruşu ifade eder; oran çarpımları kodda 1.000.000’a bölünür.</p>'+steps)+
    section('netten-brute','Netten brüte nasıl çevrilir','<p>solveMonthlyGrossForFixedNet her ayı önceki ayların çözülmüş brütleriyle birlikte hesaplar. Alt sınır 0 kuruş, başlangıç üst sınırı max(hedef net × 3, brüt asgari ücret). Üst sınır yetersizse iki katına çıkarılır; genişletme sırasında 100.000.000.000 kuruş sınırı kullanılır (başlangıç üst sınırına ayrıca bu sınır uygulanmaz).</p><p>İkili aramada orta nokta aşağı yuvarlanır; aday net hedefin altındaysa alt sınır, üzerindeyse üst sınır bir kuruş kaydırılır. Tam eşleşmede (0 kuruş fark) durur; yoksa aralık tükendiğinde denenen en yakın aday döner. Eşit farkta daha düşük denenmiş brüt tercih edilir; tam eşleşme bulunduğunda arama sona erer. Sabit maksimum iterasyon sayısı veya ayrı tolerans parametresi tanımlı değildir. Sıfır hedef 12 sıfır brüt döndürür.</p>')+
    section('yuvarlama','Yuvarlama kuralları',table(['Adım','Kural'],[['TL girdisi','Math.round(TL × 100)'],['SGK / SGDP, işsizlik, damga vergisi ve damga istisnası','Math.round: en yakın kuruş; yarım kuruş yukarı'],['Artan oranlı gelir vergisi ve GV istisnası','Dilimlerin yuvarlanmamış vergileri toplanır; toplam en yakın kuruşa yuvarlanır. Yardımcı fonksiyonda açıkça seçilen floor modu aşağı yuvarlar; standart bordro bunu kullanmaz.'],['Net ve yıllık toplam','Tamsayı kuruşların çıkarılması/toplanması; ek yuvarlama yok'],['Aylık ortalamalar','Yıllık toplam / ay sayısı, Math.round'],['İkili arama orta noktası','Math.floor: aşağı, tam kuruşa']]))+
    section('cozumlu-testler','Çözümlü test vakaları','<p>Girdiler ve sabit beklenen sonuçlar '+codeLink('tests/payroll-engine.test.js')+' dosyasından gelir. Ara kalemler build sırasında aynı motorla üretilir; testin doğrudan doğrulamadığı ara kalemler bağımsız beklenen sonuç olarak sunulmaz. Varsayılan: normal çalışan, engellilik indirimi yok, diğer sektör işveren oranı, ek ödeme yok. Ay ortasında gün bazlı zam bu motorun kapsamında değildir.</p>'+workedCases().map(renderCase).join(''))+
    section('test-raporu','Açık bordro test raporu','<p><strong>'+audit.passed+'/'+audit.total+' sınır testi geçti.</strong> Son kayıtlı başarılı test: <time data-payroll-audit-run datetime="'+esc(audit.executedAt)+'">'+esc(audit.executedAt)+'</time>. Hesaplama yılı '+audit.calculationYear+'; hassasiyet kuruş düzeyinde. Build sırasında denetim yeniden çalışır; kayıt tarihi ancak ayrı test kaydı güncellendiğinde değişir.</p>'+audit.cases.map(c=>'<article><h3>'+esc(c.title)+'</h3><p>'+esc(c.category)+' · '+(c.status==='passed'?'GEÇTİ':'BAŞARISIZ')+' · <code>'+esc(c.id)+'</code></p><ul>'+c.details.map(d=>'<li>'+esc(d)+'</li>').join('')+'</ul></article>').join('')+'<p>Denetim kodu: '+codeLink('src/payroll-audit.js')+'; '+codeLink('tests/payroll-audit.test.js')+'. Kapsam standart 4/a bordro sınırlarıdır; eksik gün, ay ortasında işe giriş/çıkış, özel Ar-Ge/teknopark rejimleri, serbest bölge, yabancı çalışan ve haciz bu raporun kapsamı dışındadır.</p>')+
    section('parametre-tablosu','Parametre tablosu',table(['Parametre','Değer','Yürürlük','Kaynak'],parameterRows()))+
    section('isveren-maliyeti','İşveren maliyeti',formula('İşveren primleri','Maliyet = B + round(S × işveren SGK/SGDP oranı) + işveren işsizlik primi','Normal çalışan için işveren işsizlik primi round(S × işveren işsizlik oranı); emeklilerde sıfır. Oranlar parametre tablosundadır.'))+
    section('diger-hesaplayicilar','Diğer hesaplayıcıların kapsamı','<p>Yukarıdaki formüller yalnızca standart 2026 bordro motoru içindir. Diğer hesaplayıcıların kapsamı ve formülleri kendi sayfalarında ve ayrı hesap motorlarında açıklanır; bu standart bordro testleri onların doğruluğunun kanıtı değildir.</p>')+
    section('degisiklik-gecmisi','Değişiklik geçmişi',renderChangeHistory())+'</div>';
}

export function renderChangeHistory() {
  const commit = sha => source('https://github.com/zntrgt/maasimnet/commit/'+sha,sha.slice(0,7));
  const rows = [
    ['05.12.2026','2027 maaş tahminlerinin, resmî bordro parametreleri kesinleştikçe gerçek verilere dayalı hesaplamaya geçebilmesi sağlandı.','2027 maaş hesaplama, 2027 veri merkezi',commit('e315ed86ffc3f30e8b5ceaca5163320c1616634e')],
    ['05.12.2026','Hesaplama testlerinin son başarılı çalışma tarihi görünür hale getirildi. Siteye yapılan ilgisiz güncellemeler artık bu tarihi değiştirmiyor.','Test raporu, kaynak bilgileri',commit('3b169a2b17c3e447072019b9b07562130fd37d25')],
    ['04.12.2026','2027 maaş tahminlerinde asgari ücret varsayımı değiştirildiğinde SGK tavanı da otomatik olarak güncellenmeye başladı.','2027 maaş hesaplama',commit('0dec02d8b37eb889e4b3a28d659d0653a658ffa5')],
    ['04.12.2026','SGK tavanını aşan prim ve ikramiyelerin takip eden iki ayın prim matrahına etkisi düzeltildi. Önceki hesaplamalarda devredilmesi gereken prim matrahı dikkate alınmadığı için bu aylarda kesintiler eksik, net maaş ise olduğundan yüksek görünebiliyordu. Etkilenen kullanıcıların yeniden hesaplanan aylık net maaşı ve yıllık net geliri düşebilir. İkramiye dahil toplam brüt kazancı SGK tavanını aşmayan ve önceki aylardan devreden prim matrahı bulunmayan hesaplamalar ile ikramiyeyi takip eden iki ayda da brüt maaşı SGK tavanına ulaşan veya tavanı aşan çalışanların hesaplamaları bu düzeltmeden etkilenmez.','Maaş hesaplama, prim ve ikramiye hesaplama',commit('0dec02d8b37eb889e4b3a28d659d0653a658ffa5')],
    ['10.10.2026','Emekli çalışanlar, kendilerine uygulanan SGDP kesintileriyle brütten nete ve netten brüte maaşlarını hesaplayabilir hale geldi.','Emekli çalışan maaş hesaplama',commit('90040732804bb4d5dc322a404a09030f0d4d00f2')],
    ['29.07.2026','Maaş hesaplamaları standartlaştırıldı. Aylık ve yıllık net maaş sonuçlarının birbiriyle tutarlılığı otomatik testlerle kontrol edilmeye başlandı.','Maaş hesaplama, maaş senaryoları',commit('be94dedc0980dea54e6aec4112b6a5e22c375621')]
  ];
  const note = '<p><strong>Düzeltme notu (4 Aralık 2026):</strong> 2026 yılı aylık SGK tavanı '+esc(money(P.sgkCeilingKurus))+' olarak uygulanır. 4 Aralık 2026 öncesinde, prim veya ikramiye dahil aylık toplam brüt kazancınız bu eşiği aştıysa ve takip eden iki aydan en az birinde ücretiniz SGK tavanında boşluk bırakıyorsa hesabınızı yeniden yapmanızı öneririz. Önceki hesaplamalarda takip eden iki ayda kullanılabilir SGK matrahı boşluğuna devredilmesi gereken prim matrahı dikkate alınmıyordu. Bu nedenle etkilenen aylarda net maaşınız olduğundan yüksek görünmüş olabilir; düzeltilmiş net tutarınız daha düşük olabilir. İkramiye dahil toplam brüt kazancı tavanı aşmayan ve önceki aylardan devreden prim matrahı bulunmayan hesaplamalar bu düzeltmeden etkilenmez. Aynı şekilde, ikramiyeyi takip eden iki ayda da brüt maaşı zaten SGK tavanına eşit veya tavanın üzerinde olan çalışanlar etkilenmez; prim devri için boşluk kalmaz.</p>';
  return '<p>Tarihler ilgili Git değişikliklerinin tarihleridir; canlı yayın tarihi değildir.</p>'+table(['Tarih','Kullanıcı için ne değişti?','Etkilenen sayfalar','Git kanıtı'],rows)+note;
}
