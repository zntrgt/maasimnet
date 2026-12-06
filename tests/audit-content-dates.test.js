import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, writeFile, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { visibleUpdateCount } from '../scripts/verify-content-dates.js';
import { applyContentDates } from '../scripts/apply-content-dates.js';
import { getPageMetadata, formatSiteDateTr } from '../content/site-metadata.js';

test('visible attributed fields and schema use the same page dates', async()=>{
  const dir=await mkdtemp(join(tmpdir(),'maasim-dates-'));
  try {
    await writeFile(join(dir,'index.html'),`<html><head><link rel="canonical" href="https://maasim.net/"><script type="application/ld+json">{"@type":"WebPage","datePublished":"2026-07-29","dateModified":"2026-07-29"}</script></head><body><main><h1>Maaş hesaplama</h1><dt class="label">Son güncelleme</dt><dd class="value">29 Temmuz 2026</dd><aside id="home-freshness"><dl><div><dt>İlk yayın</dt><dd>29 Temmuz 2026</dd></div></dl></aside><aside>İlk yayın 2026-07-29 · Son güncelleme 2026-07-29 · Son mevzuat kontrolü 2026-09-04</aside></main></body></html>`);
    await applyContentDates(dir);
    const html=await readFile(join(dir,'index.html'),'utf8');
    const date=getPageMetadata('/').modifiedAt;
    assert.equal((html.match(/Son güncelleme/g)||[]).length,1);
    assert.ok(html.includes('<h1>Maaş hesaplama</h1><p class="page-update-meta" data-page-update="v1">Son güncelleme: <time datetime="'+date+'">'+formatSiteDateTr(date)+'</time>'));
    assert.ok(html.includes('"dateModified":"'+date+'"'));
    assert.ok(html.includes('property="article:modified_time" content="'+date+'"'));
    assert.ok(html.includes('href="#sayfa-kaynaklari"'));
    assert.ok(html.includes('id="sayfa-kaynaklari"'));
    assert.ok(!html.includes('id="home-freshness"'));
    assert.ok(!html.includes('İlk yayın 2026-07-29'));
    assert.ok(!html.includes('<dd class="value">'));
    const checked=getPageMetadata('/').reviewedAt;
    assert.ok(html.includes('data-parameter-check="v1">Parametreler: <time datetime="'+checked+'">'+formatSiteDateTr(checked)+'</time>'));
  } finally { await rm(dir,{recursive:true,force:true}); }
});
test('blog publication dates follow their original generator dates',()=>{
  assert.equal(getPageMetadata('/blog/100000-tl-brut-maas-neti-2026/').publishedAt,'2026-07-30');
  assert.equal(getPageMetadata('/blog/maas-zam-gorusmesi-nasil-yapilir/').publishedAt,'2026-07-31');
});

test('conceptual update mentions in editorial policy and retirement copy are not date labels',()=>{
  // Exact copy from the page generators; prose is intentionally unchanged.
  const editorial='<li><strong>Yayın sonrası güncellik izlenir.</strong> Mevzuat veya parametre değişirse ilgili içerik güncellenir; yalnız build çalıştığı için son güncelleme tarihi değiştirilmez.</li><li><strong>Düzeltmeler görünür biçimde uygulanır.</strong> Maddi hata tespit edilirse içerik düzeltilir; karar etkisi olan değişikliklerde güncelleme tarihi yenilenir. Sayfadaki son güncelleme kaydı, ayrıntılı bir geçmişin mevcut olmadığı durumlarda tam değişiklik geçmişi gibi sunulmaz.</li><article class="authority-card"><h2>Güncellik</h2><p>Yayın tarihi ile son güncelleme tarihi aynı kavram değildir. <code>dateModified</code> yalnız içerikte anlamlı bir değişiklik olduğunda yenilenir.</p></article>';
  const retirement='<p>Sayfanın “son güncelleme” tarihi her gün otomatik değiştirilmez. Yalnızca kullanıcının kararını veya konunun hukuki durumunu anlamlı biçimde etkileyen yeni bir bilgi eklendiğinde yenilenir. Böylece “güncel” görünmek için sahte tazelik oluşturulmaz.</p>';
  assert.equal(visibleUpdateCount(editorial),0);
  assert.equal(visibleUpdateCount(retirement),0);
  const label='<p>Son güncelleme: <time datetime="2026-11-25">25 Kasım 2026</time></p>';
  assert.equal(visibleUpdateCount(label+editorial+retirement),1);
});
test('duplicate dated update boxes still fail the single-date guard',()=>{
  const primary='<p data-page-update="v1">Son güncelleme: <time datetime="2026-11-25">25 Kasım 2026</time></p>';
  for(const duplicate of [
    '<aside><strong>Son güncelleme:</strong> 30 Temmuz 2026</aside>',
    '<aside>Son güncelleme: 2026-07-30</aside>',
    '<aside>Son güncelleme: <time datetime="2026-07-30">30 Temmuz 2026</time></aside>'
  ]){
    const count=visibleUpdateCount(primary+duplicate);
    assert.equal(count,2);
    assert.notEqual(count,1);
  }
  assert.equal(visibleUpdateCount('<p>Son güncelleme: '+ 'x'.repeat(201)+' 30 Temmuz 2026</p>'),0);
  assert.equal(visibleUpdateCount('<script>Son güncelleme: 2026-07-30</script>'+primary),1);
});
