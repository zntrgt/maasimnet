// Keep the calculation and the interpretation together. Figures are illustrative.
const cases = {
  'prim-net-hesaplama': [
    'Prim bordrosunu iki hesapla kontrol edin',
    'Aynı ay için önce primsiz, ardından primli hesap yapın. Örneğin primsiz banka ödemesi 78.200 TL, primle ödeme 104.450 TL ise elinize geçen ek tutar 26.250 TL olur. Brüt prim 40.000 TL ise bu örnekte her 100 TL primin 65,63 TL’si hesabınıza geçmiştir.',
    'Bu oranı aralık primine taşımayın. İki denemede de aynı ayı ve aynı önceki vergi matrahını kullanın. Ardından yıllık netleri karşılaştırın. Primden sonraki aylarda oluşan vergi farkını tek aylık banka hareketinde göremezsiniz.',
    'prim-ikramiye-maas-hesaplama','Primin sonraki bordrolara etkisini inceleyin'
  ],
  'sgk-tavani-hesaplama': [
    'Prim için tavanda ne kadar yer kaldı?',
    'Örneğin bordronuzda o ay için geçerli tavana 12.000 TL kalmış olsun. Prime tabi 35.000 TL ikramiyenin 12.000 TL’si mevcut boşluğu doldurur. Tavana sığmayan 23.000 TL’yi banka hesabınıza yatacak tutar gibi okumayın.',
    'Takip eden bordrolarda önceki aydan devreden prime esas kazanç satırına bakın. Ödemenin ücret veya ücret dışı ödeme olarak nasıl sınıflandırıldığını bordro birimine sorun. Gelir vergisini kontrol ederken ayrıca kümülatif matrahı izleyin.',
    'prim-net-hesaplama','Aynı ödemenin net farkını hesaplayın'
  ],
  'yan-haklar-hesaplama': [
    'Günlük yemek kartının yıllık değerini karşılaştırın',
    'Çalışılan gün başına 300 TL yüklenen bir kart, 22 günlük ayda 6.600 TL, izin nedeniyle 14 gün çalışılan ayda 4.200 TL sağlar. Yılda 230 gün yükleme yapılırsa toplam 69.000 TL olur. İlk ayı 12 ile çarpmak bütçeyi 10.200 TL fazla gösterir.',
    'Kartın tamamını harcayabiliyor musunuz? Teklifte yemek zaten net pakete eklenmişse ikinci kez eklemeyin. Bordro kesintilerini değerlendirirken nakit, kart ve servis uygulamasını ayrı kaydedin.',
    'maas-teklifi-karsilastirma','Teklifleri yıllık tutarlarla yan yana koyun'
  ],
  'giydirilmis-brut-ucret-hesaplama': [
    'Bordroya dahil edilmiş yardımı iki kere saymayın',
    'Örnek bordroda çıplak brüt 48.000 TL, düzenli aylık yemek 3.000 TL ve yol 1.500 TL olsun. Bu iki yardımın hesaba dahil olduğu varsayımıyla aylık toplam 52.500 TL olur. Bordro toplamı olan 52.500 TL’yi başlangıç ücreti olarak girip yardımları da eklerseniz 57.000 TL bulursunuz.',
    'Yıllık ikramiyeyi aylık ücret satırına tam tutarıyla eklemeyin. Ödeme dönemini, düzenliliğini ve hangi tarihlere ait olduğunu işveren dökümünden kontrol edin. Kıdem hesabında çıkış tarihindeki tavanı ayrıca karşılaştırın.',
    'kidem-tazminati-hesaplama','Çıkış tarihine göre kıdemi kontrol edin'
  ],
  'bes-hesaplama': [
    'Birikimin hangi kısmını siz yatırdınız?',
    'İlk 6 ay 2.000 TL, sonraki 6 ay 3.000 TL yatırdıysanız yıllık kişisel katkınız 30.000 TL olur. Başlangıç bakiyesi sıfır olan ve ara çekim yapılmayan bir örnekte kişisel fon hesabınız 32.400 TL gösteriyorsa yatırımlarınızla arasındaki fark 2.400 TL’dir.',
    'Devlet katkısı hesabını bu karşılaştırmanın dışında tutun. Ödemeler farklı tarihlerde yapıldığı için 2.400 TL’yi toplam katkıya bölmek fonun yıllık getirisini vermez. Ayrılmayı planlıyorsanız şirketinizden aynı gün için ayrılma dökümü alın.',
    'bes-stopaj-hesaplama','Ayrılma dökümünü ayrı kalemlerle değerlendirin'
  ],
  'bes-stopaj-hesaplama': [
    'Ayrılma formunda hangi rakamı kullanacaksınız?',
    'Kendi yatırdığınız toplam katkı 120.000 TL ve kişisel fon bakiyesi 154.000 TL ise bu bölümdeki fark 34.000 TL’dir. Devlet katkısı dahil genel toplamı kişisel fon bakiyesi yerine yazarsanız aynı parayı iki kez hesaba katabilirsiniz.',
    'Şirketten kişisel katkı, kişisel bakiye, devlet katkısı ana parası ve devlet katkısı bakiyesini aynı tarih için isteyin. Hak ediş uygulanmış bir rakama tekrar hak ediş oranı uygulamayın. Kısmi çekim geçmişiniz varsa nihai tutarı şirketin ayrılma teklifinden kontrol edin.',
    'bes-hesaplama','Katkı planını gözden geçirin'
  ],
  'emeklilige-kadar-param-yeter-mi': [
    'Birikimin tamamını aylık harcamaya ayırırsanız ne olur?',
    '480.000 TL birikim, 32.000 TL gider ve 12.000 TL düzenli gelirle aylık açık 20.000 TL olur. Sabit fiyatla ve getirisiz hesapta birikim 24 ay yeter. Taşınma için 60.000 TL ayırırsanız kullanılabilir tutar 420.000 TL’ye, süre 21 aya düşer.',
    'İlk aylığa 23 ay varsa ikinci durumda iki ay için 40.000 TL eksik kalır. Beklenen kıdem henüz ödenmediyse ilk ayın kullanılabilir parasına eklemeyin. Başlangıç bakiyesini sadece erişebildiğiniz kaynaklarla tekrar deneyin.',
    'emeklilige-bes-yil-kala','Bekleme döneminin bütçesini hazırlayın'
  ],
  'emekli-olmak-mi-calismak-mi': [
    'İki seçeneği aynı tarihte karşılaştırın',
    'Altı ay boyunca bir seçenekte aylık net 45.000 TL, diğerinde 66.000 TL gelir bekliyorsanız aradaki toplam fark 126.000 TL olur. Çalışmaya bağlı aylık ulaşım ve bakım gideri 6.000 TL ise altı ay için kalan fark 90.000 TL’ye iner.',
    'İki seçenek de aynı kıdem tutarını farklı tarihlerde veriyorsa bu tutarı bir tarafın kalıcı kazancı saymayın. Her iki ödemenin de gerçekleştiği bir bitiş tarihi seçin. İlk ödemenin gecikmesi halinde ara aylardaki nakit ihtiyacını ayrıca kontrol edin.',
    'emeklilige-kadar-param-yeter-mi','Ödeme gecikirse birikimin kaç ay yeteceğini ölçün'
  ],
  'kademeli-emeklilik-maliyeti': [
    'Bekleme süresi değişirse bütçeniz nasıl etkilenir?',
    'Aylık gideri 38.000 TL, düzenli geliri 23.000 TL olan bir hanenin aylık açığı 15.000 TL’dir. Sabit fiyat ve sıfır getiri varsayımıyla 30 aylık bekleme 450.000 TL, varsayımsal 18 aylık bekleme 270.000 TL gerektirir.',
    '180.000 TL fark yalnızca süre varsayımından doğar. Bu tutar bir ödeme vaadi değildir. Bütçenizi önce yürürlükteki koşullara göre kurun. Bir öneri için süreyi değiştirdiğinizde diğer girdileri sabit bırakın.',
    'emadder-ve-tbmm-teklifleri','Önerinin kapsamını ve yasama aşamasını kontrol edin'
  ],
  '1999-sonrasi-emeklilik-sartlari': [
    'Hizmet dökümünden hangi tarihi almalısınız?',
    'Örneğin ilk kaydınız 1998 yılında staj, ilk uzun vadeli priminiz 2001 yılında çalışma nedeniyle görünüyorsa iki tarihi ayrı not edin. Sadece ilk satıra bakarak 1998 yılına ait koşulları seçmek sonucu değiştirebilir. SGK’dan emeklilik hesabında esas alınan başlangıcı teyit edin.',
    'Dökümde hem 4/a hem 4/b hizmetleri varsa her statüdeki günleri ve çakışan tarihleri listeleyin. Aynı ayı iki kez toplamayın. Statünüz netleşene kadar tek statülü araçtan çıkan tarihi işten ayrılma kararı için kullanmayın.',
    'emeklilik-hesaplama','Teyit edilen başlangıçla kalan süreyi hesaplayın'
  ],
  '2000-2008-emeklilik-tablosu': [
    '2008 satırında gün ve ay neden önemli?',
    'İki kişinin sigorta başlangıçları 30 Nisan 2008 ve 1 Mayıs 2008 olsun. Yalnızca yılı karşılaştırırsanız aynı satırı seçersiniz. Buradaki tablo ilk tarihi kapsar. İkinci tarih için tam giriş gününü kullanarak genel hesaplamaya geçin.',
    'Mevcut koşul sütunundaki yaşı önerideki gün sayısıyla birleştirmeyin. Her seçeneğin yaş ve gün koşulunu kendi içinde değerlendirin. Hizmet dökümündeki gün sayısını ve hangi tarih itibarıyla geçerli olduğunu ayrıca kaydedin.',
    'emeklilik-hesaplama','Tam giriş tarihiyle kontrol edin'
  ],
  'primim-doldu-yasimi-bekliyorum': [
    'Yaş dolduğunda diğer şartlar da tamam mı?',
    'Örnek bir hizmet hesabında gün şartı bugün, yaş şartı 10 Mart 2030 ve seçilen yoldaki sigortalılık süresi 1 Ekim 2031 tarihinde tamamlansın. Üç koşulun birlikte arandığı bu örnekte mart ayını hedeflemek bekleme bütçesini yaklaşık 19 ay kısa bırakır.',
    'Her emeklilik yolu için bu tarihleri ayrı satırda yazın. Yeni prim ödemeden tamamlanabilecek yolları ayırın. Son çalışma günü ile ilk aylığın hesabınıza geçtiği gün arasındaki giderleri ayrıca planlayın.',
    'emeklilige-kadar-param-yeter-mi','Maaşsız dönemin açığını hesaplayın'
  ],
  'emeklilige-bes-yil-kala': [
    'Yılda bir gelen faturaları aylık plana katın',
    'Ayda 42.000 TL düzenli harcama, yılda 36.000 TL sigorta ve 24.000 TL bakım gideri olan bir hanenin ortalama aylık ihtiyacı 47.000 TL’dir. Beklenen gelir 37.000 TL ise bugünkü fiyatlarla beş yıllık açık 600.000 TL olur.',
    'Sigorta ve bakımı unutmak tahmini 300.000 TL eksiltir. Faturaların ödeme aylarını takvime ekleyin. Gelir başlamadan önceki ayları ayrı hesaplayın. Her yıl gerçekleşen giderlerle planı yenileyin ve birikimi satmadan kullanabileceğiniz nakdi ayırın.',
    'emekli-olmak-mi-calismak-mi','İki çıkış seçeneğinin gelirlerini karşılaştırın'
  ],
  'emadder-ve-tbmm-teklifleri': [
    'Bir teklifin sizi kapsadığını nasıl kontrol edersiniz?',
    '18 Aralık 2026 kontrolünde <a href="https://www.tbmm.gov.tr/Yasama/KanunTeklifi/c62e8c7b-8cca-4343-a837-01a274f792c1">2/4140 sayılı teklif</a> 8 Eylül 1999 öncesinde sigortalı olan belirli grupların aylık koşullarıyla ilgilidir. <a href="https://www.tbmm.gov.tr/Yasama/KanunTeklifi/62a3f8d5-c647-42c7-87ac-01a27ed3cfb4">2/4144 sayılı teklif</a> ise en düşük emekli aylığını net asgari ücretle ilişkilendirmeyi amaçlar. İki kayıtta da durum komisyonda görünüyordu.',
    '2002 girişli bir çalışan bu kayıtlardan yeni bir emeklilik yaşı çıkaramaz. Bir haber okuduğunuzda esas numarasını, kapsanan sigortalıları ve son durumu TBMM kaydından karşılaştırın. Kanunlaşırsa Resmî Gazete’deki yürürlük maddesine ve geçiş hükümlerine bakın.',
    'kademeli-emeklilik','Mevcut koşulları ve dernek önerisini ayrı inceleyin'
  ]
};

export function decisionExample(key) {
  const [title, example, interpretation, path, label] = cases[key];
  return `<section class="decision-example"><h2>${title}</h2><p>${example}</p><p>${interpretation}</p><p><a href="/${path}/">${label}</a></p></section>`;
}
