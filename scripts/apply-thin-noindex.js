import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { THIN_NOINDEX_PATHS } from '../content/thin-content.js';

export const THIN_ROBOTS_META = '<meta name="robots" content="noindex, follow">';

export function applyThinNoindexToHtml(html, path) {
  const robots = /<meta\s+name=["']robots["'][^>]*>/i;
  if (robots.test(html)) return html.replace(robots, THIN_ROBOTS_META);
  if (!/<\/head>/i.test(html)) throw new Error('head kapanışı bulunamadı: ' + path);
  return html.replace(/<\/head>/i, THIN_ROBOTS_META + '</head>');
}

export async function applyThinNoindex(distDir) {
  for (const path of THIN_NOINDEX_PATHS) {
    const file = join(distDir, path.replace(/^\/+|\/+$/g, ''), 'index.html');
    const html = await readFile(file, 'utf8');
    await writeFile(file, applyThinNoindexToHtml(html, path), 'utf8');
  }
  console.log('İnce içerik noindex: ' + THIN_NOINDEX_PATHS.size + ' sayfa.');
}
