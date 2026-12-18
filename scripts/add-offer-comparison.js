import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const details = prefix => `<details><summary>Yıllık prim ve yan hak ayrıntıları</summary>
<p>Yalnız bu paketin geçerli olduğu aylar hesaba katılır. Aynı tutarı iki alana eklemeyin.</p>
<div class="compare-field"><label for="${prefix}-bonus">Tek seferlik brüt prim (TL)</label><input id="${prefix}-bonus" data-compare-input inputmode="decimal" value="0"></div>
<div class="compare-field"><label for="${prefix}-month">Prim ayı</label><select id="${prefix}-month" data-compare-input>${Array.from({length:12},(_,i)=>`<option value="${i}">${i+1}. ay</option>`).join('')}</select></div>
<div class="compare-field"><label for="${prefix}-taxable">Ücret niteliğindeki aylık brüt nakit hak (tamamı vergi ve SGK’ya tabi)</label><input id="${prefix}-taxable" data-compare-input inputmode="decimal" value="0"></div>
<p>İşyerinde yemek verilmiyorsa günlük brüt nakit yemek ve yol yardımlarını aşağıya yazın. Aylık yan hak alanına tekrar eklemeyin. Gün sayısı her aktif ay için aynı varsayılır.</p>
<div class="compare-field"><label for="${prefix}-food">Günlük nakit yemek (TL)</label><input id="${prefix}-food" data-compare-input inputmode="decimal" value="0"></div>
<div class="compare-field"><label for="${prefix}-road">Günlük nakit yol (TL)</label><input id="${prefix}-road" data-compare-input inputmode="decimal" value="0"></div>
<div class="compare-field"><label for="${prefix}-days">Aylık fiilî gün (0–28)</label><input type="number" id="${prefix}-days" min="0" max="28" step="1" data-compare-input value="22"></div>
<div class="compare-field"><label for="${prefix}-early">1–16 Nisan çalışma günü (nisanda geçerliyse)</label><input type="number" id="${prefix}-early" min="0" max="16" step="1" data-compare-input value="12"></div>
<p>Nakit yol tamamen matraha girer. Nakit yemek istisnası fiilî günler ve 17 Nisan geçişine göre hesaplanır. Diğer net hakları aylık yan hak değerine yazın.</p>
</details>`;

