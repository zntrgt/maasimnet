// IAB TCF is only required where GDPR-style rules apply (EEA, UK, Switzerland).
// Visitors from these countries, or whose country is unknown, keep the TCF banner.
export const TCF_COUNTRIES = new Set([
  'AT', 'BE', 'BG', 'HR', 'CY', 'CZ', 'DK', 'EE', 'FI', 'FR', 'DE', 'GR', 'HU', 'IE',
  'IT', 'LV', 'LT', 'LU', 'MT', 'NL', 'PL', 'PT', 'RO', 'SK', 'SI', 'ES', 'SE',
  'IS', 'LI', 'NO',
  'GB', 'CH'
]);

export function needsTcf(country) {
  const code = String(country || '').trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(code) || code === 'XX' || code === 'T1') return true;
  return TCF_COUNTRIES.has(code);
}

// Removes the TCF framework from the Cookiebot loader so Cookiebot shows the
// standard banner. Google Consent Mode v2 defaults and updates are untouched.
export function withoutTcf(response) {
  return new HTMLRewriter()
    .on('script#Cookiebot', { element(el) { el.removeAttribute('data-framework'); } })
    .on('script#CookiebotConfiguration', { element(el) { el.remove(); } })
    .transform(response);
}

export function isHtmlResponse(response) {
  return response.ok && (response.headers.get('content-type') || '').toLowerCase().includes('text/html');
}
