import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {guides,tools,salaries,salaryPath} from '../content/decision-pages.js';
import {KADEMELI_EMEKLILIK as agenda} from '../content/kademeli-emeklilik.js';
import {DATA_2026 as data} from '../src/data-2026.js';
import {EMADDER_PROPOSAL} from '../src/retirement-engine.js';
import {months,bonusComparison} from '../src/annual-planning.js';
import {calculatePayrollYear,summarizePayroll} from '../src/payroll-engine.js';
import {decisionExample} from '../content/decision-examples.js';
import {forms} from './decision-forms.js';
import {style} from './add-planning-tools.js';
import {SALARY_EDITORIAL,SALARY_FAQ} from '../content/salary-editorial.js';

const fmt=k=>(k/100).toLocaleString('tr-TR',{minimumFractionDigits:2,maximumFractionDigits:2});
const whole=n=>n.toLocaleString('tr-TR');
const link=(key,text)=>`<a href="/${key}/">${text||tools[key]||guides[key]}</a>`;
const links=keys=>keys.map(k=>link(k)).join(' · ');
const neighborSalaryLinks=n=>{const l=[...salaries,100000].sort((a,b)=>a-b),i=l.indexOf(n);return [l[i-1],l[i+1]].filter(Boolean).map(m=>link(salaryPath(m),whole(m)+' TL brüt')).join(' · ')+' · '+link('hesaplama-araclari','Tüm maaş seviyeleri');};
const salaryLinks=[...salaries,100000].sort((a,b)=>a-b).map(n=>link(salaryPath(n),whole(n)+' TL')).join(' · ');
const table=(caption,cols,rows)=>`<div class="decision-scroll" role="region" aria-label="${caption}" tabindex="0"><table><caption>${caption}</caption><thead><tr>${cols.map(c=>`<th scope="col">${c}</th>`).join('')}</tr></thead><tbody>${rows.map(([k,...v])=>`<tr><th scope="row">${k}</th>${v.map(x=>`<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
const budgetNote='Gider ve birikim yıllık oranlardan aylık bileşik olarak hesaplanır. Her ay önce getiri, sonra gelir ve gider işlenir. Gelir sabit kalır. Kısmi ay yukarı yuvarlanır. Karşılanamayan giderler borç faizi olmadan ayrı toplanır. Yalnız kullanılabilir birikimi girin.';
const conditions='9 Eylül 1999 – 30 Nisan 2008 arasında ilk kez sigortalı olan standart 4/a çalışanları için kadınlarda 58, erkeklerde 60 yaş aranır. Bu yaşlara ek olarak 7.000 gün veya 25 yıl sigortalılık ve 4.500 gün gerekir.';
const warning='EMADDER bir dernek önerisidir. Önerilen tarihler kesinleşmiş hak doğurmaz. Karma hizmet, borçlanma ve özel koşullarda SGK kaydınızı doğrulayın.';
const guideTable=table('İlk girişe göre 4/a kuralları ve dernek önerisi',['Giriş','Yürürlükteki yaş kadın / erkek','Öneri yaşı kadın / erkek','Öneri günü'],EMADDER_PROPOSAL.map(r=>[r.fromYear===1999?'09.09.1999–2000':r.fromYear===2008?'01.01–30.04.2008':r.fromYear,'58 / 60',r.women+' / '+r.men,whole(r.days)]));
import { benefitCopy } from './benefit-forms.js';
import { TOOL_EDITORIAL } from '../content/tool-editorial.js';
const details={
 ...benefitCopy,
 'prim-net-hesaplama':[
 'Aynı brüt primi iki farklı ayda alırsanız ödeme ayı ve yıl toplamı nasıl değişir? İki seçenek de primsiz 2026 bordrosuyla ayrı ayrı karşılaştırılır.',
 'Ödeme ayı neden önemli?', 'Sabit brüt, 12 tam ay, tek işveren ve sıfır başlangıç matrahı kullanılır. İki prim birlikte ödenmez. Gelir vergisi dilimi sonraki ayların netini de değiştirebilir.',
 'Tavan aşılırsa ne olur?', 'Ücret dışı primin aşan kısmı en fazla sonraki iki ayın kullanılabilir SGK boşluğuna taşınır. Yıl dışı etkiler dahil değildir. 250.000 TL ücret ve 100.000 TL primde ilk ay 52.730 TL taşınacak tutar oluşur.'],
 'bes-hesaplama':[
 'BES ve otomatik katılım için bu yılki ödemelerinizi ve kalan aylardaki katkı paylarınızı girerek 2026 devlet katkısını iki ayrı limit üzerinden hesaplayın.',
 'İki sistemin limiti ortak mı?', 'Hayır. Uygun kişisel katkılar her sistemde ayrı izlenir. Örneğin yıl boyunca ayda 5.000 TL BES ve 2.000 TL OKS ödemesi, diğer katkılar yoksa 12.000 TL ve 4.800 TL tutarında devlet katkısına karşılık gelir.',
 'Ekrandaki tutarı bugün çekebilir miyim?', 'Bu tutar devlet katkısı hesabıdır. Çıkışta ödenecek tutar hak ediş, birikim değeri ve sözleşme koşullarına bağlıdır. İşveren ödemeleri ve stopaj hesaba katılmaz.'],
 'giydirilmis-brut-ucret-hesaplama':[
 'Son brüt ücrete düzenli yemek, yol ve ölçülebilir diğer menfaatleri ekleyin. Son 12 aydaki düzenli primlerin aylık payını ayrıca görün.',
 'Hangi ödemeleri eklemeliyim?', 'Düzenli ve para ile ölçülebilir menfaatleri bir kez girin. Tek seferlik ödemeleri dışarıda bırakın. Bu model yıllık düzenli toplamı 12’ye böler. Değişken ve eksik dönemlerde bordro dökümünü kontrol edin.',
 'Tavan uygulanıyor mu?', 'Bu araç tavan öncesi ücreti gösterir. 60.000 TL brüt, 3.000 TL yemek, 2.000 TL yol ve yıllık 60.000 TL düzenli primle sonuç 70.000 TL olur. Fesih tarihindeki sınırı kıdem aracında kontrol edin.'],
 'emeklilige-kadar-param-yeter-mi':[
 'Emekliliğe kadar birikiminizin kaç ay dayanacağını, ilk finansman açığını ve bugün gereken ek tutarı gider artışı ve net getiri varsayımlarıyla inceleyin.',
 'Hesap nasıl ilerliyor?',budgetNote,
 'Emeklilik tarihini nasıl seçmeliyim?', 'SGK şartlarının tamamlandığı gün ile ilk aylığın hesabınıza geçtiği gün farklı olabilir. Bütçede beklediğiniz ilk ödeme tarihini kullanın. Aylık 15.000 TL açık ve 73.170,26 TL kaynakla sıfır getiri ve enflasyonda ilk açık beşinci ayda oluşur.'],
 'emekli-olmak-mi-calismak-mi':[
 'Bugün emekli olmak ile bir süre daha çalışıp ayrılmak arasındaki net ücret, emekli aylığı ve kıdem farkını aynı zaman aralığında karşılaştırın.',
 'İki seçenek nasıl hesaplanır?', 'İlk seçenekte bugünkü kıdem ile tüm dönem boyunca emekli aylığı ve varsa emeklilik sonrası ücret toplanır. İkinci seçenekte bekleme aylarında mevcut ücret, sonra aynı aylık ve ek ücret kullanılır. İkinci kıdem tutarı yalnız erteleme sonunda eklenir.',
 'Hangi ödemeleri girmeliyim?', 'Yalnız hak kazanacağınızı doğruladığınız net tutarları girin. Emeklilikte çalışma geliri yoksa sıfır yazın. Dönem sonu dahil nominal nakit toplamları karşılaştırılır. Zam, aylık bağlama katsayısı, getiri ve vergiler ayrıca hesaplanmaz.'],
 'kademeli-emeklilik-maliyeti':[
 '4/a giriş tarihiniz ve prim günlerinizle bugünden emeklilik koşullarına kadar olan bütçe ihtiyacını SGK kuralları ve EMADDER varsayımı için ayrı görün.',
 'Prim ödemeyi bırakırsam ne olur?', 'Yıllık gün alanını sıfır bırakın. Bir yol için gün eksikse o yolun tarihi hesaplanamayabilir. Çalışmaya devam edecekseniz prim hızını ve elde edeceğiniz düzenli geliri birlikte güncelleyin. '+warning,
 'Finansman ihtiyacı nasıl hesaplanır?',budgetNote],
 '1999-sonrasi-emeklilik-sartlari':[
 '8 Eylül 1999, 9 Eylül 1999 ve 1 Mayıs 2008 tarihleri 4/a emeklilik koşullarını nasıl değiştirir? İlk uzun vadeli sigorta kaydınıza göre dönemi belirleyin.',
 'EYT ile sonraki girişler arasındaki sınır nedir?', '8 Eylül 1999 ve öncesindeki girişlerde 7438 kapsamına giren tam emeklilik yollarında yaş şartı kaldırılmıştır. Diğer süre ve prim koşulları sürer. '+conditions,
 '1 Mayıs 2008 ve sonrasında hangi tarih önemli?', 'Normal 4/a yolunda 7.200 günün tamamlandığı tarih yaş şartını etkiler. Örneğin 2035 sonuna kadar tamamlanan 7.200 gün için genel yaş kadınlarda 58, erkeklerde 60’tır. Kısmi emeklilik ayrı değerlendirilir.'],
 '2000-2008-emeklilik-tablosu':[
 '2000 ile 2008 arasındaki giriş yıllarını karşılaştırın. Mevcut 4/a yaş şartını ve EMADDER önerisindeki varsayımsal yaş ile günleri ayrı sütunlarda okuyun.',
 'Tablodaki günler zorunlu mu?',conditions+' Öneri günü sütunu yalnızca dernek modeline aittir.',
 '2008 girişlerinin tamamı dahil mi?', 'Hayır. 30 Nisan 2008 bu tablonun son günüdür. 1 Mayıs ve sonrasındaki girişleri genel emeklilik hesaplayıcısında inceleyin. '+warning],
 'primim-doldu-yasimi-bekliyorum':[
 'Prim gününüzü doldurduysanız sigortalılık süresini, yaş koşulunu ve geliriniz kesilirse oluşacak bütçe açığını işten ayrılmadan önce birlikte değerlendirin.',
 '4.500 gün tek başına yeterli mi?',conditions+' Örneğin 2006 girişli bir erkek için 4.500 gün yolunda 25 yıl ve 60 yaş birlikte aranır.',
 'Çalışmadan beklemeyi nasıl sınarım?', 'Hizmet dökümünü kontrol edin. Emeklilik aracında gelecekteki yıllık prim gününü sıfır yapın. Çıkıştan önce kıdem hakkını ve sağlık güvencesini ayrıca teyit edin. Bütçeye yalnız kesinleşmiş gelirleri alın.'],
 'emadder-ve-tbmm-teklifleri':[
 'Kademeli emeklilikte bir dernek tablosu, komisyondaki teklif ve yürürlüğe girmiş düzenleme farklı sonuçlar doğurur. Teklif numarasını ve durumunu kontrol edin.',
 'TBMM kayıtları ne gösteriyor?',agenda.proposalCheck+' Komisyona havale tarihi yürürlük tarihi değildir. Resmî kayıtların değişim geçmişini kademeli emeklilik dosyasında izleyebilirsiniz.',
 'Öneriyi hesapta nasıl kullanmalıyım?',warning+' Mevcut koşullarla bütçe yapın. Dernek modelini yalnız alternatif süre ve gelir ihtiyacını görmek için açın.'],
 'emeklilige-bes-yil-kala':[
 'Emekliliğe beş yıl kala hizmet dökümünden başlayarak kıdem, BES, aylık nakit ihtiyacı ve gelir kesintisi riskini adım adım planlayın.',
 'İlk üç yılda neleri kaydetmeliyim?', '60 ay kala prim ve giriş kayıtlarını doğrulayın. 48 ay kala düzenli giderleri yıllık ödemelerle birlikte aylıklaştırın. 36 ay kala BES hak edişini, işveren katkısını ve kullanılabilir net birikimi ayrı kaydedin.',
 'Son iki yılda hangi hesaplar değişir?', '24 ay kala bugün ve daha sonra ayrılma senaryolarını aynı dönemde kıyaslayın. Son 12 ayda güncel tavanı, çıkış nedenini ve ilk aylığa kadar nakit ihtiyacını yeniden kontrol edin. Örneğin sabit 10.000 TL aylık açık 60 ayda getirisiz 600.000 TL kaynak gerektirir.']
};

// Each case uses the same payroll engine and assumptions as the monthly table.
function salaryCase(n,rows,sum,ceiling){
  const tl=k=>fmt(k)+' TL';
  const net=i=>rows[i].netKurus;
  const base=n*100;
  const section=(heading,copy,href,label)=>
    `<section data-salary-case="${n}"><h2>${heading}</h2><p>${copy}</p><p>${link(href,label)}</p></section>`;
  if(n===75000){
    const gap=rows.reduce((total,r)=>total+net(0)-r.netKurus,0);
    return section('Ocak netini 12 ile çarparsam bütçem ne kadar şaşar?',
      `Ocak bordrosunu bütün yıla yaymak geliri ${tl(gap)} fazla gösterir. Martta iki oran aynı bordroda yer alır. Şubattan marta net fark ${tl(net(1)-net(2))}, hazirandan temmuza düşüş ise ${tl(net(5)-net(6))} olur. Aylık sabit giderleri planlarken en düşük net olan ${tl(sum.lowestNetRow.netKurus)} ile ocak tutarını ayrı ayrı deneyin.`,
      'vergi-dilimi-hesaplama','Vergi dilimi geçişlerimi incele');
  }
  if(n===125000){
    const first=rows.slice(0,3).reduce((t,r)=>t+r.netKurus,0);
    return section('İlk üç ayın ortalaması nisanda bütçeyi karşılar mı?',
      `İlk çeyrekte toplam ${tl(first)} alırsınız. Şubatta %20, nisanda %27 dilimine giren ücret parçaları oluşur. Nisan neti ${tl(net(3))} ile ilk üç ayın aylık ortalamasının ${tl(Math.round(first/3)-net(3))} altında kalır. Nisan ayında başlayacak bir kira veya kredi ödemesini bu farkı düşerek değerlendirebilirsiniz.`,
      'vergi-dilimi-hesaplama','Başlangıç matrahının etkisini hesapla');
  }
  if(n===150000){
    const p=bonusComparison(base,base,2);
    return section('Martta bir brüt maaş ikramiye alırsam sonraki bordrom değişir mi?',
      `Martta 150.000 TL ek brüt ödeme, o ay elinize geçen parayı ${tl(p.changes[2])} artırır. Ücret ve ikramiye toplamı SGK tavanını ${tl(2*base-ceiling)} aşar. Modelde nisana taşınan ek SGK matrahı ${tl(p.after[3].sgkBaseKurus-rows[3].sgkBaseKurus)} olur. Yıl sonuna kadar toplam net kazanç farkı ${tl(p.annual)} düzeyindedir.`,
      'prim-net-hesaplama','İkramiye ayını değiştir');
  }
  if(n===200000){
    const early=bonusComparison(base,8000000,0),late=bonusComparison(base,8000000,10);
    return section('80.000 TL performans primi ocakta mı kasımda mı daha çok nakit sağlar?',
      `Aynı brüt prim ocakta ödenirse o ayın netine ${tl(early.changes[0])}, kasımda ödenirse ${tl(late.changes[10])} eklenir. Daha erken ödeme sonraki vergi matrahlarını da değiştirir. Yıl toplamına katkılar sırasıyla ${tl(early.annual)} ve ${tl(late.annual)} olur. Ödeme ayındaki farkın tamamını kalıcı gelir artışı saymayın.`,
      'prim-net-hesaplama','İki ödeme ayını karşılaştır');
  }
  if(n===250000){
    const p=bonusComparison(base,6000000,5);
    return section('Hazirandaki 60.000 TL primin ne kadarı temmuza taşınır?',
      `Normal aylık ücret tavanın ${tl(ceiling-base)} altında kalır. Haziran priminin bu boşluğu aşan ${tl(base+6000000-ceiling)} kısmı için model temmuzdaki boşluğu kullanır. Temmuzda yeni prim ödenmese de SGK matrahı ${tl(p.after[6].sgkBaseKurus)} olur. Devreden tutar ikinci bir nakit ödeme değildir.`,
      'sgk-tavani-hesaplama','Farklı primle tavan boşluğunu ölç');
  }
  const compare=gross=>summarizePayroll(calculatePayrollYear({baseGrossKurusByMonth:Array(12).fill(gross*100)})).annualNetKurus;
  if(n===300000)return section('Tavanı geçen 300.000 TL ücrette 10.000 TL zam nasıl görünür?',
    `Sabit brütün ${tl(base-ceiling)} kısmı SGK tavanını aşıyor. Tüm yıl boyunca 310.000 TL brüt alırsanız da aylık SGK matrahı ${tl(ceiling)} kalır. İki teklif arasındaki 120.000 TL yıllık brüt farkın ${tl(compare(310000)-sum.annualNetKurus)} kadarı net ücretinize yansır. SGK matrahının sabit kalması gelir vergisini sabitlemez.`,
    'sgk-tavani-hesaplama','Tavan üstü ücreti karşılaştır');
  if(n===350000){
    const p=bonusComparison(32500000,30000000,11);
    return section('350.000 TL sabit ücret mi, 325.000 TL ve yıl sonu primi mi?',
      `İkinci teklif aralıkta 300.000 TL brüt prim içerirse iki paketin yıllık brütü eşitlenir. İlk 11 ayda sabit teklif toplam ${tl(rows.slice(0,11).reduce((t,r,i)=>t+r.netKurus-p.after[i].netKurus,0))} daha çok net nakit sağlar. Prim hiç ödenmezse ikinci paketin yıllık neti ${tl(compare(325000))} olur. Teklifte primin garanti koşulunu kontrol edin.`,
      'maas-teklifi-karsilastirma','İki paketi yan haklarla karşılaştır');
  }
  if(n===400000){
    const raised=summarizePayroll(calculatePayrollYear({baseGrossKurusByMonth:rows.map((_,i)=>i<6?base:44000000)}));
    return section('Temmuzda %10 zam, yıllık bütçeme ne kadar ekler?',
      `İlk altı ay 400.000 TL, son altı ay 440.000 TL brüt varsayımında yıllık net ${tl(raised.annualNetKurus)} olur. Zamsız seçeneğe göre fark ${tl(raised.annualNetKurus-sum.annualNetKurus)} olur. Aynı artış ocakta başlasaydı yıllık net ${tl(compare(440000))} olacaktı. Zam teklifini değerlendirirken yürürlük ayını da yazılı isteyin.`,
      'maas-zam-hesaplama','Başka bir zam oranını dene');
  }
  if(n===500000)return section('6 milyon TL yıllık brüt paketin ne kadarı sabit gelir?',
    `Her ay 500.000 TL brüt yerine 450.000 TL sabit ve 600.000 TL hedef prim teklif edilirse yıllık brütün %10’u performansa bağlanır. Prim gerçekleşmezse yıllık net ${tl(compare(450000))} seviyesine iner. Sabit pakete göre ${tl(sum.annualNetKurus-compare(450000))} net gelir riske girer. Hedef primin ödeme tarihini ve işten ayrılma koşullarını karşılaştırmaya ekleyin.`,
    'maas-teklifi-karsilastirma','Garantili ücreti ve hedef primi ayır');
  throw new Error('Eksik maaş örneği: '+n);
}

// Maaş seviyesine özgü profil: kesinti dağılımı, işveren maliyeti ve bir sonraki seviyeye geçişin nete yansıması.
const pct1=x=>'%'+(Math.round(x*1000)/10).toLocaleString('tr-TR',{minimumFractionDigits:1,maximumFractionDigits:1});
const add=(rows,key)=>rows.reduce((t,r)=>t+r[key],0);
const tlf=k=>fmt(Math.round(k));
const MONTHS_TR=['Ocak','Şubat','Mart','Nisan','Mayıs','Haziran','Temmuz','Ağustos','Eylül','Ekim','Kasım','Aralık'];
export function salaryContext(n,rows,sum){
  const P=data.payroll,base=n*100,ceiling=P.sgkCeilingKurus;
  const sumOf=k=>rows.reduce((t,r)=>t+r[k],0);
  const tax=sumOf('payableIncomeTaxKurus'),stamp=sumOf('payableStampTaxKurus');
  const ex=sumOf('minimumWageIncomeTaxExemptionKurus')+sumOf('minimumWageStampTaxExemptionKurus');
  const sgk=sumOf('employeeSgkKurus')+sumOf('employeeUnemploymentKurus');
  const extraNet=(month)=>{const extra=Array(12).fill(0);extra[month]=Math.round(base/225*1.5*10);const r2=calculatePayrollYear({baseGrossKurusByMonth:Array(12).fill(base),extraGrossKurusByMonth:extra});return r2[month].netKurus-rows[month].netKurus;};
  const unempCap=Math.round(P.minimumGrossKurus*data.publishedData.unemployment.monthlyGrossCapRatePpm/1e6);
  const unempNet=unempCap-Math.round(unempCap*P.stampTaxRatePpm/1e6);
  const brackets=P.incomeTaxBrackets,beyan=brackets[3].upToKurus,beyan2=brackets[1].upToKurus;
  const kidem=data.publishedData.severanceCeiling.secondHalfKurus;
  const oks=Math.round(Math.min(base,ceiling)*0.03);
  const pctTr=x=>(Math.round(x*10)/10).toLocaleString('tr-TR');
  return {
    minGross:tlf(P.minimumGrossKurus),multiple:(base/P.minimumGrossKurus).toLocaleString('tr-TR',{maximumFractionDigits:1}),
    jan:tlf(rows[0].netKurus),dec:tlf(rows[11].netKurus),janDecGap:tlf(rows[0].netKurus-rows[11].netKurus),
    avg:tlf(sum.averageNetKurus),low:tlf(sum.lowestNetRow.netKurus),lowMonth:MONTHS_TR[sum.lowestNetRow.month],yr:tlf(sum.annualNetKurus),
    tax:tlf(tax),taxStamp:tlf(tax+stamp),taxWithoutEx:tlf(tax+stamp+ex),ex:tlf(ex),exMonthly:tlf(ex/12),exShareOfNet:pctTr(ex/sum.annualNetKurus*100),
    sgk:tlf(sgk),sgkShare:pctTr(sgk/sum.annualGrossKurus*100),emp:tlf(sum.averageEmployerCostKurus),empOver:pctTr((sum.averageEmployerCostKurus/base-1)*100),
    kidem:tlf(kidem),kidem5:tlf(kidem*5),kidemGap5:tlf(base*5-kidem*5),ihbar8:tlf(base/30*56),
    unempCap:tlf(unempCap),unempShare:Math.round(unempNet/sum.averageNetKurus*100),unempGap:tlf(sum.averageNetKurus*0.8-unempNet),
    hour:tlf(base/225),otHour:tlf(base/225*1.5),ot10:tlf(base/225*1.5*10),ot10netLate:tlf(extraNet(10)),ot10netEarly:tlf(extraNet(1)),
    ceiling:tlf(ceiling),overCeiling:tlf(base-ceiling),sgkSaving:tlf(Math.max(0,base-ceiling)*0.15),
    oks:tlf(oks),oksYear:tlf(oks*12),avgAfterOks:tlf(sum.averageNetKurus-oks),stateRate:data.publishedData.bes.stateContributionRatePpm/1e4,
    card2:tlf(sum.averageNetKurus*2),card4:tlf(sum.averageNetKurus*4),cardDiff:tlf((rows[0].netKurus-rows[11].netKurus)*4),
    beyan:tlf(beyan),beyan2:tlf(beyan2),yearGross:tlf(base*12),beyanRoom:tlf(beyan-base*12)
  };
}
export function salaryProfile(n){
  const ladder=[...salaries,100000].sort((a,b)=>a-b);
  const yearOf=m=>calculatePayrollYear({baseGrossKurusByMonth:Array(12).fill(m*100)});
  const rows=yearOf(n),sum=summarizePayroll(rows);
  const gross=sum.annualGrossKurus;
  const sgk=add(rows,'employeeSgkKurus')+add(rows,'employeeUnemploymentKurus');
  const tax=add(rows,'payableIncomeTaxKurus'),stamp=add(rows,'payableStampTaxKurus');
  const top=rows.reduce((m,r)=>Math.max(m,r.incomeTaxRatesPpm.at(-1)),0);
  const topMonth=rows.find(r=>r.incomeTaxRatesPpm.at(-1)===top);
  const multiple=n*100/data.payroll.minimumGrossKurus;
  const per100=Math.round(sum.annualEmployerCostKurus/sum.annualNetKurus*100);
  const i=ladder.indexOf(n),up=i<ladder.length-1,other=up?ladder[i+1]:ladder[i-1];
  const o=summarizePayroll(yearOf(other));
  const grossDiff=Math.abs(o.annualGrossKurus-gross),netDiff=Math.abs(o.annualNetKurus-sum.annualNetKurus);
  const keep=netDiff/grossDiff;
  const capped=n*100>data.payroll.sgkCeilingKurus;
  const taxShare=tax/(sgk+tax+stamp);
  const lead=taxShare>=0.5?'Bu seviyede kesintilerin çoğunu gelir vergisi oluşturur.':'Bu seviyede kesintilerin büyük kısmı SGK ve işsizlik primidir; asgari ücret istisnası gelir vergisinin etkisini sınırlar.';
  const cappedNote=capped?` Brüt ücret SGK tavanını aştığı için tavanın üzerindeki kısma prim kesilmez; bu yüzden SGK payı ${pct1(sgk/gross)} ile %15'in altında kalır.`:'';
  const move=up
    ?`${whole(n)} TL'den ${whole(other)} TL brüte çıkmak yılda ${fmt(grossDiff)} TL ek brüt demektir. Bunun ${fmt(netDiff)} TL'si, yani ${pct1(keep)} kadarı nete yansır.`
    :`${whole(other)} TL'den ${whole(n)} TL brüte çıkmak yılda ${fmt(grossDiff)} TL ek brüt demektir. Bunun ${fmt(netDiff)} TL'si, yani ${pct1(keep)} kadarı nete yansır.`;
  return `<section data-salary-profile="v1">${table(whole(n)+' TL brüt için yıllık kesinti dağılımı (TL)',['Kalem','Yıllık tutar','Brüte oranı'],[['SGK ve işsizlik primi (çalışan)',fmt(sgk),pct1(sgk/gross)],['Gelir vergisi (istisna sonrası)',fmt(tax),pct1(tax/gross)],['Damga vergisi (istisna sonrası)',fmt(stamp),pct1(stamp/gross)],['Yıllık net',fmt(sum.annualNetKurus),pct1(sum.annualNetKurus/gross)]])}${SALARY_EDITORIAL[n](salaryContext(n,rows,sum))}</section>`;
}

function salary(n){
  const base=n*100;
  const rows=calculatePayrollYear({baseGrossKurusByMonth:Array(12).fill(base)});
  const sum=summarizePayroll(rows);
  const lowest=sum.lowestNetRow;
  const firstHalf=rows.slice(0,6).reduce((total,row)=>total+row.netKurus,0);
  const secondHalf=sum.annualNetKurus-firstHalf;
  const monthlyGap=Math.round((firstHalf-secondHalf)/6);
  const name=whole(n)+' TL Brüt Maaş 2026’da Ne Kadar Net?';
  const intro=`${whole(n)} TL aylık brütün ocak neti ${fmt(rows[0].netKurus)} TL, aralık neti ${fmt(rows[11].netKurus)} TL ve yıllık net toplamı ${fmt(sum.annualNetKurus)} TL’dir.`;
  const bracket=row=>row.incomeTaxRatesPpm.map(v=>'%'+v/10000).join(' / ');
  const example=bonusComparison(base,5000000,5);
  const ceiling=data.payroll.sgkCeilingKurus;
  const delta=Math.abs(base-ceiling);
  const transitions=rows.filter((r,i)=>i && r.incomeTaxRatesPpm.at(-1)>rows[i-1].incomeTaxRatesPpm.at(-1)).map(r=>months[r.month]+' %'+r.incomeTaxRatesPpm.at(-1)/10000);
  const body=`<p>Tek işveren, 12 tam ay, standart çalışan, sıfır başlangıç matrahı, ek ödemesiz ve indirimsiz 2026 bordrosu. Ortalama aylık net <strong>${fmt(sum.averageNetKurus)} TL</strong>.</p>
  <a class="decision-action" data-calculation-cta="v1" href="/?brut=${n}#hesaplayici">${whole(n)} TL ile bordroyu aç</a>
  ${salaryCase(n,rows,sum,ceiling)}
  ${salaryProfile(n)}
  ${table('2026 aylık bordro (TL)',['Ay','Net ücret','SGK matrahı','Kümülatif vergi matrahı','Gelir vergisi','Dilim'],rows.map(r=>[months[r.month],fmt(r.netKurus),fmt(r.sgkBaseKurus),fmt(r.cumulativeTaxBaseKurus),fmt(r.payableIncomeTaxKurus),bracket(r)]))}
`;
  return {name,intro,body,faq:SALARY_FAQ[n](salaryContext(n,rows,sum))};
}
const css=`<style>
.decision{width:min(910px,92%);margin:32px auto 72px;line-height:1.68;font-family:system-ui,sans-serif;overflow-wrap:anywhere}
.decision h1{font-size:clamp(1.7rem,4vw,2.65rem);line-height:1.17;margin:16px 0}
.decision h2{font-size:1.24rem;margin:26px 0 8px;line-height:1.35}
.decision p{margin:12px 0}.decision a,.decision-nav a{text-decoration:underline;text-underline-offset:3px}
.decision .decision-action{display:inline-block;background:#076556;color:white;padding:12px 16px;border-radius:12px;text-decoration:none}
.decision-lead{padding:14px 18px;border-left:4px solid #0a9986;background:#10b89912;font-size:1.08rem}
.decision-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,250px),1fr));gap:0 18px}
.decision-grid .wide{grid-column:1/-1;min-width:0}.decision-grid input[type=checkbox]{display:inline-block;width:auto;margin-right:6px}
.decision-scroll{overflow:auto;border:1px solid #83999480;border-radius:14px;margin:22px 0}
.decision table{font-size:.94rem;font-variant-numeric:tabular-nums;border-collapse:collapse;width:100%;white-space:nowrap}
.decision th,.decision td,.decision caption{padding:10px 13px;text-align:right;border-bottom:1px solid #83999455}
.decision th:first-child,.decision caption{text-align:left}.decision tr:nth-child(odd){background:#10b8990d}
.decision-nav{max-width:930px;padding:20px;margin:26px auto;border:1px solid #83999475;border-radius:16px;line-height:2}
.decision-nav a{display:inline-block;margin-right:10px}.decision .plan-tool button{margin-top:16px}
</style>`;
const payrollSources=[[data.sources.incomeTax.url,'GİB ücret tarifesi'],[data.sources.sgk.url,'SGK prim matrahı']];
const pensionSources=[['https://www.egm.org.tr/bireysel-emeklilik/devlet-katkisi/','EGM gönüllü BES'],['https://egm.org.tr/otomatik-katilim/devlet-katkisi/','EGM otomatik katılım']];
const retirementSources=[[agenda.sources.sgk4a,'SGK 4/a şartları'],[agenda.sources.officialGazetteEyt,'Resmî Gazete · 7438'],[agenda.sources.proposal4068Withdrawn,'TBMM komisyon listesi'],[agenda.sources.emadderPresentation,'EMADDER önerisi (PDF)']];
const compensation=[[data.sources.severance.url,'ÇSGB kıdem tavanı'],[data.sources.annualLeave.url,'ÇSGB İş Kanunu soruları']];
function generate(key,n){
  const isTool=!!tools[key], url='https://maasim.net/'+key+'/';
  const [intro,q1,a1,q2,a2]=details[key]||[];
  const item=n?salary(n):{name:tools[key]||guides[key],intro,faq:[[q1,a1],[q2,a2]],body:forms[key]||''};
  const {name,faq}=item;
  const sources=key==='bes-stopaj-hesaplama' ? [['https://www.egm.org.tr/katilimcilar/katilimci-bilgilendirme-rehberi/','EGM hak ediş ve stopaj'],...pensionSources]
    : key==='yan-haklar-hesaplama' ? [...payrollSources,[data.sources.mealSgk.url,'2026/12 Genelgesi · metin kopyası'],['https://intvrg.gib.gov.tr/hazirbeyan/assets/pdf/DUYURU_UNIVERSAL_2026_2026_Ucret_Geliri.pdf','GİB ücret rehberi']]
    : key==='sgk-tavani-hesaplama' ? payrollSources : n||key==='prim-net-hesaplama'?payrollSources:key==='bes-hesaplama'?pensionSources:key.startsWith('giydirilmis')?compensation:[...retirementSources,...compensation];
  const graph=[
    {'@type':'WebPage','@id':url+'#page',name,url,description:item.intro,inLanguage:'tr-TR'},
    {'@type':'FAQPage','@id':url+'#faq',mainEntity:faq.map(([name,text])=>({'@type':'Question',name,acceptedAnswer:{'@type':'Answer',text}}))},
    {'@type':'BreadcrumbList',itemListElement:[{'@type':'ListItem',position:1,name:'Ana Sayfa',item:'https://maasim.net/'},{'@type':'ListItem',position:2,name,item:url}]}
  ];
  if(isTool) graph.push({'@type':'WebApplication','@id':url+'#app',name,url,operatingSystem:'Web',applicationCategory:'FinanceApplication',publisher:{'@id':'https://maasim.net/#organization'}});
  const src=key==='bes-hesaplama'?'planning-ui':'decision-ui';
  const related=n?neighborSalaryLinks(n)+'<br>'+link('maas-teklifi-karsilastirma','İki maaş teklifini karşılaştır'):links(Object.keys(tools).filter(k=>k!==key));
  return `<!doctype html><html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
  <title>${name} | Maaşım.net</title><meta name="description" content="${item.intro}"><link rel="canonical" href="${url}">
  ${style}${css}<script type="application/ld+json">${JSON.stringify({'@context':'https://schema.org','@graph':graph})}</script>
  ${isTool?`<script type="module" src="/assets/${src}.js"></script>`:''}</head>
  <body><main class="decision"><nav aria-label="İçerik yolu"><a href="/">Ana sayfa</a> / ${link('hesaplama-araclari','Araçlar')}</nav>
  <h1>${name}</h1><p class="decision-lead">${item.intro}</p>
  ${key==='kademeli-emeklilik-maliyeti'||key==='2000-2008-emeklilik-tablosu'?`<p><strong>${warning}</strong></p>`:''}
  ${key==='emeklilige-kadar-param-yeter-mi'?'<p><a href="/emeklilik-hesaplama/">Önce emeklilik tarihimi hesaplayıp buraya aktar</a></p>':''}
  ${key==='emekli-olmak-mi-calismak-mi'?'<p><a href="/kidem-tazminati-hesaplama/">İki çıkış için kıdem tutarlarını bul</a> · <a href="/emekli-calisan-maas-hesaplama/">Emeklilikte net ücretini hesapla</a></p>':''}
  ${key==='bes-stopaj-hesaplama'?'<p>Şirket dökümünüzdeki ana paraları ve bakiyeleri ayrı girin. Tahmin, kısmi çekim yapılmamış gönüllü BES sözleşmesi içindir.</p>':''}
  ${item.body}${key==='2000-2008-emeklilik-tablosu'?guideTable:''}
  ${n?'':decisionExample(key)}
  ${TOOL_EDITORIAL[key]?TOOL_EDITORIAL[key]():''}
  ${faq.map(([q,a])=>`<h2>${q}</h2><p>${a}</p>`).join('')}
  <h2>İlgili hesaplar</h2><p>${related}</p>
  <p>${link('emeklilik-hesaplama','Emeklilik tarihini bul')} · ${link('kidem-tazminati-hesaplama','Net kıdem ve iki çıkış tarihi')} · ${link('kademeli-emeklilik','Kademeli emeklilikte son gelişmeler')}</p>
  ${guides[key]?`<p>${links(Object.keys(guides).filter(k=>k!==key))}</p>`:''}
  ${benefitCopy[key]?`<h2>Kontrol kapsamı</h2><p>Maaşım.net · 2026. Otomatik testlerde ${key==='bes-stopaj-hesaplama'?'3, 6 ve 10 yıl eşikleri ile zararda stopaj':key==='yan-haklar-hesaplama'?'nisan ayı dönem ayrımı ve nakit yol ile ulaşım kartı farkı':'prim tavanı ve sonraki aya devir'} kontrol edilir. Bağımsız uzman onayı bulunmuyor. <a href="/iletisim/">Hesaplama hatası bildir</a></p>`:''}
  <h2>Hesaplama dayanakları</h2><p>${sources.map(([href,label])=>`<a href="${href.replaceAll('&','&amp;')}">${label}</a>`).join(' · ')} · ${link('hesaplama-metodolojisi','Yöntem ve sınırlar')}</p>
  <p>Bu çalışma bilgilendirme amaçlıdır. Örnekler kişisel hak veya ödeme garantisi vermez.</p></main></body></html>`;
}
export async function addDecisionPages(dist) {
  for(const [key,n] of [...salaries.map(n=>[salaryPath(n),n]),...Object.keys(details).map(k=>[k,null])]){
    const dir=join(dist,key);
    await mkdir(dir,{recursive:true});
    await writeFile(join(dir,'index.html'),generate(key,n));
  }
}
export async function addDecisionLinks(dist) {
  for(const [key,content] of Object.entries({
    'maas-teklifi-karsilastirma':links(['yan-haklar-hesaplama','sgk-tavani-hesaplama','bes-stopaj-hesaplama']),
    'hesaplama-araclari':links(Object.keys(tools))+'<br>'+salaryLinks+'<br>'+links(Object.keys(guides)),
    '100000-brut-maas-hesaplama':salaryLinks,
    'kademeli-emeklilik':link('kademeli-emeklilik-maliyeti')+' · '+links(Object.keys(guides)),
    'emeklilik-hesaplama':links(Object.keys(tools).slice(3)),
    'kidem-tazminati-hesaplama':links(Object.keys(tools).slice(2,5)),
    'prim-ikramiye-maas-hesaplama':link('prim-net-hesaplama','Aynı primi iki ödeme ayında karşılaştır'),
    'blog/yan-haklar-ve-vergi':link('yan-haklar-hesaplama')+' · '+link('bes-hesaplama','BES ve OKS limitlerini ayrı hesapla')
  })){
    const file=join(dist,key,'index.html'), html=await readFile(file,'utf8');
    if(!html.includes('</main>')) throw new Error(key+' main eksik');
    await writeFile(file,html.replace('</main>',`<nav class="decision-nav" aria-label="Maaş ve emeklilik planlaması" style="max-width:960px;margin:24px auto;padding:20px;line-height:2;border:1px solid #83999475;border-radius:16px"><strong>Maaş ve emeklilik planlaması</strong><br>${content}</nav></main>`));
  }
}