const page = `<!doctype html>
<html lang="tr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Maaş Teklifi Karşılaştırma 2026 | Maaşım.net</title>
<meta name="description" content="Mevcut maaşınla yeni iş teklifini; yıllık net gelir, aylık ortalama net, vergi dilimi ve toplam paket açısından karşılaştır.">
<link rel="canonical" href="https://maasim.net/maas-teklifi-karsilastirma/">
<link rel="stylesheet" href="/assets/styles.css">
<style>
.compare-shell{width:min(1180px,calc(100% - 32px));margin:0 auto;padding:48px 0 80px}.compare-hero{max-width:850px;margin-bottom:28px}.compare-hero h1{font-size:clamp(38px,6vw,68px);line-height:1.02;margin:10px 0 16px;color:#222222}.compare-hero p{font-size:18px;line-height:1.7;color:#5c5c5c}.compare-notice{padding:14px 16px;border:1px solid #99f6e4;background:#f0fdfa;border-radius:14px;color:#115e59;font-weight:700}.compare-grid{display:grid;grid-template-columns:1fr 1fr;gap:20px;margin-top:24px}.compare-card{background:#fff;border:1px solid #dbe4ef;border-radius:20px;padding:24px;box-shadow:0 12px 35px rgba(15,23,42,.06)}.compare-card h2{margin:0 0 18px;color:#222222}.compare-field{display:grid;gap:7px;margin-bottom:15px}.compare-field label{font-weight:800;color:#484848;font-size:14px}.compare-field input,.compare-field select{min-height:48px;border:1px solid #dddddd;border-radius:11px;padding:0 13px;font:inherit;background:#fff}.compare-results{margin-top:24px}.compare-metrics{display:grid;grid-template-columns:repeat(4,1fr);gap:14px}.compare-metric{padding:20px;border-radius:18px;background:#222222;color:#fff}.compare-metric small{display:block;opacity:.75;font-weight:700;margin-bottom:8px}.compare-metric strong{font-size:clamp(21px,3vw,31px)}.compare-verdict{margin:18px 0;padding:22px;border-radius:18px;background:#0f9f8f;color:white;font-size:21px;font-weight:850}.compare-table{width:100%;border-collapse:collapse}.compare-table th,.compare-table td{padding:14px;border-bottom:1px solid #ebebeb;text-align:left}.compare-table th{color:#5c5c5c}.compare-actions{display:flex;justify-content:flex-end;margin-top:18px}.compare-actions button{border:0;border-radius:11px;padding:12px 16px;font-weight:800;cursor:pointer}.privacy-note{margin-top:16px;color:#6a6a6a;font-size:14px}@media(max-width:850px){.compare-grid,.compare-metrics{grid-template-columns:1fr}.compare-shell{padding-top:30px}.compare-table{font-size:14px}}
</style>
<script type="application/ld+json">{"@context":"https://schema.org","@type":"WebApplication","name":"Maaş Teklifi Karşılaştırma","applicationCategory":"FinanceApplication","operatingSystem":"Web","url":"https://maasim.net/maas-teklifi-karsilastirma/"}</script>
</head>
<body>
<main class="compare-shell">
<section class="compare-hero"><span>İŞ DEĞİŞİKLİĞİ KARAR ARACI</span><h1>Maaş tekliflerini gerçek yıllık net gelirle karşılaştır</h1><p>Mevcut maaşınla yeni teklifini aynı bordro motorunda karşılaştır; aylık ortalama net, yıllık toplam net, yan haklar, işveren maliyeti ve vergi dilimine giriş ayını birlikte gör.</p><div class="compare-notice">Hesaplama 2026 parametreleriyle yapılır. Hesaplama tarayıcında yapılır. Tutarları bu cihazda saklamayı ayrıca seçebilirsin.</div></section>
<p class="privacy-note">Dönem: Ocak–Aralık 2026. Yeni teklif başlangıcına kadar mevcut ücret kullanılır; kümülatif vergi matrahı yıl boyunca devam eder. İşveren değişiminde matrahın sıfırlanması ve yıllık beyanname ayrıca değerlendirilmelidir. <a href="/blog/is-teklifinin-yillik-degeri/">Başlangıç ayı ve yıllık fark rehberi</a></p>
<div id="comparison-status" role="status"></div><form id="comparison-form">
<div class="compare-grid">
<section class="compare-card"><h2>Mevcut paket</h2>
<div class="compare-field"><label for="current-mode">Maaş türü</label><select id="current-mode" data-compare-input><option value="gross">Brüt</option><option value="net">Net</option></select></div>
<div class="compare-field"><label for="current-salary">Aylık maaş</label><input id="current-salary" data-compare-input inputmode="decimal" value="150000"></div>
<div class="compare-field"><label for="current-extra">Aylık ek ödeme / prim</label><input id="current-extra" data-compare-input inputmode="decimal" value="0"></div>
<div class="compare-field"><label for="current-benefit">Aylık yan hak değeri</label><input id="current-benefit" data-compare-input inputmode="decimal" value="0"></div>
${details('current')}
</section>
<section class="compare-card"><h2>Yeni teklif</h2>
<div class="compare-field"><label for="offer-mode">Maaş türü</label><select id="offer-mode" data-compare-input><option value="gross">Brüt</option><option value="net">Net</option></select></div>
<div class="compare-field"><label for="offer-salary">Aylık maaş</label><input id="offer-salary" data-compare-input inputmode="decimal" value="200000"></div>
<div class="compare-field"><label for="offer-extra">Aylık ek ödeme / prim</label><input id="offer-extra" data-compare-input inputmode="decimal" value="0"></div>
<div class="compare-field"><label for="offer-benefit">Aylık yan hak değeri</label><input id="offer-benefit" data-compare-input inputmode="decimal" value="0"></div>
${details('offer')}
<div class="compare-field"><label for="offer-start-month">Teklifin başlangıç ayı</label><select id="offer-start-month" data-compare-input><option value="0">Ocak</option><option value="1">Şubat</option><option value="2">Mart</option><option value="3">Nisan</option><option value="4">Mayıs</option><option value="5">Haziran</option><option value="6">Temmuz</option><option value="7">Ağustos</option><option value="8">Eylül</option><option value="9">Ekim</option><option value="10">Kasım</option><option value="11">Aralık</option></select></div>
</section></div></form><p><label><input id="comparison-remember" type="checkbox" autocomplete="off"> Son geçerli karşılaştırmayı bu tarayıcıda sakla</label></p><p>Ortak cihazda kapalı bırakın. İşareti kaldırınca veya “Verileri sıfırla” ile kayıt silinir. <a href="/gizlilik/">Gizlilik</a></p><p id="storage-status" role="status"></p><div class="compare-actions"><button type="button" id="comparison-reset">Verileri sıfırla</button></div><p role="status" id="offer-warning"></p><p><a href="/blog/yan-haklar-ve-vergi/#bes-oks">BES ve OKS katkısını hesapla</a> · <a href="/prim-ikramiye-maas-hesaplama/#prim-net">Primin aylık net etkisini gör</a></p>
<section class="compare-results" aria-live="polite"><div class="compare-metrics">
<div class="compare-metric"><small>Yıllık net fark</small><strong id="compare-annual-net-diff">—</strong></div>
<div class="compare-metric"><small>Aylık ortalama net fark</small><strong id="compare-average-net-diff">—</strong></div>
<div class="compare-metric"><small>Toplam paket farkı</small><strong id="compare-package-diff">—</strong></div>
<div class="compare-metric"><small>Yıllık bordro maliyeti farkı</small><strong id="compare-employer-cost-diff">—</strong></div>
</div><div class="compare-verdict" id="comparison-verdict">—</div>
<div class="compare-card"><table class="compare-table"><thead><tr><th>Gösterge</th><th>Mevcut</th><th>Yeni teklif</th></tr></thead><tbody>
<tr><th>Yıllık toplam net</th><td id="current-annual-net">—</td><td id="offer-annual-net">—</td></tr>
<tr><th>Yıllık nakit yemek ve yol (brüt)</th><td id="current-cash"></td><td id="offer-cash"></td></tr>
<tr><th>Yemek GV istisnası</th><td id="current-gv"></td><td id="offer-gv"></td></tr>
<tr><th>Yemek SGK istisnası</th><td id="current-sgk"></td><td id="offer-sgk"></td></tr>
<tr><th>Diğer net haklar</th><td id="current-other"></td><td id="offer-other"></td></tr>
<tr><th>Yıllık toplam paket</th><td id="current-package"></td><td id="offer-package"></td></tr>
<tr><th>Aylık ortalama net</th><td id="current-average-net">—</td><td id="offer-average-net">—</td></tr>
<tr><th>%27 vergi dilimine giriş</th><td id="current-first-27">—</td><td id="offer-first-27">—</td></tr>
<tr><th>%35 vergi dilimine giriş</th><td id="current-first-35">—</td><td id="offer-first-35">—</td></tr>
</tbody></table><p class="privacy-note">Bu araç bilgilendirme amaçlıdır. Diğer net haklar pakete eklenir ve bordro maliyetinin dışında kalır. Tamamen vergi ve SGK’ya tabi nakit haklar için ayrıntılardaki brüt alanını kullanın. Net maaş seçeneğinde ek ödemeler, temel netin brüte çevrilmesinden sonra eklenir.</p></div></section>
</main>
<script type="module" src="/assets/offer-comparison.js"></script>
</body></html>`;

export async function addOfferComparison(distDir) {
  const dir = join(distDir, 'maas-teklifi-karsilastirma');
  await mkdir(dir, { recursive: true });
  await writeFile(join(dir, 'index.html'), page, 'utf8');

  const homePath = join(distDir, 'index.html');
  let home = await readFile(homePath, 'utf8');
  if (!home.includes('/maas-teklifi-karsilastirma/')) {
    home = home.replace(/(<\/main>)/i, `<section class="comparison-home-cta"><h2>Yeni iş teklifin gerçekten ne kadar kazandırıyor?</h2><p>Mevcut maaşınla yeni teklifi yıllık net gelir, vergi dilimi ve yan haklarla karşılaştır.</p><a href="/maas-teklifi-karsilastirma/">Maaş teklifini karşılaştır →</a></section>$1`);
    await writeFile(homePath, home, 'utf8');
  }
}
