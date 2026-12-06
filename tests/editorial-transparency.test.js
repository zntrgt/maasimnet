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
 assert.deepEqual(dates,[readPublishedPayrollAudit().executedAt,...[DATA_2026.sources.minimumWage,DATA_2026.sources.incomeTax,DATA_2026.sources.sgk].flatMap(source=>[source.publishedAt,source.reviewedAt].filter(Boolean))]);
 assert.ok(result.includes('Maaşım.net Editör Ekibi'));
 assert.match(result,/id="sayfa-kaynaklari"/);
 assert.doesNotMatch(result,/bağımsız uzman onayı|Ayrı kayıt bulunmuyor|yayımlanmıyor/);
 assert.match(result,/2026 bordro belgeleri \(genel başvuru kaynakları\)/);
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

test('Prompt 7 source attribution is natural, linked and unique for general or matched sources',()=>{
 const sources=[DATA_2026.sources.minimumWage,DATA_2026.sources.incomeTax,DATA_2026.sources.sgk];
 const expected='ÇSGB, GİB ve SGK tarafından yayımlanan 2026 bordro belgeleri (genel başvuru kaynakları).';
 const general=addTransparencyBlock(doc('<h1>Rehber</h1>'),'/blog/rehber/');
 const dayanak=general.match(/<dt>Dayanak<\/dt><dd>([\s\S]*?)<\/dd>/)[1];
 assert.equal(dayanak.replace(/<[^>]+>/g,''),expected);
 for(const source of sources)assert.ok(dayanak.includes('href="'+source.url+'"'));
 const specific=addTransparencyBlock(doc('<a href="'+sources[0].url+'">Kaynak</a>'),'/gunluk-ucret-hesaplama/');
 const basis=specific.match(/<dt>Dayanak<\/dt><dd>([\s\S]*?)<\/dd>/)[1];
 assert.equal(basis.replace(/<[^>]+>/g,''),'ÇSGB tarafından yayımlanan 2026 bordro dönemine ilişkin belgeler.');
 assert.ok(basis.includes('href="'+sources[0].url+'"'));
 assert.ok(!basis.includes(sources[1].url));
 for(const html of [general,specific,addTransparencyBlock(doc('<h1>Maaş</h1>'),'/')]){
   const block=html.match(/<section\b[^>]*data-editorial-transparency="v1"[^>]*>[\s\S]*?<\/section>/)[0];
   assert.doesNotMatch(block,/central-kurus-engine|Sayfaya özgü kaynaklar|Sayfadaki konuya özgü kaynak bağlantılarını inceleyebilirsin/);
   assert.equal((block.match(/href="\/kaynak-politikasi\/"/g)||[]).length,1);
 }
});


test('Kademeli emeklilik uses retirement sources instead of payroll audit',async()=>{
 const {KADEMELI_EMEKLILIK:d}=await import('../content/kademeli-emeklilik.js');
 const result=addTransparencyBlock(doc('<h1>Emeklilik</h1>'),d.path);
 const block=result.match(/<section\b[^>]*data-editorial-transparency="v1"[^>]*>[\s\S]*?<\/section>/)[0];
 assert.match(block,/Son kayıtlı içerik \/ kaynak kontrolü/);
 assert.ok(block.includes('datetime="'+d.reviewedAt+'"'));
 assert.ok(block.includes(d.sources.sgk4a));
 assert.ok(block.includes(d.sources.proposal3988));
 assert.ok(block.includes(d.sources.emadderPresentation));
 assert.doesNotMatch(block,/bordro|\/test-raporu\//i);
 assert.equal(addTransparencyBlock(result,d.path),result);
});
