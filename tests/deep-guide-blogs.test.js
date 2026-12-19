import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';
import { deepGuidePosts, deepGuideChartSvgs, deepGuideSlugs, deepGuideChartAsset } from '../scripts/add-deep-guide-blogs.js';

test('derin rehberlerin kapak grafikleri hesap motoru çıktısıyla güncel', async () => {
  for (const [slug, svg] of Object.entries(deepGuideChartSvgs())) {
    const committed = await readFile(new URL(`../assets-source/deep-guide-charts/blog-${slug}-grafik.svg`, import.meta.url), 'utf8');
    assert.equal(committed, svg, `${slug}: motor çıktısı değişti; node scripts/export-deep-guide-charts.js çalıştırıp WebP'yi yenileyin`);
    const webp = await stat(new URL(`../assets-source/direct/${deepGuideChartAsset(slug)}`, import.meta.url));
    assert.ok(webp.size > 1000);
  }
});

test('derin rehberler 2027 senaryolarını resmî değer gibi sunmaz', () => {
  const posts = deepGuidePosts();
  assert.deepEqual(posts.map((p) => p.slug), [...deepGuideSlugs]);
  for (const post of posts.slice(0, 2)) {
    assert.match(post.body, /senaryo/i);
    assert.match(post.answer, /açıklanmadı|resmîleşmedi/);
  }
  for (const post of posts) {
    assert.ok(post.description.length >= 105 && post.description.length <= 160, `${post.slug} meta ${post.description.length}`);
    assert.ok(post.body.includes('class="maasim-original-data"'));
    assert.ok(post.faq.length >= 5);
  }
});
