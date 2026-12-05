import test from 'node:test';
import assert from 'node:assert/strict';
import {addTransparencyBlock,TRANSPARENCY_ROUTES} from '../scripts/apply-editorial-transparency.js';
import {DATA_2026} from '../src/data-2026.js';
import {readPublishedPayrollAudit} from '../content/payroll-audit-report.js';
import {getPageMetadata,formatSiteDateTr} from '../content/site-metadata.js';
const doc=body=>'<html><head></head><body><main>'+body+'</main></body></html>';
test('A14 source metadata is linked only when the source appears in the page',()=>{
 const source=DATA_2026.sources.minimumWage;
 const html=doc('<a href="'+source.url+'">Kaynak</a>');
 const result=addTransparencyBlock(html,'/gunluk-ucret-hesaplama/');
 assert.ok(result.includes(source.documentTitle));
 assert.ok(result.includes(source.legalBasis));
 assert.ok(result.includes('datetime="'+source.publishedAt+'"'));
 assert.doesNotMatch(result,/Kaynağa özel kontrol:|Ayrı kayıt bulunmuyor/);
 assert.ok(!result.includes(DATA_2026.sources.sgk.documentTitle));
 assert.equal(addTransparencyBlock(result,'/gunluk-ucret-hesaplama/'),result);
});
test('A14 no independent review or fictitious source access date',()=>{
 const path='/net-maastan-kidem-tazminati-hesaplama/';
 assert.equal(getPageMetadata(path).reviewedAt,undefined);
 const result=addTransparencyBlock(doc('<h1>Kıdem</h1>'),path);
 assert.doesNotMatch(result,/Kayıtlı içerik \/ veri kontrolü|Son güncelleme<\/dt>|Kaynağa özel kontrol:/);
 const dates=[...result.matchAll(/<time datetime="([^"]+)"/g)].map(m=>m[1]);
 assert.deepEqual(dates,[readPublishedPayrollAudit().executedAt]);
 assert.ok(result.includes('Maaşım.net Editör Ekibi'));
 assert.match(result,/id="sayfa-kaynaklari"/);
 assert.doesNotMatch(result,/bağımsız uzman onayı|Ayrı kayıt bulunmuyor|yayımlanmıyor/);
 assert.match(result,/Sayfaya özgü kaynaklar/);
 assert.match(result,/Bu araç resmî bordro veya vergi danışmanlığı yerine geçmez\./);
 assert.ok(TRANSPARENCY_ROUTES.includes('/'));
 assert.ok(TRANSPARENCY_ROUTES.includes('/blog/2026-maas-vergi-dilimleri/'));
});

test('Prompt 7 audit date is separate from editorial and source dates',()=>{
 const audit=readPublishedPayrollAudit();
 const result=addTransparencyBlock(doc('<h1>Kıdem</h1>'),'/net-maastan-kidem-tazminati-hesaplama/',audit);
 assert.ok(result.includes(audit.passed+'/'+audit.total+' standart 2026 bordro sınır testi'));
 assert.ok(result.includes('Son kayıtlı başarılı test: <time datetime="'+audit.executedAt+'">'+formatSiteDateTr(audit.executedAt)+'</time>'));
 assert.doesNotMatch(result,/Son güncelleme:|Kaynağa özel kontrol:/);
});
