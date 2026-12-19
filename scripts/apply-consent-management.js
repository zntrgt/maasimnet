import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const COOKIEBOT_ID = 'fc0797fc-6cb3-4086-98c8-c276a7024462';
const COOKIEBOT_CONFIGURATION_MARKER = 'id="CookiebotConfiguration"';
const COOKIEBOT_MARKER = 'id="Cookiebot"';
const CONSENT_MODE_MARKER = 'data-maasim-consent-mode';
const COOKIEBOT_HINTS_MARKER = 'data-cookiebot-connection-hints';
const COOKIEBOT_MOBILE_STYLE_MARKER = 'data-cookiebot-mobile-compact';

const cookiebotConnectionHints = `<link rel="preconnect" href="https://consent.cookiebot.com" crossorigin ${COOKIEBOT_HINTS_MARKER}><link rel="preconnect" href="https://consentcdn.cookiebot.com" crossorigin><link rel="dns-prefetch" href="//consent.cookiebot.com"><link rel="dns-prefetch" href="//consentcdn.cookiebot.com">`;

const cookiebotConfiguration = `<script id="CookiebotConfiguration" type="application/json" data-cookieconsent="ignore">
{
  "Frameworks": {
    "IABTCF2": {
      "AllowedVendors": [755],
      "AllowedGoogleACVendors": [],
      "AllowedSpecialFeatures": []
    }
  }
}
</script>`;

const cookiebotScript = `<script id="Cookiebot" src="https://consent.cookiebot.com/uc.js" fetchpriority="high" data-cbid="${COOKIEBOT_ID}" data-blockingmode="auto" data-framework="TCFv2.2" data-culture="TR" type="text/javascript"></script>`;

// Mobile only: hide Cookiebot branding (official CSS), drop the duplicate
// "Tercihleri yönet" link (same target as "Kişiselleştir"), and put
// "Tümünü reddet" and "Tümünü kabul et" side by side with equal weight.
const cookiebotMobileStyle = `<style ${COOKIEBOT_MOBILE_STYLE_MARKER}>
@media (max-width:600px){
#CybotCookiebotDialog #CybotCookiebotDialogHeader,#CybotCookiebotDialog a#CybotCookiebotDialogPoweredbyCybot,#CybotCookiebotDialog div#CybotCookiebotDialogPoweredByText,#CybotCookiebotDialog #CybotCookiebotDialogBodyEdgeMoreDetails{display:none!important}
#CybotCookiebotDialog #CybotCookiebotDialogBodyContent{padding-top:16px!important;padding-bottom:8px!important}
#CybotCookiebotDialog #CybotCookiebotDialogBodyContentTitle{font-size:16px!important;margin-bottom:6px!important}
#CybotCookiebotDialog #CybotCookiebotDialogBodyContentText{font-size:14px!important;line-height:1.45!important}
#CybotCookiebotDialog #CybotCookiebotDialogBodyButtonsWrapper{display:grid!important;grid-template-columns:1fr 1fr;gap:8px!important}
#CybotCookiebotDialog #CybotCookiebotDialogBodyButtonsWrapper .CybotCookiebotDialogBodyButton{width:100%!important;margin:0!important;min-height:44px;padding:10px 8px!important;font-size:15px!important}
#CybotCookiebotDialog #CybotCookiebotDialogBodyButtonDecline{order:1}
#CybotCookiebotDialog #CybotCookiebotDialogBodyLevelButtonLevelOptinAllowAll{order:2}
#CybotCookiebotDialog #CybotCookiebotDialogBodyLevelButtonCustomize{order:3;grid-column:1/-1}
}
</style>`;

const consentModeScript = `<script data-cookieconsent="ignore" ${CONSENT_MODE_MARKER}>
window['gtag_enable_tcf_support'] = true;
window.dataLayer = window.dataLayer || [];
function gtag() { dataLayer.push(arguments); }
gtag('consent', 'default', {
  ad_personalization: 'denied',
  ad_storage: 'denied',
  ad_user_data: 'denied',
  analytics_storage: 'denied',
  functionality_storage: 'denied',
  personalization_storage: 'denied',
  security_storage: 'granted',
  wait_for_update: 500
});
gtag('set', 'ads_data_redaction', true);
gtag('set', 'url_passthrough', false);
</script>`;

const cookieDeclarationScript = `<script id="CookieDeclaration" src="https://consent.cookiebot.com/${COOKIEBOT_ID}/cd.js" data-culture="TR" type="text/javascript" async></script>`;

