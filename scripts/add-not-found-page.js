import { copyFile, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { applyConsentManagement } from './apply-consent-management.js';
import { applyGoogleTags } from './apply-google-tags.js';
import { applyContrastGuard } from './apply-contrast-guard.js';
import { applySharedShell } from './apply-shared-shell.js';

// Özel 404 sayfası. Cloudflare bu dosyayı wrangler.jsonc içindeki assets.not_found_handling = "404-page" ile sunar.
// Hesaplayıcı/SEO adımlarına girmemesi için ayrı bir klasörde yalnızca ortak header/footer, Cookiebot + Consent Mode + Google etiketleri ve kontrast guard
// uygulanır (kırık link ölçümü için), sonra design token ve koyu tema adımlarından önce dist'e eklenir.
const root = process.cwd();
const work = await mkdtemp(join(tmpdir(), 'maasim-404-'));
try {
  await copyFile(join(root, 'content', '404.html'), join(work, '404.html'));
  await mkdir(join(work, 'assets'));
  await copyFile(join(root, 'src', 'site-shell.css'), join(work, 'assets', 'site-shell.css'));
  await applySharedShell(work);
  await applyConsentManagement(work);
  await applyGoogleTags(work);
  await applyContrastGuard(work);
  // Consent blokları head'in başına eklenir; charset ilk 1024 baytta kalmalı.
  const html = (await readFile(join(work, '404.html'), 'utf8'))
    .replace(/\s*<meta\s+charset=["'][^"']+["']\s*\/?\s*>/gi, '')
    .replace(/<head([^>]*)>/i, '<head$1>\n<meta charset="utf-8">');
  await writeFile(join(root, 'dist', '404.html'), html);
} finally {
  await rm(work, { recursive: true, force: true });
}
console.log('404 sayfası eklendi');
