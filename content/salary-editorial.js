// Brüt maaş sayfalarının her birine ayrı yazılmış editoryal bölüm.
// Rakamlar build sırasında merkezi bordro motorundan gelir (ctx); metinde sabit tutar yazılmaz.
// Her sayfa farklı bir soruya cevap verir; kaynaklar resmî metin veya açıkça etiketlenmiş ikincil kaynaktır.
import { DATA_2026 as D } from '../src/data-2026.js';

const a = (url, text) => `<a href="${url.replaceAll('&', '&amp;')}">${text}</a>`;
const SRC = {
  tarife: D.sources.incomeTax.url,
  sgk: D.sources.sgk.url,
  asgari: D.sources.minimumWage.url,
  istisna: D.sources.minimumWageTaxExemption.url,
  iskur: D.sources.unemployment.url,
  mesai: D.sources.overtime.url,
  kidem: D.sources.severance.url,
  egm: D.sources.besStateContribution.url,
  gvk: 'https://gib.gov.tr/mevzuat/kanun/433',
  kart: 'https://www.mevzuat.gov.tr/mevzuat?MevzuatNo=5464&MevzuatTur=1&MevzuatTertip=5',
  beyanHadleri: 'https://www.pwc.com.tr/tr/hizmetlerimiz/vergi/vergi-portali/pratik-bilgiler/hadler-ve-tutarlar/gelir-vergisi-beyanname-verme-sinirlari.html'
};

