import { readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

// Design v3 (PR 2): ana sayfa sonuç kartı açık zemine geçer, altına kesinti dağılımı eklenir.
export const HOME_RESULT_MARKER = 'data-home-result="v3"';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');

export const BREAKDOWN_SECTION = `<section class="result-breakdown" id="result-breakdown" aria-labelledby="result-breakdown-title" hidden>
    <div class="result-breakdown__head"><h2 id="result-breakdown-title">Brütten nete: aylık ortalama</h2><p>12 aylık bordronun ortalaması</p></div>
    <div id="result-breakdown-body"></div>
    <p class="result-breakdown__note">Aylara göre değişen tutarlar aşağıdaki 12 aylık tabloda.</p>
  </section>`;

export async function applyHomeResultV3(dist) {
  const file = join(dist, 'index.html');
  let html = await readFile(file, 'utf8');
  if (html.includes(HOME_RESULT_MARKER)) return Object.freeze({ changed: false });
  const anchor = '</article><section class="enterprise-trust-strip"';
  if (!html.includes(anchor)) throw new Error('Ana sayfa sonuç kartı bulunamadı: metric-hero sonrası güven şeridi yok.');
  html = html.replace(anchor, `</article>${BREAKDOWN_SECTION}<section class="enterprise-trust-strip"`);
  const css = (await readFile(join(root, 'src', 'home-result-v3.css'), 'utf8')).replace(/\n/g, '');
  html = html.replace(/<\/head>/i, `<style ${HOME_RESULT_MARKER}>${css}</style></head>`);
  await writeFile(file, html, 'utf8');
  console.log('Ana sayfa sonuç kartı v3 uygulandı.');
  return Object.freeze({ changed: true });
}
