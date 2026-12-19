import test from 'node:test';
import assert from 'node:assert/strict';
import { applyBrandToHtml, HEAD_ICONS, SOCIAL_IMAGE_PATH } from '../scripts/apply-brand-identity.js';

const page = (head, body = '') => `<!doctype html><html><head>${head}</head><body>${body}</body></html>`;

test('eski ikon etiketleri tek favicon bloğuna indirgenir', () => {
  const html = applyBrandToHtml(page('<link rel="icon" href="/assets/favicon.svg"><link href="/assets/logo.svg" rel="apple-touch-icon"/><meta name="theme-color" content="#0d9488">'));
  assert.equal(html.split('rel="icon"').length - 1, 2);
  assert.equal(html.split('rel="apple-touch-icon"').length - 1, 1);
  assert.ok(html.includes(HEAD_ICONS));
  assert.ok(!html.includes('#0d9488'));
});

test('navbar logosu satır içi işarete, nokta kehribar sınıfına çevrilir', () => {
  const html = applyBrandToHtml(page('', '<a class="site-brand" href="/"><img src="/assets/logo.svg" width="40" height="40" alt="Maaşım.net"><span>Maaşım<span>.net</span></span></a>'));
  assert.ok(html.includes('<svg class="brand-mark" viewBox="0 0 64 64" width="40" height="40" aria-hidden="true"'));
  assert.ok(html.includes('Maaşım<span><i class="brand-dot">.</i>net</span>'));
  assert.ok(!html.includes('/assets/logo.svg'));
});

test('sosyal görsel ve schema logosu güncellenir, tekrar çalıştırmak blokları çoğaltmaz', () => {
  const once = applyBrandToHtml(page('<meta property="og:image" content="https://maasim.net/assets/og-maasim-2026.png"><script type="application/ld+json">{"logo":"https://maasim.net/assets/logo.svg"}</script>'));
  assert.ok(once.includes(`https://maasim.net${SOCIAL_IMAGE_PATH}`));
  assert.ok(once.includes('https://maasim.net/assets/logo-512.png'));
  const twice = applyBrandToHtml(once);
  assert.equal(twice.split('id="brand-identity"').length - 1, 1);
  assert.equal(twice.split('rel="manifest"').length - 1, 1);
});
