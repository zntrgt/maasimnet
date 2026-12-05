# 2027 asgari ücret karar günü — güncelleme kontrol listesi (P0)

Hedef: doğrulanmış resmî açıklamadan sonraki ilk 6 saat içinde ilgili sayfalarda açıklanan değerleri yayımlamak. Henüz yayımlanmayan parametreleri tahmin olarak tutmak. T0, ilk doğrulanmış açıklamanın zamanıdır; bütün saatler Türkiye saatidir. Aşağıdaki zaman aralıkları operasyon hedefidir, resmî açıklama takvimi değildir.

## 0. Karar gününden önce bitmiş olmalı

Hedef: 12–15 Aralık 2026. PR #148 sonrası ayrı teknik PR (Prompt 5A), Prompt 6'dan önce. Aşağıdaki kutular yalnızca kod, test ve canlı dağıtım doğrulandıktan sonra işaretlenir.

- [ ] Dinamik sütun başlıkları: asgari ücret resmî olursa tüm preset'ler resmî asgari ücreti kullanır; başlıklarda eski +%20/+%30/+%40 asgari ücret varsayımı kalmaz. Vergi dilimleri tahminse örneğin “Resmî asgari ücret · dilimler +%20”; resmî eşikler için tahmin etiketi kullanılmaz. Kişisel zam oranları ayrı kalır.
- [ ] Tam resmî bordro modu: bekleyen, kısmen resmî ve tamamen resmî durumlar merkezi kayıtlardan üretilir. Vergi oranları, istisnalar, primler, SGK sınırları, diğer motor girdileri ve geçerlilik dönemleri doğrulanmadan resmî mod açılmaz. Title, meta, OG/Twitter, H1, GEO cevap, preset, giriş etiketleri, tablolar, SSS, kaynaklar ve sonuç metinleri tutarlı olur; sonradan çalışan scriptler bunları eski metne döndürmez.
- [ ] Asgari ücret interaktif hesaplayıcısında 2027 geçişi: resmî brüt/net, prim kesintileri, günlük/saatlik karşılık ve dönem toplamı doğru yıla bağlanır. 2026 arşiv içeriği korunur; 2027 başlığı altında 2026 sonucu gösterilmez.
- [ ] Uçtan uca build testi: üretim verisine dokunmadan yalnızca test fixture ile bekleyen, kısmen resmî ve tamamen resmî modları tam build ve post-process zincirinden geçir; tek merkezi değer değişikliğinin /veriler/2027/, /2027-maas-hesaplama/ ve /asgari-ucret-hesaplama/ çıktısına yansıdığını doğrula. Eksik veya geçersiz resmî kayıtta güvenli hata, JS açık/kapalı tablolar ve mobil hesaplama dahil. Fixture rakamları asla canlıya çıkmaz.
- [ ] Ek uyumluluk kontrolü: CSV için UTF-8 BOM ve Türkçe karakter/kolon ayrımı testi; Google E-Tablolar'da mevcut CSV'nin düzgün açıldığı görüldü, Excel testi henüz yapılmadı.
- [ ] Test PR'ı merge edildi, CI yeşil, Cloudflare dağıtımı ve canlı smoke doğrulandı; karar günü çalışacak kişinin repo/Cloudflare/Search Console erişimi mevcut.
- [ ] Dört zorunlu teknik işten biri açık ise karar günü tam resmî mod etkinleştirilmez; doğrulanmış parametrelerin veri sayfasında ve güvenli kısmi modda yayımlanması önceliklendirilir.

## 1. T0–30 dakika — resmî kaynağı doğrula

