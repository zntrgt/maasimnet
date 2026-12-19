import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { readPublishedPayrollAudit } from '../content/payroll-audit-report.js';
import { TRANSPARENCY_ROUTES, GENERAL_PAYROLL_SOURCES, RETIREMENT_SOURCES, exactSourceLinks, historicalYearOf } from './apply-editorial-transparency.js';
import { KADEMELI_EMEKLILIK as RETIREMENT } from '../content/kademeli-emeklilik.js';
import { EDITORIAL_AUTHORITY } from '../content/editorial-authority.js';
import { SITE_METADATA, getPageMetadata } from '../content/site-metadata.js';
import { indexableBlogPosts, blogOutputPath } from '../content/blog-manifest.js';

const dist = join(process.cwd(), 'dist');
const failures = [];
const { auditPrompt14 } = await import('./verify-prompt14.js');
await auditPrompt14(dist);

function jsonLdNodes(html, label) {
  const nodes = [];
  for (const match of html.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      const parsed = JSON.parse(match[1]);
      if (Array.isArray(parsed)) nodes.push(...parsed);
      else if (Array.isArray(parsed?.['@graph'])) nodes.push(...parsed['@graph']);
      else nodes.push(parsed);
    } catch {
      failures.push(`${label}: geçersiz JSON-LD`);
    }
  }
  return nodes;
}

function hasType(node, type) {
  const current = node?.['@type'];
  return Array.isArray(current) ? current.includes(type) : current === type;
}

const authorityPages = [
  ['/hakkimizda/', 'AboutPage'],
  ['/editoryal-politika/', 'WebPage'],
  ['/kaynak-politikasi/', 'WebPage']
];

