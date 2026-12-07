import test from 'node:test';
import assert from 'node:assert/strict';
import { contrast, darkCss, mapValue, parseColor, prefixSelector } from '../src/theme-dark.js';
import { injectThemeShell } from '../scripts/apply-dark-theme.js';

const rgb = (v) => parseColor(v).rgb;

test('açık zemin koyulaşır, koyu vurgu zemini korunur', () => {
  assert.equal(mapValue('#ffffff', 'bg'), '#161616');
  assert.equal(mapValue('#0f766e', 'bg'), '#0f766e');
  assert.equal(mapValue('rgba(255,255,255,.5)', 'bg'), 'rgba(22,22,22,0.5)');
});

test('ana ve ikincil metin koyu zeminde AA kontrastı sağlar', () => {
  const page = rgb(mapValue('#ffffff', 'bg'));
  const surface = rgb(mapValue('#f0f0f0', 'bg'));
  for (const c of ['#222222', '#6a6a6a', '#5c5c5c', '#0f766e', '#b42318']) {
    assert.ok(contrast(rgb(mapValue(c, 'text')), page) >= 4.5, c);
    assert.ok(contrast(rgb(mapValue(c, 'text')), surface) >= 4.5, c);
  }
  assert.equal(mapValue('#fff', 'text'), '#ffffff');
});

test('seçiciler tema özniteliğiyle eşit özgüllükte öneklenir', () => {
  assert.equal(prefixSelector('.a, html:root body .b'), '[data-theme=dark] .a,html[data-theme=dark]:root body .b');
  assert.equal(prefixSelector(':root,:host'), ':root[data-theme=dark]');
});

test('koyu CSS yapıyı korur: katman, iç içe kural, !important ve var()', () => {
  const css = ':root{--c:#222}@layer utilities{.a{color:var(--c);padding:1px;&:hover{@media (hover:hover){background:#fff}}}}.b{border:1px solid #ebebeb!important}@font-face{src:url(x)}';
  const out = darkCss(css);
  assert.match(out, /@layer utilities\{\[data-theme=dark\] \.a\{color:#[0-9a-f]{6};&:hover\{@media \(hover:hover\)\{background:#161616;\}\}\}\}/);
  assert.match(out, /\[data-theme=dark\] \.b\{border:1px solid #[0-9a-f]{6}!important;\}/);
  assert.doesNotMatch(out, /padding|font-face/);
});

test('tema betiği head başına, düğme menünün önüne eklenir', () => {
  const html = '<html><head><title>x</title></head><body><nav><button class="site-menu-button" type="button"></button></nav></body></html>';
  const out = injectThemeShell(html);
  assert.match(out, /^<html><head><script data-theme-init="v1"/);
  const withCharset = injectThemeShell('<html><head><meta charset="utf-8"><title>x</title></head><body></body></html>');
  assert.match(withCharset, /<meta charset="utf-8"><script data-theme-init="v1"/);
  assert.match(out, /<button class="theme-toggle"[^>]*hidden>[\s\S]*<\/button><button class="site-menu-button"/);
  assert.match(out, /<script data-theme-toggle-js="v1"[^>]*>[\s\S]*<\/script><\/body>/);
});
