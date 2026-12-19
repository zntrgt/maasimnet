import { dateScope } from './apply-content-dates.js';
import { access, readFile, readdir } from 'node:fs/promises';
import { dirname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { getPageMetadata, formatSiteDateTr, STANDARD_FRESHNESS_PATHS, GEO_CONTENT_ROUTES } from '../content/site-metadata.js';
import { GEO_ANSWERS, salaryExamples } from './add-geo-answers.js';
import { runPayrollAudit } from '../src/payroll-audit.js';

async function walkHtml(dir, output = []) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) await walkHtml(path, output);
    else if (entry.name.endsWith('.html')) output.push(path);
  }
  return output;
}

function pagePath(html, file, distDir) {
  const canonical = html.match(/<link\b[^>]*rel=["']canonical["'][^>]*href=["']([^"']+)["'][^>]*>/i)
    || html.match(/<link\b[^>]*href=["']([^"']+)["'][^>]*rel=["']canonical["'][^>]*>/i);
  if (canonical) return new URL(canonical[1], 'https://maasim.net').pathname;

  const relativePath = relative(distDir, file).split(sep).join('/');
  if (relativePath === 'index.html') return '/';
  if (relativePath.endsWith('/index.html')) return `/${relativePath.slice(0, -'index.html'.length)}`;
  return `/${relativePath}`;
}

function hasType(node, names) {
  const types = Array.isArray(node?.['@type']) ? node['@type'] : [node?.['@type']];
  return types.some((type) => names.includes(type));
}

function validateStructuredDates(node, metadata, page, failures) {
  if (Array.isArray(node)) {
    node.forEach((item) => validateStructuredDates(item, metadata, page, failures));
    return;
  }
  if (!node || typeof node !== 'object') return;

  const contentTypes = ['WebPage', 'CollectionPage', 'Article', 'BlogPosting', 'TechArticle', 'Report', 'Dataset', 'WebApplication'];
  if (hasType(node, contentTypes) || Object.hasOwn(node, 'dateModified')) {
    const expected = metadata.modifiedAt;
    if (node.dateModified !== expected) failures.push(`${page}: JSON-LD dateModified ${node.dateModified} yerine ${expected} olmalı.`);
  }

  if (STANDARD_FRESHNESS_PATHS.includes(page) && hasType(node, ['WebPage','CollectionPage','Article','BlogPosting','TechArticle','Report']) && node.datePublished !== metadata.publishedAt) failures.push(`${page}: JSON-LD datePublished merkezi yayın tarihiyle uyuşmuyor.`);

  if (metadata.reviewedAt && (hasType(node, ['Article', 'BlogPosting', 'TechArticle', 'Report']) || Object.hasOwn(node, 'lastReviewed'))) {
    if (node.lastReviewed !== metadata.reviewedAt) failures.push(`${page}: JSON-LD lastReviewed ${node.lastReviewed} yerine ${metadata.reviewedAt} olmalı.`);
  }

  Object.values(node).forEach((value) => validateStructuredDates(value, metadata, page, failures));
}

// Count date labels, not conceptual mentions in editorial prose.
// Preserve a marker for time elements while excluding scripts, styles and comments.
export function visibleUpdateCount(html){
  const body=html.match(/<body\b[^>]*>([\s\S]*?)<\/body>/i)?.[1]||html;
  const text=body
    .replace(/<!--[\s\S]*?-->/g,'')
    .replace(/<(script|style|template)\b[^>]*>[\s\S]*?<\/\1>/gi,'')
    .replace(/<time\b[^>]*>/gi,' [TIME] ')
    .replace(/<[^>]*>/g,' ')
    .replace(/&nbsp;|&#160;|&#xA0;/gi,' ')
    .replace(/\s+/g,' ');
  const labels=[...text.matchAll(/\bSon güncelleme\s*:/g)];
  const datePattern=/(?:\[TIME\]|\b\d{4}-\d{2}-\d{2}\b|\b\d{1,2}\s+(?:Ocak|Şubat|Mart|Nisan|Mayıs|Haziran|Temmuz|Ağustos|Eylül|Ekim|Kasım|Aralık)\s+\d{4}\b)/i;
  return labels.filter((label,i)=>{
    const start=label.index+label[0].length;
    const end=Math.min(start+200,labels[i+1]?.index??text.length);
    return datePattern.test(text.slice(start,end));
  }).length;
}
export async function verifyContentDates(distDir) {
  const failures = [];
  const files = await walkHtml(distDir);

  for (const file of files) {
    // 404 içerik sayfası değil; yayın/güncelleme tarihi taşımaz.
    if (file === join(distDir, '404.html')) continue;
    const html = await readFile(file, 'utf8');
    const path = pagePath(html, file, distDir);
    const metadata = getPageMetadata(path);

    if (!html.includes(`data-page-modified="${metadata.modifiedAt}"`)) {
      failures.push(`${path}: data-page-modified eksik veya yanlış.`);
    }
    if (!html.includes(`<meta name="last-modified" content="${metadata.modifiedAt}">`)) {
      failures.push(`${path}: last-modified meta etiketi eksik veya yanlış.`);
    }
    if (!html.includes(`<meta property="article:modified_time" content="${metadata.modifiedAt}">`)) {
      failures.push(`${path}: article:modified_time eksik veya yanlış.`);
    }

    if(visibleUpdateCount(html)>1) failures.push(path+': görünür Son güncelleme ifadesi birden fazla.');
    if (/<h1\b[^>]*>/i.test(html)) {
      const rows=[...html.matchAll(/<p\b[^>]*data-page-update="v1"[^>]*>[\s\S]*?<\/p>/gi)];
      if(visibleUpdateCount(html)!==1) failures.push(path+': görünür Son güncelleme tam bir kez bulunmalı.');
      if(rows.length!==1) failures.push(path+': tek görünür güncelleme satırı bulunmalı.');
      if(!rows[0]?.[0].includes('Son güncelleme: <time datetime="'+metadata.modifiedAt+'">'+formatSiteDateTr(metadata.modifiedAt)+'</time>')) failures.push(path+': görünür tarih merkezi kayıtla uyuşmuyor.');
      if(!rows[0]?.[0].includes('href="#sayfa-kaynaklari"')||!html.includes('id="sayfa-kaynaklari"')) failures.push(path+': kaynak bağlantısı eksik.');
      if(!/<\/h1>\s*<p\b[^>]*data-page-update="v1"/i.test(html)) failures.push(path+': tarih H1 altında değil.');
      if(html.includes('Son içerik ve sistem güncellemesi:')) failures.push(path+': eski footer tarihi kaldı.');
      const scope=dateScope(metadata);
      if(scope.checkedAt&&!html.includes('data-parameter-check="v1">Parametreler: <time datetime="'+scope.checkedAt+'">')) failures.push(path+': parametre kontrol tarihi eksik.');
    }
    for (const match of html.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
      try {
        validateStructuredDates(JSON.parse(match[1].trim()), metadata, path, failures);
      } catch (error) {
        failures.push(`${path}: JSON-LD okunamadı: ${error.message}`);
      }
    }
  }

  const expectedRoutes = GEO_ANSWERS.map(a=>a.path).sort();
  if (JSON.stringify(expectedRoutes)!==JSON.stringify([...GEO_CONTENT_ROUTES].sort())) failures.push('GEO rota listesi ile içerik tarihleri uyumsuz.');
  for (const a of GEO_ANSWERS) {
    const html = await readFile(join(distDir,a.path.replace(/^\/+|\/+$/g,''),'index.html'),'utf8');
    const answers=[...html.matchAll(/<p\b[^>]*data-geo-answer="v1"[^>]*>[\s\S]*?<\/p>/gi)];
    if(answers.length!==1) failures.push(a.path+': tek görünür GEO cevabı bulunmalı.');
    const prefix=html.slice(html.search(/<main\b/i),answers[0]?.index??0).replace(/<[^>]+>/g,' ').trim().split(/\s+/).filter(Boolean);
    if(prefix.length>=100) failures.push(a.path+': cevap ilk 100 kelime içinde değil.');
    if(answers[0]&&!/\d/.test(answers[0][0])) failures.push(a.path+': sayısal cevap eksik.');
    for(const [source] of a.sources) if(!answers[0]?.[0].includes(source.replace(/&/g,'&amp;'))) failures.push(a.path+': cevap kaynağı eksik: '+source);
  }
  const home=await readFile(join(distDir,'index.html'),'utf8');
  const exampleTable=home.match(/<section\b[^>]*id="2026-brut-net-ornekleri"[^>]*>[\s\S]*?<\/section>/i)?.[0]||'';
  const examples=salaryExamples();
  if(examples.length!==5||examples[3].januaryKurus!==7595303||examples[3].decemberKurus!==6715680||examples[3].averageKurus!==6949014||examples[3].annualKurus!==83388163) failures.push('A6 100.000 TL referans bordro vakası uyuşmuyor.');
  if(!exampleTable||[...exampleTable.matchAll(/<tr>/g)].length!==6) failures.push('A6 5 örnek satırlı statik tablo eksik.');
  for(const row of examples) for(const key of ['grossKurus','januaryKurus','decemberKurus','averageKurus']) {
    const value=(row[key]/100).toLocaleString('tr-TR',{minimumFractionDigits:2,maximumFractionDigits:2})+' TL';
    if(!exampleTable.includes(value)) failures.push('A6 örnek tablosunda tutar eksik: '+value);
  }
  const audit = runPayrollAudit();
  const reportPath = join(distDir, 'hesaplama-metodolojisi', 'index.html');
  await access(reportPath);
  const report = await readFile(reportPath, 'utf8');
  if (!report.includes('sınır testi geçti') || !report.includes(`${audit.passed}/${audit.total}`)) {
    failures.push('/test-raporu/: başarılı test özeti bulunamadı.');
  }

  const sitemap = await readFile(join(distDir, 'sitemap.xml'), 'utf8');
  if (sitemap.includes('<loc>https://maasim.net/test-raporu/</loc>') || !sitemap.includes('<loc>https://maasim.net/hesaplama-metodolojisi/</loc>')) {
    failures.push('Test raporu için kanonik sitemap kaydı yanlış.');
  }
  let sampled=0;
  for (const match of sitemap.matchAll(/<url>[\s\S]*?<loc>([^<]+)<\/loc>[\s\S]*?<lastmod>([^<]+)<\/lastmod>[\s\S]*?<\/url>/gi)) {
    const url = new URL(match[1]);
    const expected = getPageMetadata(url.pathname).modifiedAt;
    if (match[2] !== expected) failures.push(`${url.pathname}: sitemap lastmod ${match[2]} yerine ${expected} olmalı.`);
    const file=join(distDir,url.pathname.replace(/^\/+|\/+$/g,''),'index.html');
    const html=await readFile(file,'utf8');
    if(!html.includes('data-page-update="v1">Son güncelleme: <time datetime="'+expected+'">')) failures.push(url.pathname+': sitemap ve görünür tarih farklı.');
    if(visibleUpdateCount(html)!==1) failures.push(url.pathname+': sitemap URL görünür güncelleme sayısı 1 olmalı.');
    sampled++;

  }

  if(sampled<20) failures.push('En az 20 sitemap URL doğrulanmalı.');
  if (failures.length) throw new Error(`Merkezi tarih doğrulaması başarısız:\n${failures.join('\n')}`);
  console.log(`merkezi içerik tarihleri doğrulandı: ${files.length} HTML`);
  return true;
}

const currentFile = fileURLToPath(import.meta.url);
if (process.argv[1] === currentFile) {
  const root = dirname(dirname(currentFile));
  await verifyContentDates(join(root, 'dist'));
}