export const SALARY_EDITORIAL = Object.freeze({
  75000: (c) => `<h2>Asgari ücretin iki katını biraz geçen bir maaşta istisnanın ağırlığı</h2>
<p>75 bin TL brüt, 2026'nın ${c.minGross} TL'lik brüt asgari ücretinin ${c.multiple} katı ediyor. Ocak'ta eline ${c.jan} TL geçen biri Aralık'ta ${c.dec} TL alıyor. Aradaki ${c.janDecGap} TL'lik düşüşün nedeni, gelir vergisinin yıl boyunca biriken matraha göre hesaplanması. Bu maaşta yılın ilk aylarında %15 diliminde kalınıyor, Mart'ta %20'ye, Temmuz'da %27'ye geçiliyor.</p>
<p>Bu seviyede gözden kaçan kalem, asgari ücret istisnası. ${a(SRC.istisna, 'GİB ücret rehberine')} göre her çalışanın ücretinin asgari ücrete denk gelen kısmı gelir ve damga vergisinden muaf. Bu muafiyet herkese aynı tutarda işliyor, yani 75 bin alana da 500 bin alana da yılda ${c.ex} TL vergi avantajı sağlıyor. Fark şu: 75 bin TL'de bu tutar yıllık netin %${c.exShareOfNet}'i kadar. Maaş arttıkça istisnanın nete katkısı oransal olarak küçülüyor.</p>
<p>İstisna olmasaydı bu maaştan yılda ${c.taxStamp} TL yerine yaklaşık ${c.taxWithoutEx} TL gelir ve damga vergisi kesilecekti. Aylık ortalamada bu, ${c.exMonthly} TL daha düşük bir net demek. Kira ve fatura gibi sabit giderleri bu tutarın üzerinden planlamak, istisnanın ileride değişme ihtimaline karşı da güvenli bir yaklaşım.</p>
<p>Bütçe tarafında bakılacak ay ${c.lowMonth}. O ay net ${c.low} TL'ye iniyor ve yılın geri kalanında da aşağı yukarı bu seviyede kalıyor. Yani 75 bin TL brütle çalışan biri için asıl gerçekçi aylık gelir Ocak'taki ${c.jan} TL değil, yaz sonundan itibaren görülen ${c.dec} TL.</p>
<p>İş değiştirmeyi düşünen biri için de bir not: yeni işyerinde bordro sıfır matrahla başlamaz, önceki işverendeki kümülatif matrah devralınır. Bu yüzden yıl ortasında geçilen bir işte ilk ayın neti, aynı brütle Ocak'ta başlayan birinden daha düşük olur. ${a('/is-degisikligi-vergi-matrahi/', 'İş değişikliğinde matrah hesabı')} bu farkı ayrıca gösteriyor.</p>`,

  125000: (c) => `<h2>125 bin TL brütle kıdem tazminatı neden maaşla birlikte artmıyor?</h2>
<p>Bu maaş seviyesinde çalışanların sık sorduğu soru şu: "Her yıl için bir aylık brütüm kadar kıdem alırım, değil mi?" 125 bin TL'de cevap hayır. Kıdem tazminatının bir tavanı var ve 2026'nın ikinci yarısında bu tavan, ${a(SRC.kidem, 'ÇSGB verisine göre')} bir hizmet yılı için ${c.kidem} TL. Tavan, giydirilmiş brüt ücret ne olursa olsun uygulanıyor.</p>
<p>Örneğin 125 bin TL brüt ve yanında düzenli bir yan hak olmasa bile, beş yıl çalışıp işten çıkarılan biri ${c.kidem5} TL kıdem alır, 625 bin TL değil. Aradaki ${c.kidemGap5} TL, maaşın tavanı aştığı kısım. Bu tutardan gelir vergisi ve SGK primi kesilmez, sadece damga vergisi kesilir. Bu sayede alınan net tutar brüte yakın olur.</p>
<p>İhbar tazminatında böyle bir tavan yok. Üç yılı aşan çalışmada bildirim süresi 8 hafta, yani 56 gün. 125 bin TL brütte bunun karşılığı yaklaşık ${c.ihbar8} TL brüt ihbar tazminatı. Ancak ihbar tazminatı gelir vergisine tabi ve yılın birikmiş matrahına eklenir. Yılın sonlarına doğru yapılan bir fesihte bu tutarın önemli kısmı %27, hatta %35 dilimden vergilenir.</p>
<p>Pazarlık açısından bu bilgi işe yarar. Maaşı tavanın üzerinde olan biri için çıkışta asıl konuşulacak konu, kıdemin üstüne eklenecek ek ödemedir. Bu ödemenin vergisi yasal kıdemden farklıdır. Yasal sınırı aşan kısım ücret gibi vergilenir.</p>
<p>125 bin TL brütün Ocak neti ${c.jan} TL, yıl sonunda ${c.dec} TL. En düşük ay ${c.lowMonth} ve o ay ${c.low} TL. Kıdem ve ihbarı birlikte görmek için ${a('/tazminat-hesaplama/', 'tazminat hesaplayıcısına')} işe giriş ve çıkış tarihinizi girmeniz yeterli.</p>`,

  150000: (c) => `<h2>150 bin TL kazanırken işsiz kalırsam İŞKUR ne öder?</h2>
<p>Maaşınızın çok altında bir tutar. ${a(SRC.iskur, 'İŞKUR işsizlik sigortası rehberine')} göre günlük ödenek, son dört aylık prime esas kazancın günlük ortalamasının %40'ı. Ancak bu tutar brüt asgari ücretin %80'ini geçemez. 2026'da bu tavan aylık ${c.unempCap} TL brüt.</p>
<p>150 bin TL brütte formülün %40'ı aylık 60 bin TL eder, ama tavan devreye girer ve ödenek ${c.unempCap} TL'ye sabitlenir. Bu tutardan sadece damga vergisi kesilir. Sonuçta işsizlik maaşı, şu anki ${c.avg} TL'lik ortalama netinizin yaklaşık %${c.unempShare}'i kadar kalır.</p>
<p>Ödemenin süresi prim gününe bağlı. Son üç yılda 600 gün prim ödeyen 180 gün, 900 gün ödeyen 240 gün, 1080 gün ödeyen 300 gün ödenek alır. Bir de şart var: işten ayrılmadan önceki son 120 gün kesintisiz çalışmış ve sigortalı olmak gerekiyor. İstifa ya da ahlaka aykırı davranış nedeniyle işten çıkarılma hakkı düşürür. Başvuru için 30 günlük süre var. Geç başvuranın gecikilen günleri toplam süreden düşülür.</p>
<p>Bu tablo, bu maaş bandındakiler için acil durum fonunu daha önemli hale getiriyor. Örneğin harcamanız aylık ortalama netin %80'i civarındaysa, işsizlik ödeneği ile ihtiyacınız arasındaki aylık fark ${c.unempGap} TL olur. Altı aylık bir arayı karşılamak için kenarda bunun altı katı kadar para olması gerekir.</p>
<p>150 bin TL'de vergi dilimi tarafında da bir ayrıntı var. Yılın son ayında %35 dilimine geçilir ve bu yüzden Aralık neti ${c.dec} TL'ye, yani yılın en düşük seviyesine iner. Kendi prim gününüzle ödenek süresini görmek için ${a('/issizlik-maasi-hesaplama/', 'işsizlik maaşı hesaplayıcısını')} kullanabilirsiniz.</p>`,

  200000: (c) => `<h2>200 bin TL brütte bir saatlik fazla mesai kaç lira eder?</h2>
<p>İş Kanunu'na göre normal haftalık çalışma 45 saat. Bunun üzerinde yapılan her saat, ${a(SRC.mesai, 'Fazla Çalışma Yönetmeliği')} gereği saatlik ücretin %50 fazlasıyla ödenir. Saatlik ücret, aylık brütün 225'e bölünmesiyle bulunur. 200 bin TL'de bir normal saat ${c.hour} TL, bir fazla mesai saati ${c.otHour} TL brüt.</p>
<p>Ayda 10 saat fazla çalışma bordroya ${c.ot10} TL brüt ekler. Ancak bu ek, o ayın en yüksek dilimine eklenir. Bu maaşta Eylül'den itibaren %35 dilimdesiniz. Yılın son çeyreğinde yapılan 10 saatin netine yaklaşık ${c.ot10netLate} TL kalırken, aynı 10 saat Şubat'ta yapılsa yaklaşık ${c.ot10netEarly} TL kalır. Aynı emeğin karşılığı aydan aya değişir.</p>
<p>Yasal sınır da önemli. Yıllık fazla çalışma 270 saati aşamaz ve fazla çalışma için çalışanın yazılı onayı gerekir. Haftalık 45 saatten az çalışma kararlaştırılmışsa, 45 saate kadar olan kısım "fazla sürelerle çalışma" sayılır ve %25 zamla ödenir. Ücret yerine serbest zaman da seçilebilir. Bu durumda her fazla saat için 1,5 saat izin verilir ve izin altı ay içinde kullandırılır.</p>
<p>Uygulamada sık görülen durum, sözleşmeye "fazla mesai ücreti maaşa dahildir" yazılması. Yargı kararlarında bu tür hükümler yıllık 270 saatle sınırlı tutuluyor. Bunu aşan kısmın ayrıca ödenmesi gerekiyor. Kendi durumunuz için hukuki görüş almadan sonuç çıkarmayın. Ama bordronuzda mesai kalemi hiç görünmüyorsa sözleşmenizdeki bu maddeye bakmakta fayda var.</p>
<p>200 bin TL brütün Ocak neti ${c.jan} TL, Ekim'den sonra ${c.dec} TL. Yıllık net toplam ${c.yr} TL. Kendi saatlerinizle hesap için ${a('/fazla-mesai-hesaplama/', 'fazla mesai hesaplayıcısı')} ay bazında net farkı gösteriyor.</p>`,

  250000: (c) => `<h2>250 bin TL brütte BES kesintisi: ayda ne gider, devlet ne ekler?</h2>
<p>Otomatik katılım kapsamındaki bir çalışanın bordrosunda "OKS katkı payı" adıyla bir kesinti görürsünüz. Oran, prime esas kazancın %3'ü. 250 bin TL brüt, 2026'nın ${c.ceiling} TL'lik SGK tavanının altında kaldığı için bu kesinti tam maaş üzerinden hesaplanır: ayda ${c.oks} TL, yılda ${c.oksYear} TL.</p>
<p>Bu para vergiden önce düşülmez. Net maaşınız hesaplandıktan sonra ayrıca kesilir. Yani bordrodaki ${c.avg} TL'lik ortalama netten OKS payı çıkınca elinize geçen aylık tutar ortalama ${c.avgAfterOks} TL olur. Karşılığında ${a(SRC.egm, 'Emeklilik Gözetim Merkezi')} bilgilerine göre 2026'da ödenen katkıya %${c.stateRate} devlet katkısı eklenir. Bu katkının yıllık bir üst sınırı var ve hak ediş süreye bağlı. Katkının tamamına emeklilik koşulları dolduğunda hak kazanılır.</p>
<p>Sistemden çıkmak mümkün. İlk iki ay içinde cayma hakkını kullanırsanız kesilen tutar size geri ödenir. Sonra çıkarsanız birikim iade edilir, ama hak kazanılmamış devlet katkısı kaybedilir. Bu maaş seviyesinde yıllık ${c.oksYear} TL'lik birikimin üzerine gelecek devlet katkısı, birkaç yıl içinde anlamlı bir tutara ulaşabilir. Çıkmadan önce bunu hesaba katmak gerekir.</p>
<p>Vergi tarafında bir ayrım daha var. İşverenin sizin adınıza ödediği BES katkısı, belirli sınırlar içinde ücretin vergi matrahından düşülebiliyor. Kendi ödediğiniz bireysel katkıda ise vergi indirimi yok, onun yerine devlet katkısı var. Yan hak paketinde işveren BES'i öneriliyorsa bu fark, teklifin gerçek değerini değiştirir.</p>
<p>250 bin TL'nin dilim yolculuğu şöyle: Ocak %20, Şubat'tan itibaren %27, Ağustos'tan sonra %35. En düşük net ${c.lowMonth} ayında ${c.low} TL. Kendi katkı tutarınızı ve devlet katkısını ${a('/bes-hesaplama/', 'BES hesaplama sayfasında')} görebilirsiniz.</p>`,

  300000: (c) => `<h2>300 bin TL: SGK tavanını ilk geçen seviye</h2>
<p>2026'da ${a(SRC.sgk, 'SGK prime esas kazanç üst sınırı')} aylık ${c.ceiling} TL. 300 bin TL brüt bu sınırın yalnızca ${c.overCeiling} TL üzerinde. Bu küçük fark bordroda bir eşiği işaret ediyor. Tavanın üzerindeki kısım için ne siz ne de işvereniniz SGK ve işsizlik primi ödersiniz.</p>
<p>Çalışan açısından aylık etkisi küçük. Tavanın üstündeki ${c.overCeiling} TL'ye %15 prim kesilmediği için kesinti ayda ${c.sgkSaving} TL azalır. Ama bunun bir bedeli var. Emekli aylığı, prime esas kazanç üzerinden hesaplanır. Tavanın üzerinde kazandığınız para emekliliğe yansımaz. 300 bin TL kazanan ile 297 bin TL kazanan, SGK kayıtlarında aynı görünür.</p>
<p>Prim ve ikramiye ödemelerinde tavanın ayrı bir kuralı var. Tavanı aşan prim tutarı, sonraki iki aya kadar taşınabiliyor ve o aylardaki tavan boşluğuna ekleniyor. 300 bin TL'de normal ücret tavanı zaten aştığı için, bu taşınacak boşluk yok. Haziranda alınan bir ikramiyeye de prim kesilmez ve tutarın tamamı gelir vergisine girer. 200 bin TL kazanan birinde ise aynı ikramiyenin tavan boşluğuna düşen kısmından %15 prim kesilir.</p>
<p>İşveren tarafında da durum benzer. İşverenin tavanın üzerindeki maaş için ödediği SGK payı sıfır. Bu yüzden 300 bin TL'den sonra her ek 10 bin TL brüt, işverene sadece 10 bin TL'ye mal olur. Altındaki maaşlarda ise aynı artış prim payıyla birlikte daha pahalıdır. Maaş pazarlığında bu, işveren için zammın tavan üstünde daha ucuz olduğu anlamına gelir.</p>
<p>Ocak neti ${c.jan} TL, Aralık neti ${c.dec} TL. Haziran'da %27'den %35 dilimine geçilir. En düşük ay ${c.lowMonth}, ${c.low} TL. Tavan etkisini prim ödemeleriyle birlikte görmek için ${a('/sgk-tavani-hesaplama/', 'SGK tavanı hesaplayıcısı')} ay ay taşınan tutarı gösteriyor.</p>`,

  350000: (c) => `<h2>350 bin TL net gelirle kredi kartı limitiniz kaç TL olabilir?</h2>
<p>${a(SRC.kart, '5464 sayılı Banka Kartları ve Kredi Kartları Kanunu')} ve bu kanuna bağlı yönetmelik, bir kişinin tüm bankalardaki kredi kartı limitlerinin toplamını gelire bağlıyor. Kartı ilk aldığınız yıl toplam limit, aylık net gelirin iki katını geçemez. Sonraki yıllarda bu sınır dört katına çıkabiliyor. Bankalar burada brüt maaşa değil, belgelenen net gelire bakar.</p>
<p>350 bin TL brütün yıllık ortalama aylık neti ${c.avg} TL. Bu, ilk yıl için toplam ${c.card2} TL, sonraki yıllar için ${c.card4} TL'lik bir üst limit demek. Banka hangi ayın bordrosunu esas alırsa alsın sonuç değişebilir. Ocak bordrosunda net ${c.jan} TL, Haziran'dan sonra ${c.dec} TL civarında. Ocak bordrosuyla başvuran biri, Aralık bordrosuyla başvurana göre yaklaşık ${c.cardDiff} TL daha yüksek bir dört katlık tavan görür.</p>
<p>Limitin üst sınıra yakın kullanılması pratikte bir sorun yaratıyor. Asgari ödeme tutarı, limitin büyüklüğüne göre değişen bir oranla hesaplanır. Yüksek limitli kartlarda bu oran da daha yüksektir. Net gelirin dört katı kadar borç biriktiren biri için asgari ödeme, aylık netin anlamlı bir kısmını alır.</p>
<p>Konut ve taşıt kredisinde ise bankalar ayrıca borç-gelir oranına bakar. Bu oranlar bankaya göre değişir ve tek bir yasal sınır yoktur. Bu yüzden burada bir rakam vermiyoruz. Ama kredi başvurusu yapacaksanız, bankanın sizin hangi ayın netini esas aldığını sormak işe yarar.</p>
<p>350 bin TL'nin vergi yolu: Ocak %20, Şubat'tan Nisan'a %27, Mayıs'tan itibaren %35. Maaş SGK tavanını aştığı için çalışan primi ayda sabit kalır ve yıllık ${c.sgk} TL'yi geçmez. Yıllık net toplam ${c.yr} TL.</p>`,

  400000: (c) => `<h2>400 bin TL brütte bir ikramiye beyanname yükümlülüğü doğurur mu?</h2>
<p>Tek işverenden ücret alan çoğu kişi beyanname vermez, çünkü vergisi işveren tarafından kesilip ödenir. ${a(SRC.gvk, 'Gelir Vergisi Kanunu m.86')} bunun bir sınırı olduğunu söylüyor: tek işverenden alınan yıllık ücret, tarifenin dördüncü dilim tutarını aşarsa beyan gerekir. 2026 için bu sınır ${a(SRC.beyanHadleri, 'PwC beyan hadleri tablosuna göre')} ${c.beyan} TL.</p>
<p>400 bin TL brütle 12 ayda ${c.yearGross} TL kazanılır. Sınıra ${c.beyanRoom} TL kalır. Yıl içinde bu tutarı aşan bir ikramiye, prim ya da hisse bazlı ödeme alırsanız, 2026 gelirleri için 2027 Mart ayında yıllık gelir vergisi beyannamesi vermeniz gerekir. İşverenin kestiği vergiler beyannamede mahsup edilir. Tek işverenli çalışanlarda bu genellikle küçük bir fark çıkarır, ama beyannameyi vermemek ceza riskidir.</p>
<p>İkinci bir işveren varsa kural değişiyor. İkinci ve sonraki işverenlerden alınan ücretlerin toplamı ${c.beyan2} TL'yi geçerse ve tüm ücretlerin toplamı ${c.beyan} TL'yi aşarsa beyan zorunlu. Hafta sonları danışmanlık ya da ders veren biri bu iki eşiği birlikte kontrol etmeli.</p>
<p>Dilim tarafında 400 bin TL Mayıs'ta %35'e geçiyor ve yılı orada bitiriyor. %40 dilimi 5,3 milyon TL'lik kümülatif matrahtan sonra başlıyor. Bu maaşla yıl içinde bu eşiğe ulaşılmaz, ama yüklü bir ikramiye bu eşiği aşırtabilir. Bu durumda ikramiyenin bir kısmı %40'tan vergilenir.</p>
<p>Ayların neti: Ocak ${c.jan} TL, en düşük ay ${c.lowMonth} ${c.low} TL, Aralık ${c.dec} TL. İkramiyeyi hangi aya almanın nete nasıl yansıdığını ${a('/prim-ikramiye-maas-hesaplama/', 'prim ve ikramiye hesaplayıcısında')} deneyebilirsiniz.</p>`,

  500000: (c) => `<h2>500 bin TL brüt: %40 dilimi ve beyanname</h2>
<p>Bu sayfadaki maaşların içinde iki eşiği birden geçen tek seviye bu. Yıllık brüt ${c.yearGross} TL, ${a(SRC.gvk, 'Gelir Vergisi Kanunu m.86')} kapsamındaki ${c.beyan} TL'lik tek işveren beyan sınırını aşıyor (${a(SRC.beyanHadleri, '2026 hadleri')}). Kümülatif vergi matrahı da Aralık'ta ${a(SRC.tarife, '2026 tarifesinin')} son dilimine giriyor. Aralık bordrosunda ücretin bir kısmı %40'tan vergileniyor.</p>
<p>Beyanname ne anlama geliyor? 2026'da aldığınız ücretler için Mart 2027'de yıllık gelir vergisi beyannamesi vermeniz gerekiyor. İşverenin yıl içinde kestiği ${c.tax} TL gelir vergisi beyannamede mahsup ediliyor. Tek işverenden alınan ücretlerde stopaj zaten aynı tarifeyle yapıldığı için ek vergi çoğu durumda çıkmıyor ya da küçük kalıyor. Ama başka geliriniz varsa, örneğin kira geliri ya da ikinci bir işverenden ücret, hepsi aynı beyannamede toplanıyor ve ek vergi bu noktada doğuyor.</p>
<p>Beyanname verenlerin yapabildiği bazı indirimler var. Belgelendirilen eğitim ve sağlık harcamaları, beyan edilen gelirin %10'unu aşmamak şartıyla matrahtan düşülebiliyor. Bağış ve yardımlar için de benzer sınırlar var. Beyanname yükümlülüğü bu yüzden yalnızca bir külfet değil. Harcamalarını belgeleyen biri için iade de doğurabilir.</p>
<p>Bu maaşta SGK primi tavanda sabitleniyor ve yıllık ${c.sgk} TL'de kalıyor. Bu, brütün yalnızca %${c.sgkShare}'i. Kesintilerin ağırlığı tamamen gelir vergisinde. Yıl başında %27 ile başlıyor, Nisan'da %35'e çıkıyor, Aralık'ta %40'a geçiyor. Ocak neti ${c.jan} TL iken Aralık'ta ${c.dec} TL'ye iniyor, yani ayda ${c.janDecGap} TL'lik bir fark oluşuyor.</p>
<p>İşverene maliyet aylık ortalama ${c.emp} TL. Tavanın üzerinde kalan maaş için işveren primi ödenmediğinden bu, brütün yalnızca %${c.empOver} fazlası. Daha düşük maaşlarda bu oran %20'nin üzerinde. Yan hak ve ikramiyeyi hangi ayda almanın beyan sınırına ve %40 dilimine etkisini ${a('/prim-ikramiye-maas-hesaplama/', 'prim hesaplayıcısında')} görebilirsiniz.</p>`
});

