import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const source = await readFile(new URL('../scripts/add-blog.js', import.meta.url), 'utf8');

test('2027 yazısı kesin zam oranı iddia etmez', () => {
  assert.match(source, /kesin bir oran yok/);
  assert.match(source, /gerçekleşen veri/i);
  assert.match(source, /piyasa beklentisi/);
});

test('güncel resmî veriler ve kaynak alan adları bulunur', () => {
  for (const value of ['%30,08', '%28,94', '%29,5', '%21', '%23,57', '%30,04', '%24,04', '%18,02', '%27,83']) {
    assert.match(source, new RegExp(value));
  }
  assert.match(source, /veriportali\.tuik\.gov\.tr/);
  assert.match(source, /tcmb\.gov\.tr/);
  assert.match(source, /sbb\.gov\.tr/);
});

test('Article FAQ Breadcrumb ve Collection schema üretilir', () => {
  assert.match(source, /'@type':'Article'/);
  assert.match(source, /'@type':'FAQPage'/);
  assert.match(source, /'@type':'BreadcrumbList'/);
  assert.match(source, /'@type':'CollectionPage'/);
});

test('görseller açıklayıcı alt metin ve SVG erişilebilirlik metni taşır', () => {
  assert.match(source, /alt="Kasım 2026 yıllık TÜFE/);
  assert.match(source, /alt="12 Kasım TCMB Rapor IV ve 24 Kasım/);
  assert.match(source, /aria-labelledby="t d"/);
  assert.match(source, /<figcaption>/);
});

test('sitemap nav ve llms çıktısı hazırlanır', () => {
  assert.match(source, /href="\/blog\/"/);
  assert.match(source, /sitemap\.xml/);
  assert.match(source, /llms\.txt/);
});