const advertisingNotice = `<p>Reklam izni verdiğinizde Google dahil üçüncü taraf sağlayıcılar, Maaşım.net’e veya diğer internet sitelerine yaptığınız önceki ziyaretlere göre reklam sunmak için çerez kullanabilir. Bu çerezler Google ve iş ortaklarının size kişiselleştirilmiş reklamlar göstermesine olanak tanır.</p>
<p>Kişiselleştirilmiş reklamları <a href="https://myadcenter.google.com/">Google Reklam Merkezim</a> üzerinden kapatabilirsiniz. Bu sitedeki reklam izninizi sayfanın altındaki Çerez Tercihleri bağlantısından geri alabilirsiniz.</p>`;

const policyHtml = `<!doctype html>
<html lang="tr">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>Çerez Politikası | Maaşım.net</title>
  <meta name="description" content="Maaşım.net çerez politikası; kullanılan çerez kategorileri, sağlayıcılar, saklama süreleri ve tercih yönetimi.">
  <link rel="canonical" href="https://maasim.net/cerez-politikasi/">
  <style>
    body{margin:0;font-family:system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;color:#222222;background:#f7f7f7}.policy-shell{width:min(920px,calc(100% - 32px));margin:0 auto;padding:52px 0 72px}.policy-card{padding:clamp(24px,5vw,52px);border:1px solid #d9e0ea;border-radius:22px;background:#fff;box-shadow:0 16px 50px rgba(15,39,71,.08)}h1,h2{color:#222222;line-height:1.2}h1{font-size:clamp(34px,6vw,54px);margin:0 0 16px}h2{margin:34px 0 10px;font-size:23px}p,li{font-size:16px;line-height:1.75;color:#465265}table{width:100%;border-collapse:collapse;margin:18px 0}th,td{padding:12px;border:1px solid #d9e0ea;text-align:left;vertical-align:top;font-size:14px;line-height:1.5}th{background:#f0f0f0;color:#222222}.policy-actions{margin:24px 0}.policy-button{display:inline-flex;min-height:46px;align-items:center;padding:0 16px;border-radius:11px;background:#222222;color:#fff;text-decoration:none;font-weight:750}.policy-button:hover{background:#18365d}.declaration-shell{margin-top:18px;padding:18px;border:1px solid #ebebeb;border-radius:16px;overflow:auto}@media(max-width:650px){table,thead,tbody,tr,th,td{display:block}thead{position:absolute;left:-9999px}tr{margin-bottom:12px;border:1px solid #d9e0ea}td{border:0;border-bottom:1px solid #e8edf3}td:last-child{border-bottom:0}.declaration-shell{padding:12px}}
  </style>
</head>
<body>
  <main class="policy-shell"><article class="policy-card">
    <p><a href="/">← Maaşım.net ana sayfa</a></p>
    <h1>Çerez Politikası</h1>
    <p>Bu politika, Maaşım.net üzerinde kullanılan çerezler ve benzeri araçların hangi amaçlarla kullanıldığını, hangi sağlayıcılar tarafından yerleştirildiğini ve tercihlerinizi nasıl yönetebileceğinizi açıklar.</p>

    <h2>1. Çerez kategorileri</h2>
    <table><thead><tr><th>Kategori</th><th>Amaç</th><th>Varsayılan durum</th></tr></thead><tbody><tr><td>Gerekli</td><td>Sitenin güvenli ve doğru çalışması ile izin tercihlerinin saklanması.</td><td>Her zaman etkin</td></tr><tr><td>İşlevsel</td><td>Dil, görünüm ve benzeri site tercihlerinin hatırlanması.</td><td>İzin verilene kadar kapalı</td></tr><tr><td>Analitik</td><td>Site kullanımını toplu olarak anlamak ve deneyimi geliştirmek.</td><td>İzin verilene kadar kapalı</td></tr><tr><td>Reklamlar</td><td>Reklam gösterimi, performans ölçümü, sıklık yönetimi ve geçersiz trafikle mücadele.</td><td>İzin verilene kadar kapalı</td></tr></tbody></table>

    ${advertisingNotice}
    <h2 id="cookie-declaration">2. Kullanılan çerezler ve izleyiciler</h2>
    <p>Aşağıdaki liste Cookiebot taramasıyla otomatik olarak güncellenir. Çerezin adı, sağlayıcısı, amacı, türü ve saklama süresi burada gösterilir.</p>
    <div class="declaration-shell">${cookieDeclarationScript}</div>

    <h2>3. Tercihlerinizi değiştirme</h2>
    <p>Aşağıdaki bağlantıyı kullanarak izin tercihlerinizi istediğiniz zaman değiştirebilir ya da geri çekebilirsiniz.</p>
    <div class="policy-actions" id="cookie-preferences"><a class="policy-button" href="#cookie-preferences" data-cookiebot-renew>Çerez tercihlerini aç</a><p id="cookie-preferences-status" role="status" aria-live="polite">Tercih penceresi açılmazsa sayfayı yenileyip tekrar deneyin. İstatistik ve reklam izinleri siz onaylamadan etkinleştirilmez.</p></div>

    <h2>4. Google ve IAB izin sinyalleri</h2>
    <p>Google Consent Mode v2 izinleri başlangıçta reddedilmiş olarak ayarlanır. Analitik ve reklam etiketleri, Cookiebot üzerinden yaptığınız tercihlere göre çalışır. Güvenlik amaçlı depolama her zaman etkin kalır.</p>
    <p>IAB TCF 2.3 kapsamında yalnızca sitede fiilen kullanılması planlanan Google Advertising Products sağlayıcısı kullanıcıya bildirilir. Google Additional Consent sağlayıcıları ve hassas konum ya da aktif cihaz taraması gibi özel özellikler etkin değildir. Maaşım.net, yayıncı olarak IAB TCF politikalarındaki yükümlülüklerini kabul eder.</p>

    <h2>5. Politika güncellemeleri</h2>
    <p>Kullanılan araçlar, sağlayıcılar veya hukuki gereklilikler değiştiğinde bu politika güncellenebilir. Güncel tarih sayfanın üst kısmında gösterilir.</p>
  </article></main>
  <script src="/assets/site-shell.js" defer data-cookieconsent="ignore"></script>
</body>
</html>`;

