import { readFile, readdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const GA_MEASUREMENT_ID = 'G-988BB5B64E';
import { AD_CLIENT as ADSENSE_CLIENT } from '../content/ad-slots.js';
const CONSENT_MODE_MARKER = 'data-maasim-consent-mode';
const GOOGLE_TAG_MARKER = 'data-maasim-google-tag';
const CALCULATOR_ANALYTICS_MARKER = 'data-maasim-calculator-analytics';
// AdSense site doğrulaması için. Çerez kurmaz, script yüklemez; tarayıcı izni gerektirmez.
// AdSense script'i izin gelmeden yüklenmediğinden, doğrulama tarayıcısı hesabı bu etiketten tanır.
const ADSENSE_ACCOUNT_META = `<meta name="google-adsense-account" content="${ADSENSE_CLIENT}">`;

const googleTagLoader = `<script data-cookieconsent="ignore" ${GOOGLE_TAG_MARKER}>
(() => {
  const measurementId = '${GA_MEASUREMENT_ID}';
  const adsenseClient = '${ADSENSE_CLIENT}';
  let analyticsLoaded = false;
  let adsLoaded = false;
  let clarityLoaded = false;

  const loadExternalScript = (id, src, attributes = {}) => {
    if (document.getElementById(id)) return document.getElementById(id);
    const script = document.createElement('script');
    script.id = id;
    script.async = true;
    script.src = src;
    Object.entries(attributes).forEach(([name, value]) => script.setAttribute(name, value));
    document.head.appendChild(script);
    return script;
  };

  let lastClarityConsent = '';
  const syncClarityConsent = () => {
    const stats = window.Cookiebot?.consent?.statistics === true;
    const ads = stats && window.Cookiebot?.consent?.marketing === true;
    const key = String(stats) + String(ads);
    if (lastClarityConsent === key) return;
    window.clarity('consentv2', {
      ad_Storage: ads ? 'granted' : 'denied',
      analytics_Storage: stats ? 'granted' : 'denied'
    });
    lastClarityConsent = key;
  };

  const enableClarity = () => {
    if (clarityLoaded) return syncClarityConsent();
    if (window.Cookiebot?.consent?.statistics !== true) return;
    // Avoid recording shared calculator URLs containing user input.
    if (window.location.search || window.location.hash) return;
    if (typeof window.clarity !== 'function') {
      window.clarity = function () {
        (window.clarity.q = window.clarity.q || []).push(arguments);
      };
    }
    syncClarityConsent();
    clarityLoaded = true;
    // Clarity must never record before statistics consent.
    loadExternalScript('maasim-clarity-script', 'https://www.clarity.ms/tag/zv3ytko0b3');
  };

  const enableAnalytics = () => {
    if (analyticsLoaded || window.Cookiebot?.consent?.statistics !== true) return;
    analyticsLoaded = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = window.gtag || function gtag() { window.dataLayer.push(arguments); };
    window.gtag('consent', 'update', { analytics_storage: 'granted' });
    window.gtag('js', new Date());
    const pageLocation = window.__maasimCalculationLocation?.pageLocation;
    window.gtag('config', measurementId, { send_page_view: true, ...(pageLocation ? { page_location: pageLocation } : {}) });
    loadExternalScript('maasim-ga4-script', 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(measurementId));
    // Keep GA4 and Clarity site-managed. Never repeat gtag('js') or expose shared inputs.
    if (window.location.search || window.location.hash) return;
    window.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
    loadExternalScript('maasim-gtm-script', 'https://www.googletagmanager.com/gtm.js?id=GTM-WNGD293X', {
      'data-cookieconsent': 'statistics',
      referrerpolicy: 'no-referrer'
    });
  };

  let resultReady = false;
  const enableAds = () => {
    if (adsLoaded || window.Cookiebot?.consent?.marketing !== true) return;
    // Wait for parsed placement markup even when consent was already saved.
    if (document.readyState === 'loading' || !document.querySelector('aside[data-ad-slot-name]')) return;
    if (!resultReady && document.querySelector('[data-ad-slot-name="toolResult"]')) return;
    adsLoaded = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = window.gtag || function gtag() { window.dataLayer.push(arguments); };
    window.gtag('consent', 'update', {
      ad_storage: 'granted',
      ad_user_data: 'granted',
      ad_personalization: 'granted'
    });
    loadExternalScript(
      'maasim-adsense-script',
      'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + encodeURIComponent(adsenseClient),
      { crossorigin: 'anonymous' }
    );
    document.documentElement.dataset.ads = 'on';
    const desktop = window.matchMedia?.('(min-width:1024px)');
    const initializeSlots = () => {
      if (window.Cookiebot?.consent?.marketing !== true) return;
      document.querySelectorAll('ins.adsbygoogle:not([data-adsbygoogle-status]):not([data-maasim-ad-requested])').forEach((slot) => {
        if (slot.closest?.('.ad-slot--sidebar') && !desktop?.matches) return;
        slot.dataset.maasimAdRequested = 'true';
        (window.adsbygoogle = window.adsbygoogle || []).push({});
      });
    };
    initializeSlots();
    desktop?.addEventListener?.('change', initializeSlots);
  };

  const onResult = () => {
    resultReady = true;
    enableAds();
  };
  document.addEventListener('maasim-result', onResult);
  document.addEventListener('maasim-ad-eligible', onResult);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', enableAds, {once:true});

  let reloadPending = false;
  const enforceRevocation = () => {
    if (reloadPending) return true;
    const statisticsDenied = window.Cookiebot?.consent?.statistics !== true;
    const marketingDenied = window.Cookiebot?.consent?.marketing !== true;
    if (((analyticsLoaded || clarityLoaded) && statisticsDenied) || (adsLoaded && marketingDenied)) {
      reloadPending = true;
      if (marketingDenied) document.documentElement.dataset.ads = 'off';
      window.location.reload();
      return true;
    }
    return false;
  };

  const applyConsent = () => {
    // A saved partial consent can also revoke a previously granted category.
    if (reloadPending) return;
    try { enableClarity(); } catch { /* Keep consent enforcement independent of third-party failures. */ }
    if (enforceRevocation()) return;
    enableAnalytics();
    enableAds();
  };

  window.addEventListener('CookiebotOnConsentReady', applyConsent);
  window.addEventListener('CookiebotOnAccept', applyConsent);
  window.addEventListener('CookiebotOnDecline', applyConsent);
  applyConsent();
})();
</script>`;

const calculatorAnalyticsLoader = `<script data-cookieconsent="ignore" ${CALCULATOR_ANALYTICS_MARKER}>
(() => {
  let loaded = false;
  let interacted = false;

  const canLoad = () => window.Cookiebot?.consent?.statistics === true;
  const load = () => {
    if (loaded || !interacted || !canLoad()) return;
    loaded = true;
    import('/assets/calculator-analytics.js');
  };
  const markInteraction = () => {
    interacted = true;
    load();
  };

  for (const eventName of ['pointerdown', 'keydown', 'input', 'change']) {
    document.addEventListener(eventName, markInteraction, { once: true, passive: eventName !== 'keydown', capture: true });
  }
  window.addEventListener('CookiebotOnConsentReady', load);
  window.addEventListener('CookiebotOnAccept', load);
})();
</script>`;

async function walkHtml(dir, output = []) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) await walkHtml(path, output);
    else if (entry.name.endsWith('.html')) output.push(path);
  }
  return output;
}

