# 2027 geçişi — öneri (henüz uygulanmadı)

- Resmî standart bordro parametreleri ve istisna kuralları doğrulanmadan ana sayfanın 2026 H1/title ve hesaplama yılı değişmez. Bakanlık duyurusu tek başına tam resmî bordro değildir.
- Tam resmî geçişte 2026 hesaplama motoru ve kendi kaynak kayıtlarıyla /2026-maas-hesaplama/ adresinde kalıcı arşiv oluşturulur. Arşiv 2027 verilerini kullanmaz. Kendi canonical, H1, title, dateModified ve sitemap lastmod değerleri olur.
- Ana sayfanın hesaplayıcısı, H1/title, açıklama ve şemaları doğrulanmış 2027 motoruna taşınır. /2027-maas-hesaplama/ ile aynı arama niyetini paylaşacak iki sayfa için kanonik/yönlendirme kararı ayrıca onaylanır; mevcut URL bu PR'da değişmez.
- Hesaplama araçları merkezindeki geçmiş yıl listesine 2026 eklenir; eski yılların URL'leri ve footer bağlantıları korunur. 2026 arşivine bağlanan örnek ve içerikler doğru yılı kullanır.
- Geçiş PR'ında tüm 12 ay için kuruş bazında motor testleri, beş duyuru fixture modu, canonical/sitemap ve canlı smoke kontrolü tamamlanır. Gerçek resmî kaynaklar doğrulanmadan hiçbir örnek veri yayınlanmaz.

Bu PR yalnız Prompt 9'un 2026 ana sayfası ve UX düzenlemelerini uygular.