for (const [route, pageType] of authorityPages) {
  const html = await readFile(join(dist, route.replace(/^\/+|\/+$/g, ''), 'index.html'), 'utf8');
  const nodes = jsonLdNodes(html, route);
  const organization = nodes.find((node) => hasType(node, 'Organization') && node['@id'] === EDITORIAL_AUTHORITY.site.organizationId);
  const page = nodes.find((node) => hasType(node, pageType) && node.url === `${EDITORIAL_AUTHORITY.site.origin}${route}`);
  const canonical = html.match(/<link\b[^>]*rel=["']canonical["'][^>]*href=["']([^"']+)["']/i)?.[1] || '';

  if (!organization) failures.push(`${route}: merkezi Maaşım.net Organization entity yok`);
  if (!page) failures.push(`${route}: ${pageType} schema yok`);
  if (canonical !== `${EDITORIAL_AUTHORITY.site.origin}${route}`) failures.push(`${route}: canonical yanlış (${canonical})`);
  if (!html.includes('/editoryal-politika/') && route !== '/editoryal-politika/') failures.push(`${route}: editoryal politika iç linki yok`);
  if (!html.includes('/kaynak-politikasi/') && route !== '/kaynak-politikasi/') failures.push(`${route}: kaynak politikası iç linki yok`);
  if (!html.includes('/hesaplama-metodolojisi/')) failures.push(`${route}: metodoloji iç linki yok`);
}

for (const post of indexableBlogPosts) {
  const html = await readFile(join(dist, blogOutputPath(post)), 'utf8');
  const nodes = jsonLdNodes(html, post.slug);
  const article = nodes.find((node) => hasType(node, 'Article') || hasType(node, 'BlogPosting'));

  if (!html.includes('class="editorial-byline"')) failures.push(`${post.slug}: görünür editoryal byline yok`);
  if (!html.includes('href="/editoryal-politika/"')) failures.push(`${post.slug}: editoryal politika linki yok`);
  if (!html.includes('href="/kaynak-politikasi/"')) failures.push(`${post.slug}: kaynak politikası linki yok`);

  if (!article) {
    failures.push(`${post.slug}: Article/BlogPosting schema bulunamadı`);
    continue;
  }

  if (article.author?.['@type'] !== 'Organization') failures.push(`${post.slug}: author Organization değil`);
  if (article.author?.name !== EDITORIAL_AUTHORITY.editorialTeam.name) failures.push(`${post.slug}: author adı merkezi entity ile eşleşmiyor`);
  if (article.author?.url !== EDITORIAL_AUTHORITY.editorialTeam.url) failures.push(`${post.slug}: author.url kurumsal ekip sayfasına gitmiyor`);
  if (article.reviewedBy !== undefined) failures.push(`${post.slug}: doğrulanmamış reviewedBy alanı`);
  if (article.publisher?.['@id'] !== EDITORIAL_AUTHORITY.site.organizationId) failures.push(`${post.slug}: publisher merkezi Organization @id kullanmıyor`);
  if (article.lastReviewed !== getPageMetadata(`/blog/${post.slug}/`).reviewedAt) failures.push(`${post.slug}: lastReviewed merkezi tarihle eşleşmiyor`);
}

const correctionPage = await readFile(join(dist, 'editoryal-politika', 'index.html'), 'utf8');
const correctionSection = correctionPage.match(/<section\b[^>]*id="duzeltme-politikasi"[^>]*>[\s\S]*?<\/section>/)?.[0] || '';
for (const token of ['Düzeltme politikası', '5 iş günü içinde inceleriz', 'Bu süre inceleme içindir', 'href="/iletisim/"', 'mailto:iletisim@maasim.net', 'hassas kişisel veriler göndermeyin']) {
  if (!correctionSection.includes(token)) failures.push('Düzeltme politikası: eksik ifade veya bağlantı: ' + token);
}
const contactPage = await readFile(join(dist, 'iletisim', 'index.html'), 'utf8');
if (!contactPage.includes('5 iş günü içinde inceleriz') || !contactPage.includes('href="/editoryal-politika/#duzeltme-politikasi"')) failures.push('İletişim sayfası: düzeltme süresi veya politika bağlantısı eksik');

const sitemap=await readFile(join(dist,'sitemap.xml'),'utf8');
const llms=await readFile(join(dist,'llms.txt'),'utf8');
for(const route of ['/editoryal-politika/','/kaynak-politikasi/']){
 const html=await readFile(join(dist,route.slice(1),'index.html'),'utf8');
 const meta=getPageMetadata(route);
 const page=jsonLdNodes(html,route).find(n=>n.url===EDITORIAL_AUTHORITY.site.origin+route&&hasType(n,'WebPage'));
 if(page?.datePublished!==meta.publishedAt||page?.dateModified!==meta.modifiedAt)failures.push(route+': politika tarihleri merkezi kayıtla uyuşmuyor');
 if(!sitemap.includes('<loc>https://maasim.net'+route+'</loc>')||!llms.includes('(https://maasim.net'+route+')'))failures.push(route+': sitemap/llms kaydı eksik');
}
const {anchorForRoute}=await import('./apply-auditable-methodology.js');
const report=await readFile(join(dist,'hesaplama-metodolojisi','index.html'),'utf8');
const auditDate=report.match(/<time data-payroll-audit-run datetime="([^"]+)">/)?.[1];
const audit=readPublishedPayrollAudit();
if(auditDate!==audit.executedAt) failures.push('Test raporundaki tarih kayıtlı başarılı test tarihiyle uyuşmuyor');
for(const route of TRANSPARENCY_ROUTES){
 const html=await readFile(join(dist,route.replace(/^\/+|\/+$/g,''),'index.html'),'utf8');
 const block=html.match(/<section\b[^>]*data-editorial-transparency="v1"[^>]*>[\s\S]*?<\/section>/i)?.[0]||'';
 const meta=getPageMetadata(route);
 const retirement=route===RETIREMENT.path;
 const controlTokens=retirement?['Son kayıtlı içerik / kaynak kontrolü: <time datetime="'+RETIREMENT.reviewedAt+'"','href="#tbmm-teklifleri"','Bu sayfa ve koşullu senaryo resmî SGK emeklilik kararı veya kişisel hak tespiti yerine geçmez.']:['href="/hesaplama-metodolojisi/#test-raporu"',audit.passed+'/'+audit.total+' standart 2026 bordro sınır testi','Son kayıtlı başarılı test: <time datetime="'+audit.executedAt+'"','Bu araç resmî bordro veya vergi danışmanlığı yerine geçmez.'];
 for(const token of ['Hazırlayan',EDITORIAL_AUTHORITY.editorialTeam.name,'Dayanak','Kontrol','Yöntem','Kaynak belgeleri','href="/iletisim/"','href="/hesaplama-metodolojisi/'+(anchorForRoute(route)?'#'+anchorForRoute(route):'')+'"',...controlTokens])if(!block.includes(token))failures.push(route+': A14 şeffaflık alanı eksik: '+token);
 if(/Ayrı kayıt bulunmuyor|yayımlanmamıştır|yayımlanmıyor|bağımsız teknik inceleme onayı değildir|tam değişiklik geçmişi yayımlanmıyor/i.test(block)) failures.push(route+': olumsuz eski metin kaldı');
 // Prompt 7: test the final HTML, not only the source template.
 if(/central-kurus-engine|Sayfaya özgü kaynaklar|Sayfadaki konuya özgü kaynak bağlantılarını inceleyebilirsin\./i.test(block)) failures.push(route+': eski kaynak veya motor kodu metni kaldı');
 const basis=block.match(/<dt>Dayanak<\/dt><dd>([\s\S]*?)<\/dd>/)?.[1]||'';
 const plainBasis=basis.replace(/<[^>]+>/g,'').trim();
 if(!/tarafından yayımlanan .*belgeler/.test(plainBasis)||!/<a\b[^>]*href="/.test(basis)) failures.push(route+': Dayanak doğal, bağlantılı kaynak cümlesi olmalı');
 const policyLinks=[...block.matchAll(/<a\b[^>]*href=["']\/kaynak-politikasi\/["'][^>]*>/gi)];
 if(policyLinks.length!==1) failures.push(route+': kaynak politikası bağlantısı blokta tam bir kez bulunmalı');
 const matches=exactSourceLinks(html.replace(block,''));
 const expectedSources=retirement?RETIREMENT_SOURCES:matches.length?matches:GENERAL_PAYROLL_SOURCES;
 const linksOf=value=>new Set([...value.matchAll(/<a\b[^>]*href=["']([^"']+)["']/gi)].map(m=>m[1].replace(/&amp;/g,'&')));
 const blockLinks=linksOf(block),basisLinks=linksOf(basis);
 for(const source of (historicalYearOf(route)?[]:expectedSources))if(!blockLinks.has(source.url)) failures.push(route+': kaynak belge bağlantısı eksik: '+source.url);
 if(retirement){
   if(/bordro|vergi danışmanlığı|\/#test-raporu/i.test(block)) failures.push(route+': ilgisiz bordro dayanağı');
   if(!blockLinks.has(RETIREMENT.sources.emadderPresentation)) failures.push(route+': EMADDER öneri kaynağı eksik');
   const table=html.match(/<h3 id="tbmm-teklifleri">[\s\S]*?<\/table>/)?.[0]||'';
   for(const token of ['2/2755','2/2959','2/3988','2/4068','Komisyonda','Geri alındı']) if(!table.includes(token)) failures.push(route+': teklif tablosu eksik: '+token);
 }
 const histYear=historicalYearOf(route);
 if(histYear){
   if(!plainBasis.includes(histYear+' yılı')||/2026/.test(plainBasis)) failures.push(route+': tarihsel sayfa kendi yılının kaynaklarına dayanmalı');
 }
 if(!retirement&&!matches.length&&!histYear){
   if(plainBasis!=='ÇSGB, GİB ve SGK tarafından yayımlanan 2026 bordro belgeleri (genel başvuru kaynakları).') failures.push(route+': genel kaynak dayanağı yanlış');
   for(const source of GENERAL_PAYROLL_SOURCES)if(!basisLinks.has(source.url)) failures.push(route+': genel Dayanak bağlantısı eksik: '+source.url);
 }

}
console.log('A14 şeffaflık kontrolü: '+TRANSPARENCY_ROUTES.length+' sayfa.');

if (failures.length) {
  console.error('Editoryal otorite doğrulaması başarısız:\n- ' + failures.join('\n- '));
  process.exit(1);
}

console.log(`Editoryal otorite doğrulandı: ${authorityPages.length} politika/kurumsal sayfa, ${indexableBlogPosts.length} blog entity bağlantısı.`);