function stripExistingGoogleTags(html) {
  const gaExternal = new RegExp(`<script\\b(?=[^>]*${GA_MEASUREMENT_ID})[^>]*><\\/script>\\s*`, 'gi');
  const gaInline = new RegExp(`<script\\b[^>]*>(?:(?!<\\/script>)[\\s\\S])*?${GA_MEASUREMENT_ID}(?:(?!<\\/script>)[\\s\\S])*?<\\/script>\\s*`, 'gi');
  const adsense = new RegExp(`<script\\b(?=[^>]*adsbygoogle\\.js\\?client=${ADSENSE_CLIENT})[^>]*><\\/script>\\s*`, 'gi');
  const markedLoader = new RegExp(`<script\\b[^>]*${GOOGLE_TAG_MARKER}[^>]*>[\\s\\S]*?<\\/script>\\s*`, 'gi');
  return html.replace(markedLoader, '').replace(gaExternal, '').replace(gaInline, '').replace(adsense, '');
}

function injectGoogleTags(html) {
  const cleaned = stripExistingGoogleTags(html);
  const consentModeBlock = new RegExp(`<script\\b[^>]*${CONSENT_MODE_MARKER}[^>]*>[\\s\\S]*?<\\/script>`, 'i');
  if (!consentModeBlock.test(cleaned)) throw new Error('Consent Mode bloğu bulunamadı; Google etiketleri güvenli sırada eklenemedi.');
  return cleaned.replace(consentModeBlock, (block) => `${block}${googleTagLoader}`);
}

function injectAdsenseAccountMeta(html) {
  const cleaned = html.replace(/<meta\s+name=["']google-adsense-account["'][^>]*>\s*/gi, '');
  if (!/<\/head>/i.test(cleaned)) throw new Error('head kapanışı bulunamadı; AdSense hesap etiketi eklenemedi.');
  return cleaned.replace(/<\/head>/i, `${ADSENSE_ACCOUNT_META}</head>`);
}

function injectCalculatorAnalytics(html) {
  if (!html.includes('id="input-salary"') || html.includes(CALCULATOR_ANALYTICS_MARKER)) return html;
  return html.replace(/<\/body>/i, `${calculatorAnalyticsLoader}</body>`);
}

export async function applyGoogleTags(dist) {
  const files = await walkHtml(dist);
  for (const path of files) {
    let html = await readFile(path, 'utf8');
    html = injectGoogleTags(html);
    html = injectAdsenseAccountMeta(html);
    html = injectCalculatorAnalytics(html);
    await writeFile(path, html);
  }
  console.log(`GA4 ve AdSense Basic Consent Mode ile uygulandı: ${files.length} sayfa`);
}