// Sayfaya özgü SSS (görünür metin ve FAQPage şeması).
export const SALARY_FAQ = Object.freeze({
  75000: (c) => [['75 bin TL brüt maaş en düşük hangi ayda ve kaç TL net olur?', `${c.lowMonth} ayında ${c.low} TL. Temmuz'da %27 dilimine geçildikten sonra net bu seviyeye yakın kalır.`],
    ['Asgari ücret istisnası 75 bin TL maaşa ne kadar katkı sağlar?', `Yılda ${c.ex} TL gelir ve damga vergisi daha az kesilir. Bu, aylık ortalama ${c.exMonthly} TL daha yüksek net demektir.`]],
  125000: (c) => [['125 bin TL brütle 5 yıl çalışan kaç TL kıdem tazminatı alır?', `2026'nın ikinci yarısındaki tavanla ${c.kidem5} TL. Brüt ücret tavanı aştığı için hesap tavandan yapılır.`],
    ['125 bin TL brütte ihbar tazminatı tavana takılır mı?', `Hayır. İhbar tazminatında tavan yoktur. 8 haftalık bildirim süresinde brüt karşılık yaklaşık ${c.ihbar8} TL'dir ve gelir vergisine tabidir.`]],
  150000: (c) => [['150 bin TL brüt kazanan işsizlik maaşı olarak kaç TL alır?', `Ödenek brüt asgari ücretin %80'iyle sınırlı olduğu için aylık ${c.unempCap} TL brüt alır. Bu tutardan yalnız damga vergisi kesilir.`],
    ['150 bin TL brüt maaşta Aralık neti neden düşer?', `Kümülatif matrah yılın son ayında %35 dilimine girer. Bu yüzden Aralık neti ${c.dec} TL'ye iner.`]],
  200000: (c) => [['200 bin TL brüt maaşta saatlik fazla mesai ücreti ne kadar?', `Normal saatlik ücret ${c.hour} TL, fazla mesai saati %50 zamla ${c.otHour} TL brüttür.`],
    ['Fazla mesai yılın hangi döneminde daha az net bırakır?', `%35 dilimine girilen Eylül'den sonra. 10 saatlik mesainin neti yıl sonunda yaklaşık ${c.ot10netLate} TL, Şubat'ta ${c.ot10netEarly} TL olur.`]],
  250000: (c) => [['250 bin TL brütte OKS kesintisi ayda kaç TL?', `Prime esas kazancın %3'ü olarak ayda ${c.oks} TL. Bu tutar net maaştan ayrıca kesilir.`],
    ['250 bin TL brüt maaş hangi aylarda vergi dilimi değiştirir?', `Şubat'ta %27, Ağustos'ta %35 dilimine geçilir. En düşük net ${c.lowMonth} ayında ${c.low} TL olur.`]],
  300000: (c) => [['300 bin TL brüt maaş SGK tavanını aşıyor mu?', `Evet, ${c.overCeiling} TL aşıyor. Tavanın üstündeki kısma çalışan ve işveren primi kesilmez.`],
    ['300 bin TL brütte primsiz aylık SGK matrahı kaç TL?', `Tavana eşit, yani ${c.ceiling} TL. Emeklilik hesabına da bu tutar yansır.`]],
  350000: (c) => [['350 bin TL brüt maaşla toplam kredi kartı limiti en fazla ne kadar olabilir?', `Ortalama aylık net ${c.avg} TL üzerinden ilk yıl ${c.card2} TL, sonraki yıllarda ${c.card4} TL.`],
    ['350 bin TL brütte %35 dilimine ne zaman geçilir?', `Mayıs ayında. Yılın kalanında net ${c.dec} TL civarında kalır.`]],
  400000: (c) => [['400 bin TL brüt maaşla beyanname vermek gerekir mi?', `Ek ödeme yoksa hayır. Yıllık brüt ${c.yearGross} TL, ${c.beyan} TL'lik tek işveren sınırının altında. Sınıra ${c.beyanRoom} TL kalır.`],
    ['İkinci işten gelir varsa 400 bin TL maaşta ne değişir?', `İkinci ve sonraki işverenlerden alınan ücret ${c.beyan2} TL'yi geçer ve toplam ${c.beyan} TL'yi aşarsa beyanname gerekir.`]],
  500000: (c) => [['500 bin TL brüt maaşla beyanname verilir mi?', `Evet. Yıllık brüt ${c.yearGross} TL, ${c.beyan} TL'lik sınırı aştığı için 2026 ücretleri için Mart 2027'de beyanname verilir. Kesilen vergiler mahsup edilir.`],
    ['500 bin TL brütte %40 dilimine hangi ay girilir?', `Aralık ayında. O ay net ${c.dec} TL'ye iner.`]]
});
