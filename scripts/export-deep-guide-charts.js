// Derin rehber kapak grafiklerinin SVG kaynağını hesap motorundan yeniden üretir.
// WebP'ye çevirmek için (Chrome yüklü makinede):
//   google-chrome --headless=new --window-size=1200,675 --screenshot=out.png file://<svg>
//   ardından PNG'yi WebP'ye çevirip assets-source/direct/blog-<slug>-grafik.webp olarak kaydedin.
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { deepGuideChartSvgs } from './add-deep-guide-blogs.js';

const dir = join(process.cwd(), 'assets-source', 'deep-guide-charts');
await mkdir(dir, { recursive: true });
for (const [slug, svg] of Object.entries(deepGuideChartSvgs())) {
  await writeFile(join(dir, `blog-${slug}-grafik.svg`), svg);
}
console.log('Derin rehber grafik kaynakları güncellendi.');