async function walkHtml(dir, output = []) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) await walkHtml(path, output);
    else if (entry.name.endsWith('.html')) output.push(path);
  }
  return output;
}

function injectCookiebot(html) {
  if (html.includes(COOKIEBOT_CONFIGURATION_MARKER) && html.includes(COOKIEBOT_MARKER) && html.includes(CONSENT_MODE_MARKER) && html.includes(COOKIEBOT_HINTS_MARKER)) {
    if (html.includes(COOKIEBOT_MOBILE_STYLE_MARKER)) return html;
    return html.replace(/<\/head>/i, `${cookiebotMobileStyle}</head>`);
  }
  return html.replace(/<head([^>]*)>/i, `<head$1>${cookiebotConnectionHints}${cookiebotConfiguration}${cookiebotScript}${consentModeScript}`).replace(/<\/head>/i, `${cookiebotMobileStyle}</head>`);
}

function injectFooterControls(html) {
  if (!html.includes('/cerez-politikasi/')) {
    html = html.replace(/(<a href="\/gizlilik\/">Gizlilik Politikası<\/a>)/i, '$1<a href="/cerez-politikasi/">Çerez Politikası</a>');
  }
  if (!html.includes('data-cookiebot-renew')) {
    html = html.replace(/(<a href="\/cerez-politikasi\/">Çerez Politikası<\/a>)/i, '$1<a href="/cerez-politikasi/#cookie-declaration" data-cookiebot-renew>Çerez Tercihleri</a>');
  }
  return html;
}

// Only first-party calculator/UI code that must run with optional consent denied.
const essentialCalculatorScripts = new Set([
  'decision-ui.js', 'planning-ui.js', 'emadder-scenario.js', 'retirement-calculator.js',
  'annual-leave-calculator.js',
  'borrowing-calculator.js',
  'daily-wage-calculator.js',
  'employer-cost-calculator.js',
  'historical-payroll-calculator.js',
  'min-pension-calculator.js',
  'minimum-wage-calculator.js',
  'net-salary-severance-calculator.js',
  'overtime-calculator.js',
  'promo-calculator.js',
  'rent-calculator.js',
  'rw-calculator.js',
  'salary-raise-calculator.js',
  'tax-bracket-calculator.js',
  'temporary-benefit-calculator.js',
  'unemployment-calculator.js',
  'worktime-calculators.js',
  'zam-2027-calculator.js',
  'termination-calculators.js', 'offer-comparison.js',
  'app.js', 'estimate-2027.js', 'fintech-ui.js', 'tax-chart-tooltips.js',
  'mobile-calculator-ux.js', 'humanized-ux.js'
]);

