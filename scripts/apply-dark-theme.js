import { readFile, readdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { collectVars, darkCss, parseCss } from '../src/theme-dark.js';

// Koyu/açık tema: tüm CSS'in koyu karşılığı derlemede üretilir. Tema, ilk boyamadan
// önce <head> başındaki küçük betikle seçilir (localStorage > prefers-color-scheme).
// URL ve içerik değişmez; JS kapalıyken site açık temada eksiksiz çalışır.
export const DARK_THEME_MARKER = 'data-theme-dark="v1"';
export const THEME_INIT_MARKER = 'data-theme-init="v1"';
export const THEME_TOGGLE_MARKER = 'data-theme-toggle';
const CSS_MARKER = '/*theme-dark:v1*/';

const INIT_SCRIPT = `<script ${THEME_INIT_MARKER} data-cookieconsent="ignore">(function(){var t;try{t=localStorage.getItem("theme")}catch(e){}if(t!=="dark"&&t!=="light")t=window.matchMedia&&matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";document.documentElement.setAttribute("data-theme",t)})()</script>`;

const ICONS = '<svg class="theme-toggle__moon" aria-hidden="true" viewBox="0 0 24 24" width="20" height="20"><path fill="currentColor" d="M20.7 14.6A8.5 8.5 0 0 1 9.4 3.3a.7.7 0 0 0-.9-.9A10 10 0 1 0 21.6 15.5a.7.7 0 0 0-.9-.9Z"/></svg><svg class="theme-toggle__sun" aria-hidden="true" viewBox="0 0 24 24" width="20" height="20"><circle cx="12" cy="12" r="4.5" fill="currentColor"/><path stroke="currentColor" stroke-width="2" stroke-linecap="round" d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8"/></svg>';
const TOGGLE_BUTTON = `<button class="theme-toggle" type="button" ${THEME_TOGGLE_MARKER} aria-pressed="false" aria-label="Koyu temayı aç" hidden>${ICONS}</button>`;

const TOGGLE_SCRIPT = `<script data-theme-toggle-js="v1" data-cookieconsent="ignore">(function(){var d=document.documentElement,mq=window.matchMedia?matchMedia("(prefers-color-scheme: dark)"):null;function stored(){try{return localStorage.getItem("theme")}catch(e){return null}}function sync(){var dark=d.getAttribute("data-theme")==="dark";document.querySelectorAll("[data-theme-toggle]").forEach(function(b){b.hidden=false;b.setAttribute("aria-pressed",dark?"true":"false");b.setAttribute("aria-label",dark?"Açık temaya geç":"Koyu temaya geç");b.title=dark?"Açık tema":"Koyu tema"})}document.querySelectorAll("[data-theme-toggle]").forEach(function(b){b.addEventListener("click",function(){var next=d.getAttribute("data-theme")==="dark"?"light":"dark";d.setAttribute("data-theme",next);try{localStorage.setItem("theme",next)}catch(e){}sync()})});if(mq&&mq.addEventListener)mq.addEventListener("change",function(e){var s=stored();if(s!=="dark"&&s!=="light"){d.setAttribute("data-theme",e.matches?"dark":"light");sync()}});sync()})()</script>`;

const STYLE_BLOCK = /<style\b([^>]*)>([\s\S]*?)<\/style>/gi;

async function files(dir, ext) {
  const out = [];
  async function walk(current) {
    for (const entry of await readdir(current, { withFileTypes: true })) {
      const path = join(current, entry.name);
      if (entry.isDirectory()) await walk(path);
      else if (entry.name.endsWith(ext)) out.push(path);
    }
  }
  await walk(dir);
  return out;
}

function stripDark(html) {
  return html
    .replace(new RegExp(`<style ${DARK_THEME_MARKER}>[\\s\\S]*?</style>`, 'g'), '')
    .replace(new RegExp(`<script ${THEME_INIT_MARKER}[^>]*>[\\s\\S]*?</script>`, 'g'), '')
    .replace(/<script data-theme-toggle-js="v1"[^>]*>[\s\S]*?<\/script>/g, '')
    .replace(/<button class="theme-toggle"[^>]*data-theme-toggle[\s\S]*?<\/button>/g, '');
}

export function injectThemeShell(html) {
  let next = html;
  // Charset ilk 1024 baytta kalmalı: betik varsa charset etiketinin hemen ardına eklenir.
  const headAt = next.search(/<head[\s>]/i);
  const headEnd = next.search(/<\/head>/i);
  const charset = next.slice(headAt, headEnd).match(/<meta\s+charset=[^>]*>/i);
  if (charset) next = next.replace(charset[0], `${charset[0]}${INIT_SCRIPT}`);
  else next = next.replace(/<head(\s[^>]*)?>/i, (m) => `${m}${INIT_SCRIPT}`);
  if (next.includes('<button class="site-menu-button"')) {
    next = next.replace('<button class="site-menu-button"', `${TOGGLE_BUTTON}<button class="site-menu-button"`);
  } else {
    next = next.replace(/<body(\s[^>]*)?>/i, (m) => `${m}${TOGGLE_BUTTON.replace('class="theme-toggle"', 'class="theme-toggle theme-toggle--floating"')}`);
  }
  next = next.replace(/<\/body>/i, `${TOGGLE_SCRIPT}</body>`);
  return next;
}

export async function applyDarkTheme(distDir) {
  const cssFiles = await files(join(distDir, 'assets'), '.css');
  const htmlFiles = await files(distDir, '.html');

  const cssText = new Map();
  for (const file of cssFiles) {
    const raw = await readFile(file, 'utf8');
    const at = raw.indexOf(CSS_MARKER);
    cssText.set(file, at >= 0 ? raw.slice(0, at).trimEnd() : raw);
  }
  const htmlText = new Map();
  const inlineBlocks = new Set();
  for (const file of htmlFiles) {
    const html = stripDark(await readFile(file, 'utf8'));
    htmlText.set(file, html);
    for (const [, , body] of html.matchAll(STYLE_BLOCK)) inlineBlocks.add(body);
  }

  // Değişkenler: önce harici CSS, sonra satır içi bloklar (token katmanı en son yazılır).
  const vars = new Map();
  for (const css of cssText.values()) collectVars(parseCss(css).items, vars);
  const ordered = [...inlineBlocks].sort((a, b) => Number(a.includes('--ds-')) - Number(b.includes('--ds-')));
  for (const css of ordered) collectVars(parseCss(css).items, vars);

  for (const [file, css] of cssText) {
    const dark = darkCss(css, vars);
    await writeFile(file, dark ? `${css}\n${CSS_MARKER}${dark}\n` : css);
  }

  const cache = new Map();
  for (const [file, html] of htmlText) {
    let next = html.replace(STYLE_BLOCK, (block, attrs, body) => {
      if (!cache.has(body)) cache.set(body, darkCss(body, vars));
      const dark = cache.get(body);
      return dark ? `${block}<style ${DARK_THEME_MARKER}>${dark}</style>` : block;
    });
    next = injectThemeShell(next);
    await writeFile(file, next);
  }
  return { css: cssFiles.length, html: htmlFiles.length };
}