- [ ] Açıklamanın tarih/saatini, kurumunu, belge başlığını, karar veya tebliğ numarasını, doğrudan belge URL'sini ve geçerlilik başlangıcı/bitişini kaydet.
- [ ] [Resmî Gazete](https://www.resmigazete.gov.tr/) kararını ve [ÇSGB](https://www.csgb.gov.tr/) açıklamasını karşılaştır; aylık/günlük brüt ve aylık netin aynı dönem ve çalışan kapsamına ait olduğunu kontrol et.
- [ ] Net ücretin hangi prim, gelir/damga vergisi istisnası ve yuvarlama esasına dayandığını doğrula; yalnızca brütten türetilen tutarı resmî net diye kaydetme.
- [ ] [SGK](https://www.sgk.gov.tr/) ve [GİB](https://www.gib.gov.tr/) belgelerinden SGK taban/tavan, ücret gelir vergisi tarifesi (dört eşik ve tüm oranlar), damga vergisi, işçi/işveren primleri ve istisnaları kontrol et.
- [ ] Kıdem tavanı için ilgili resmî dönem belgesini ayrıca kontrol et; açıklanmamışsa 2027 tavanını tahminle doldurma.
- [ ] Basın açıklaması ile yayımlanmış karar arasında fark varsa kesinleşme durumunu açıkça yaz; ÇSGB duyurusu doğrulanmışsa iki ücret kaydını duyuruldu durumuyla kaydet; Resmî Gazete yayımına kadar kesinleşmiş sayma. Resmî Gazete yayımlandığında kaynak, tarih ve durum alanlarını güncelle; farklılık varsa tutarı düzelt.
- [ ] YDO'nun 2026 yılı yeniden değerleme oranı olduğunu, 2027 bordro tarifesinin kendisi olmadığını koru; bunu 16 bordro parametresi sayacına dahil etme.

## 2. T+30–90 dakika — merkezi veri kaydı ve mod seçimi

- [ ] Güncel main'den ayrı karar günü branch'i aç. Son başarılı canlı SHA'yı ve dağıtımı geri dönüş noktası olarak kaydet; doğrudan main'e push yapma.
- [ ] `src/data-2027.js` içindeki `PARAMETERS_2027` kayıtlarını yalnızca doğrulanmış belgelerle doldur. Her açıklanan kayıt için `value`, `unit`, `status: 'aciklandi'`, `effective_from`, `source_name`, `source_url`, `source_date`, `last_checked` alanlarını doldur. Geçerlilik bitişini belgeye göre kontrol et; gelecekte başlayacak veriyi yanlış döneme uygulama.
- [ ] Brüt/net: `asgari_ucret_brut`, `asgari_ucret_net`; aylık SGK sınırları: `sgk_taban`, `sgk_tavan`; kıdem: `kidem_tavani`. Parasal değerleri tam sayı kuruş olarak gir.
- [ ] Vergi eşikleri: `gv_esik_1`–`gv_esik_4`; pozitif ve artan olmalı. Vergi oranlarını ve istisnaları Prompt 5A'da hazırlanan gerçek motor şemasına göre doğrula. Prim ve vergi oranları ppm (yüzde × 10.000), YDO bps (yüzde × 100); birimleri karıştırma.
- [ ] `damga_vergisi`, `sgk_isci`, `sgk_isveren_imalat`, `sgk_isveren_diger`, `sgk_isveren_indirimsiz`, `issizlik_isci`, `issizlik_isveren` alanlarını belge ve ilgili çalışan/işveren kapsamıyla eşleştir. İndirim veya teşvikleri varsayımla resmî sayma.
- [ ] ÇSGB duyurusu için `status: 'duyuruldu'` ve doğrulanmış ÇSGB kaynağı kullan. Açıklanmayan kayıtlar `value: null`, `status: 'bekleniyor'` olarak kalsın. Senaryo değerleri ayrı ve açıkça tahmini olsun. Kaynak tarihini yayın tarihiyle, kontrol tarihini son gerçek incelemeyle karıştırma.
- [ ] `ASGARI_UCRET_2027_RESMI` bayrağının iki doğrulanmış asgari ücret kaydından otomatik türediğini kontrol et; elle true yapma. Diğer resmî mod koşullarının gerçek motor girdilerinden türediğini doğrula.
- [ ] Mod seçimi: hiç bordro parametresi açıklanmamışsa tahmin; bazıları açıklanmışsa kısmen resmî (resmî değerler kilitli, eksikler tahmini); bütün gerekli bordro kuralları doğrulanmışsa tamamen resmî. Sayaç tek başına tam resmî mod izni değildir; kıdem tavanı ayrı hesaplayıcıya aittir.

## 3. T+90–150 dakika — sayfa çıktıları

- [ ] /2027-maas-hesaplama/: açıklanan değerler gerçek hesapta kullanılır; bilinmeyen değerlerin tahmini etiketi kalır. Dinamik sayaç, GEO, uyarı şeridi, gelişmiş ayarlar, aylık/karşılaştırma/Ocak tabloları ve SSS birbirini doğrular. Kısmi modda “Resmî Parametrelerle” title kullanılmaz.
- [ ] Yalnızca tüm gerekli bordro parametreleri ve kuralları doğrulandığında /2027-maas-hesaplama/ title: `Brütten Nete 2027 Maaş Hesaplama: Resmî Parametrelerle | Maaşım.net`.
- [ ] Aynı koşulda, belirtilen kaynak dayanağı gerçekten Resmî Gazete ise meta: `2027 asgari ücret, vergi dilimleri ve SGK tavanıyla brüt maaşının netini 12 ay boyunca hesapla. Parametreler Resmî Gazete'ye göre güncellendi.` Aksi hâlde kaynak ifadesi gerçek dayanağa uygun olmalı. OG/Twitter ve JSON-LD de uyumlu olmalı.
- [ ] Tam resmî modda eski tahmin uyarıları ve resmî parametreye ait “Tahmini” etiketleri kaldırılır; kişisel zam örneklerinin varsayım olduğu ve bordro/danışmanlık sınır notu korunur.
- [ ] /asgari-ucret-hesaplama/: title, H1, üst etiket, meta/OG, kaynak, dönem ve interaktif sonuç aynı 2027 resmî kaydına bağlı; aylık brüt/net, günlük, 225 saatlik, 1–12 aylık toplam kontrol edildi. 2026 arşivi korunuyor.
- [ ] /veriler/2027/: açıklanan değer, durum, kaynak, geçerlilik ve kontrol tarihi kayıtlarla birebir; 0/16 veya güncel X/16 sayaç YDO hariç. CSV aynı verileri içeriyor, indirilebiliyor ve Türkçe karakterler düzgün. /veriler/ ana hub'ındaki eski “henüz açıklanmadı” ifadelerini duruma göre güncelle.
- [ ] /kidem-tazminati-hesaplama/ ve /tazminat-hesaplama/: kıdem tavanı yalnızca yeni dönem belgesi varsa değiştirilir; fesih tarihine göre doğru tavan seçilir. Yeni tavan bekleniyorsa 2026 değerini 2027 resmî tavanı gibi sunma.
- [ ] Ana sayfa (/): 2026 hesaplarını yanlışlıkla 2027'ye çevirme; yıl ve geçerlilik dönemi net olmalı, 2027 aracı bağlantısı güncel kalmalı. Varsayılan yıl değişecekse ancak tam doğrulanmış motor ve açık yıl seçimiyle değiştir.
- [ ] Bağlantılı işveren maliyeti, vergi, kıdem, zam ve blog sayfalarında eski kesinlik iddialarını kontrol et. Yalnızca gerçekten etkilenen sayfaları değiştir; tarihsel veriyi koru, URL/canonical değiştirme.

## 4. T+150–240 dakika — testler ve tarih kontrolü

- [ ] Mevcut kuruş bazlı motorla, doğrulanmış kaynakların brüt/net referansını ve bağımsız kesinti kontrolünü karşılaştır. Asgari ücret ve bir kuruş altı/üstü, SGK tavanı ve bir kuruş altı/üstü, vergi eşiklerinin altı/üstü, yıl içi kümülatif geçiş ve Aralık sonuçlarını test et.
- [ ] 50.000, 60.000, 75.000, 100.000, 125.000 ve 150.000 TL brüt örnekleri için Ocak, Aralık, aylık ortalama, yıllık net ve işveren maliyetini doğrula. Asgari ücret altında kalan örnekleri geçerli tam zamanlı bordro diye gösterme.
- [ ] 50.000 TL 2026 brüt üzerinden %27/%30/%35 kişisel zam karşılaştırması; doğrudan 2027 girişinde brüt-net ve net-brüt çözümü; özel oran; preset reset ve resmî alan kilitlerini kontrol et. Aynı tutarın build çıktısı ve JS sonucu eşleşmeli.
- [ ] Kıdem tavanı değiştiyse dönem sınırında fesih testi; tavan altı/üstü ücret ve damga vergisini kontrol et.
- [ ] `content/site-metadata.js` ve Prompt 6 sonrasında kullanılan gerçek tarih kaynağında yalnızca değişen sayfaların `modifiedAt` tarihini güncelle. `reviewedAt`/parametre `last_checked` gerçek kontrolü yansıtsın; ilk yayın tarihi değişmesin. Build zamanını toplu güncelleme tarihi yapma.
- [ ] Görünen son güncelleme, article:modified_time, JSON-LD dateModified ve sitemap lastmod aynı değişiklik tarihini göstersin. Sitemap'te yalnızca gerçekten değişen URL'lerin lastmod'u değişsin; değişmeyen tarihsel sayfaları önceki sitemap ile karşılaştır.
- [ ] Repo kökünde `npm ci`, `npm test`, `npm run build` ve `npm run verify` çalıştır. Özellikle `npm run verify:2027-estimate`, `npm run verify:minimum-wage-calculator`, `npm run verify:termination-calculators`, `npm run verify:official-facts`, `npm run verify:content-dates`, `npm run verify:meta`, `npm run verify:structured-data`, `npm run verify:technical-seo`, `npm run verify:query-ownership`, `npm run smoke` sonuçlarını kaydet.
- [ ] Önceki tahmin değerlerine sabitlenmiş assert'leri kaldırmak yerine bekleyen/kısmi/tam resmî fixture'larla her modu ayrı doğrula. Fixture'lar, kaynak linkleri veya test değerleri canlı veri kaydına sızmamalı.
- [ ] Ham HTML (JS kapalı) tablo ve kaynakları; JS açık brüt/net, 390×844 mobil ve masaüstü sonuçlarını kontrol et. Kaynak veya hesap farkı, kırmızı test, yanlış dönem/etiket varsa merge yok; doğruluğu altı saat hedefinden üstün tut.

## 5. T+240–300 dakika — PR, dağıtım ve canlı kontrol

- [ ] PR açıklamasına değişen dosyaları, resmî kaynak URL'lerini, açıklanan/bekleyen alanları, test sonuçlarını ve etkilenen URL listesini ekle. Diff incelemesi ve son commit CI yeşil olmadan merge etme.
- [ ] GitHub Actions'ta merge SHA'sına ait Test and build, Deploy to Cloudflare ve Production UX smoke işlemlerinin başarıyla tamamlandığını doğrula.
- [ ] Canlı URL'leri taze oturumda aç; HTTP 200, canonical, indexlenebilirlik, title, H1, kaynak ve güncel hesap sonuçlarını kontrol et. CDN/önbellek nedeniyle eski sürüm görünüyorsa yeni dağıtımı doğrulamadan indeks isteği gönderme.
- [ ] CSV URL'sinin indirildiğini, kodlamasını ve değerlerini kontrol et: https://maasim.net/veriler/2027/parametreler.csv. Ham HTML ve canlı hesaplama sonuçlarını build ile karşılaştır.
- [ ] Yanlış veri canlıya çıktıysa indeks isteği gönderme; son güvenli sürümü geri yükle veya hatalı merge'i PR ile revert et. Sebebi kaydet, düzeltmeyi test ederek tekrar yayımla.

## 6. T+300–360 dakika — Search Console ve kapanış

- [ ] [Google Search Console](https://search.google.com/search-console) maasim.net mülkünde öncelikle /veriler/2027/ ve /2027-maas-hesaplama/ için URL Denetimi → Canlı URL'yi test et → Dizine eklenmesini iste.
- [ ] /asgari-ucret-hesaplama/, /kidem-tazminati-hesaplama/, /tazminat-hesaplama/, /veriler/ ve ana sayfa (/) dahil gerçekten değişen diğer indexlenebilir HTML URL'leri için aynı işlemi yap. Değişmeyen sayfalara veya CSV'ye ayrı indeks isteği gönderme.
- [ ] https://maasim.net/sitemap.xml erişilebilir; ilgili URL'lerin güncel lastmod ve canonical değerleri doğru. GSC isteğinin kabulü dizine eklendiği anlamına gelmez; durumu kaydet.
- [ ] Operasyon kaydı: açıklama zamanı, kaynaklar, branch/PR, merge SHA, CI/deploy bağlantıları, canlı kontrol sonuçları, GSC istek zamanı ve açık kalan parametreler. Eksik doğrulama varsa açıkça not et; otomatik olarak tamamlandı sayma.
- [ ] Daha sonra açıklanan her parametre için aynı kaynak → merkezi kayıt → test → PR → dağıtım → GSC döngüsünü tekrarla. Tam resmî moda ancak gerekli tüm girdiler doğrulandıktan sonra geç.