export function markConsentIndependentCalculatorScripts(html) {
  return html.replace(/<script\b[^>]*>/gi, tag => {
    const asset = tag.match(/\ssrc=["']\/assets\/([^?"']+)(?:\?[^"']*)?["']/i)?.[1];
    if (!essentialCalculatorScripts.has(asset) || /\sdata-cookieconsent=/i.test(tag)) return tag;
    return tag.replace(/>$/, ' data-cookieconsent="ignore">');
  });
}

export async function applyEssentialCalculatorConsent(dist) {
  for (const path of await walkHtml(dist)) {
    let html = await readFile(path, 'utf8');
    if (/<form\b/i.test(html) && !/<noscript\b/i.test(html) && path !== join(dist, 'iletisim', 'index.html')) {
      html = html.replace(/<form\b/i, '<noscript><p>Girdilerinize göre yeni sonuç almak için JavaScript’i etkinleştirin. Mevcut örnekler kişisel sonucunuz değildir. <a href="/hesaplama-metodolojisi/">Hesaplama yöntemlerini okuyun</a>.</p></noscript>$&');
    }
    await writeFile(path, markConsentIndependentCalculatorScripts(html));
  }
}

export async function applyConsentManagement(dist) {
  const policyDir = join(dist, 'cerez-politikasi');
  await mkdir(policyDir, { recursive: true });
  await writeFile(join(policyDir, 'index.html'), policyHtml);

  const files = await walkHtml(dist);
  for (const path of files) {
    let html = await readFile(path, 'utf8');
    if (path === join(dist, 'gizlilik', 'index.html') && !html.includes('myadcenter.google.com')) {
      html = html.replace('<h2>2. Trafik ölçümü</h2>', '<p><strong>Maaş teklifi karşılaştırması.</strong> Son geçerli karşılaştırmadaki maaşlar, ek ödemeler, yan haklar ve başlangıç ayı yalnızca cihazda saklamayı seçerseniz bu tarayıcının yerel depolama alanına kaydedilir. Otomatik süre sonu yoktur. Ortak cihazlarda ayrılmadan önce karşılaştırma ekranında “Verileri sıfırla”yı seçin veya tarayıcınızdan site verilerini silin. Önceki sürümün kaydını da aynı şekilde silebilirsiniz.</p><p>Emeklilik aracından diğer hesaplara aktarmayı seçtiğiniz hedef tarih, aynı sekmenin oturum alanında geçici olarak tutulur.</p>$&')
        .replace('<h2>5. İletişim verileri</h2>', '$&<p><strong>İletişim formu.</strong> Formu gönderdiğinizde adınız, e-posta adresiniz, konu, mesaj, formun sayfa yolu ve varsa bağlantınızdan belirlenen ülke kodu talebin takibi için Google E-Tablolar hizmetine iletilir. Kötüye kullanımı sınırlamak için IP adresine göre istek kontrolü yapılır. Kimlik belgesi veya bordro göndermeyin. Kaydınızın silinmesini <a href="/iletisim/">iletişim sayfasından</a> isteyebilirsiniz.</p>')
        .replace('<h2>2. Trafik ölçümü</h2>', '$&<p><strong>Google Tag Manager.</strong> İstatistik izni verdiğinizde ölçüm etiketlerini yönetmek için Google Tag Manager yüklenebilir. İzninizi Çerez Tercihleri üzerinden geri alabilirsiniz.</p><p><strong>Microsoft Clarity.</strong> İstatistik izni verirseniz Microsoft Clarity, sayfadaki etkileşimleri analiz etmek için oturum kayıtları ve ısı haritaları oluşturabilir. <a href="https://privacy.microsoft.com/tr-tr/privacystatement">Microsoft gizlilik bildirimi</a>.</p><p><strong>Teknik hatalar.</strong> İstatistik izni verdiğinizde kendi betiklerimizdeki hatalar için hata kodu, betik adı, satır ve sütun numarası sitemiz üzerinden Sentry hizmetine aktarılabilir. İzninizi çerez tercihlerinden geri alabilirsiniz. Sunucudaki hizmet arızaları ayrıca sabit teknik kodlarla izlenir. Kayıtlara sürüm, ortam ve zaman eklenir. Sentry sistemine ziyaretçi IP adresi, sayfa adresi, ham hata mesajı, maaş ve iletişim alanları gönderilmez. Sentry ile oturum kaydı yapılmaz. <a href="https://sentry.io/privacy/">Sentry gizlilik açıklaması</a>.</p>')
        .replace('<h2>4. Çerezler</h2>', advertisingNotice + '$&')
        .replaceAll('29 Temmuz 2026','19 Aralık 2026');
    }
    html = injectCookiebot(html);
    html = injectFooterControls(html);
    await writeFile(path, html);
  }

  console.log(`Cookiebot CMP ve bağlantı öncelikleri uygulandı: ${files.length} sayfa`);
}
