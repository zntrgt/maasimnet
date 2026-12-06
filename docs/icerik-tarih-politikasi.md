# İçerik tarihi politikası

Sayfanın metni, tablosu veya hesaplamada kullanılan parametreleri değiştiğinde yalnız ilgili sayfanın `modifiedAt` kaydı güncellenir. Stil, footer, ortak bileşen veya build tarihi tek başına bu kaydı değiştirmez.

Merkezi kaynak `content/site-metadata.js` içindeki `getPageMetadata()` fonksiyonudur. H1 altındaki Son güncelleme, HTML meta etiketleri, JSON-LD dateModified ve sitemap lastmod bu kayıttan gelir. Kaynak belgenin yayın tarihi ve veri kontrol tarihi ayrı kavramlardır; parametre kontrolü ilgili veri dosyasının kayıtlı kontrol tarihinden gösterilir. Bilinmeyen tarihler üretilmez.

`npm run verify:content-dates` nihai dist çıktısını ve sitemap URL'lerini karşılaştırır; en az 20 URL doğrulanmalıdır. Ortak şablon değişiklikleri nedeniyle sayfa tarihleri topluca ileri alınmaz.
