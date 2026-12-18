import test from 'node:test';
import assert from 'node:assert/strict';
import worker, { canonicalRedirectFor } from '../src/worker.js';

test('GSC redirect errors resolve to canonical HTTPS URLs in one hop', () => {
  assert.equal(canonicalRedirectFor('https://www.maasim.net/is-goremezlik-odenegi-hesaplama/'), 'https://maasim.net/is-goremezlik-odenegi-hesaplama/');
  assert.equal(canonicalRedirectFor('https://www.maasim.net/blog/yan-haklar-ve-vergi/'), 'https://maasim.net/blog/yan-haklar-ve-vergi/');
  assert.equal(canonicalRedirectFor('https://maasim.net/kidem-tazminati-hesaplama'), 'https://maasim.net/kidem-tazminati-hesaplama/');
});

test('HTTP and www normalize while retaining calculator query parameters', () => {
  assert.equal(canonicalRedirectFor('http://maasim.net/?brut=75000'), 'https://maasim.net/?brut=75000');
  assert.equal(canonicalRedirectFor('https://www.maasim.net/?brut=100000&ek=0%2C50000'), 'https://maasim.net/?brut=100000&ek=0%2C50000');
  assert.equal(canonicalRedirectFor('https://maasim.net/?brut=75000'), null);
  assert.equal(canonicalRedirectFor('https://maasim.net/sitemap.xml'), null);
});

test('Existing retired paths retain canonical destinations and query', () => {
  assert.equal(canonicalRedirectFor('https://maasim.net/brutten-nete-2025/?brut=75000'), 'https://maasim.net/2025-maas-hesaplama/?brut=75000');
  assert.equal(canonicalRedirectFor('https://maasim.net/veriler/2026-asgari-ucret/'), 'https://maasim.net/asgari-ucret-hesaplama/');
});

test('Worker sends permanent redirects before requesting assets', async () => {
  const request = new Request('https://maasim.net/kidem-tazminati-hesaplama');
  const response = await worker.fetch(request, { ASSETS: { fetch() { throw new Error('Unexpected asset fetch'); } } });
  assert.equal(response.status, 301);
  assert.equal(response.headers.get('location'), 'https://maasim.net/kidem-tazminati-hesaplama/');
});
