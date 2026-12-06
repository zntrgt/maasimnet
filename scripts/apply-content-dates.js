import { parameterStatus2027, DATA_2027 } from '../src/data-2027.js';
import { readFile, readdir, writeFile } from 'node:fs/promises';
import { join, relative, sep } from 'node:path';
import { DATA_2026 } from '../src/data-2026.js';
import { formatSiteDateTr, getPageMetadata, SITE_METADATA, STANDARD_FRESHNESS_PATHS } from '../content/site-metadata.js';

async function walkHtml(dir, output = []) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) await walkHtml(path, output);
    else if (entry.name.endsWith('.html')) output.push(path);
  }
  return output;
}

function pathFromHtml(html, file, distDir) {
  const canonical = html.match(/<link\b[^>]*rel=["']canonical["'][^>]*href=["']([^"']+)["'][^>]*>/i)
    || html.match(/<link\b[^>]*href=["']([^"']+)["'][^>]*rel=["']canonical["'][^>]*>/i);
  if (canonical) {
    try {
      return new URL(canonical[1], 'https://maasim.net').pathname;
    } catch {
      // Relative path fallback below.
    }
  }

  const relativePath = relative(distDir, file).split(sep).join('/');
  if (relativePath === 'index.html') return '/';
  if (relativePath.endsWith('/index.html')) return `/${relativePath.slice(0, -'index.html'.length)}`;
  return `/${relativePath}`;
}

function hasType(node, names) {
  const types = Array.isArray(node?.['@type']) ? node['@type'] : [node?.['@type']];
  return types.some((type) => names.includes(type));
}

function updateStructuredDates(node, metadata) {
  if (Array.isArray(node)) {
    node.forEach((item) => updateStructuredDates(item, metadata));
    return;
  }
  if (!node || typeof node !== 'object') return;

  const contentTypes = ['WebPage', 'CollectionPage', 'Article', 'BlogPosting', 'TechArticle', 'Report', 'Dataset', 'WebApplication'];
  if (hasType(node, contentTypes) || Object.hasOwn(node, 'dateModified')) {
    node.dateModified = metadata.modifiedAt;
  }

  if (hasType(node, ['WebPage', 'CollectionPage', 'Article', 'BlogPosting', 'TechArticle', 'Report']) && (!node.datePublished || STANDARD_FRESHNESS_PATHS.includes(metadata.path))) {
    node.datePublished = metadata.publishedAt;
  }

  if (metadata.reviewedAt && (hasType(node, ['Article', 'BlogPosting', 'TechArticle', 'Report']) || Object.hasOwn(node, 'lastReviewed'))) {
    node.lastReviewed = metadata.reviewedAt;
  }

  Object.values(node).forEach((value) => updateStructuredDates(value, metadata));
}

function updateJsonLd(html, metadata, pagePath) {
  return html.replace(/<script\b([^>]*type=["']application\/ld\+json["'][^>]*)>([\s\S]*?)<\/script>/gi, (match, attributes, rawJson) => {
    try {
      const data = JSON.parse(rawJson.trim());
      updateStructuredDates(data, metadata);
      return `<script${attributes}>${JSON.stringify(data)}</script>`;
    } catch (error) {
      throw new Error(`JSON-LD tarihleri güncellenemedi (${pagePath}): ${error.message}`);
    }
  });
}

function upsertMeta(html, selectorPattern, tag) {
  if (selectorPattern.test(html)) return html.replace(selectorPattern, tag);
  return html.replace(/<\/head>/i, `  ${tag}\n</head>`);
}

// A page has one editorial modification date. Parameter checks are separate evidence.
const payroll2026 = new Set(['/', '/senaryolar/', '/temmuz-zam-senaryosu/', '/100000-brut-maas-hesaplama/', '/prim-ikramiye-maas-hesaplama/', '/maas-teklifi-karsilastirma/', '/net-maastan-kidem-tazminati-hesaplama/', '/gunluk-ucret-hesaplama/', '/is-goremezlik-odenegi-hesaplama/', '/vergi-dilimi-hesaplama/', '/isveren-maliyeti-hesaplama/', '/asgari-ucret-hesaplama/', '/asgari-ucret-isveren-maliyeti/', '/emekli-calisan-maas-hesaplama/', '/tazminat-hesaplama/', '/kidem-tazminati-hesaplama/', '/ihbar-tazminati-hesaplama/', '/issizlik-maasi-hesaplama/', '/fazla-mesai-hesaplama/', '/yillik-izin-ucreti-hesaplama/', '/resmi-tatil-mesai-ucreti-hesaplama/', '/hafta-tatili-ucreti-hesaplama/', '/part-time-maas-hesaplama/', '/eksik-gun-maas-hesaplama/', '/sgk-prim-hesaplama/', '/maas-zam-hesaplama/']);
export function dateScope(metadata){
  const path=metadata.path;
  if(path==='/2027-maas-hesaplama/')return {label:parameterStatus2027().full?'2027 mevzuatı':'2027 bordro senaryosu',checkedAt:DATA_2027.checkedAt};
  if(path==='/asgari-ucret-hesaplama/'&&DATA_2027.minimumWage.status!=='pending')return {label:DATA_2027.minimumWage.status==='official'?'2027 asgari ücret':'2027 asgari ücret duyurusu',checkedAt:DATA_2027.minimumWage.lastChecked};
  if(payroll2026.has(path))return {label:'2026 mevzuatı',checkedAt:DATA_2026.checkedAt};
  const historical=path.match(/^\/(202[0-5])-maas-hesaplama\/$/);
  if(historical)return {label:historical[1]+' mevzuatı',checkedAt:metadata.reviewedAt};
  return {label:path==='/veriler/2027/'?'2027 veri kayıtları':path.startsWith('/veriler/2026')?'2026 mevzuatı':'',checkedAt:null};
}
const time=d=>'<time datetime="'+d+'">'+formatSiteDateTr(d)+'</time>';
function applySingleFreshness(html,metadata){
  const scope=dateScope(metadata);
  // Remove legacy editorial date rows, not dates of laws, documents or validity periods.
  html=html
    .replace(/<aside\b[^>]*(?:id="home-freshness"|class="[^"]*\bsite-freshness\b[^"]*")[^>]*>[\s\S]*?<\/aside>/gi,'')
    .replace(/<aside\b[^>]*>\s*(?:<b\b[^>]*>Güncellik:<\/b>\s*)?İlk yayın \d{4}-\d{2}-\d{2} · Son güncelleme \d{4}-\d{2}-\d{2} · Son mevzuat kontrolü[^<]*<\/aside>/gi,'')
    .replace(/<div\b[^>]*>\s*<dt\b[^>]*>\s*(?:İlk yayın|Son güncelleme|Son mevzuat(?: \/ veri)? kontrolü|Kayıtlı içerik \/ veri kontrolü)\s*<\/dt>\s*<dd\b[^>]*>[\s\S]*?<\/dd>\s*<\/div>/gi,'')
    .replace(/<dt\b[^>]*>\s*(?:İlk yayın|Son güncelleme|Son mevzuat(?: \/ veri)? kontrolü)\s*<\/dt>\s*<dd\b[^>]*>[\s\S]*?<\/dd>/gi,'')
    .replace(/<p\b[^>]*>\s*(?:İlk yayın|Son güncelleme|Yayımlandı ve son (?:mevzuat|veri) kontrolü|Son içerik ve mevzuat kontrolü):?[^<]*(?:<time\b[^>]*>[^<]*<\/time>[^<]*)*<\/p>/gi,'')
    .replace(/<div class="estimate-freshness">[\s\S]*?<\/div>/,'')
    .replace(/<div class="estimate-review-line">[\s\S]*?<\/div>/,metadata.path==='/2027-maas-hesaplama/'?'<div class="estimate-review-line">'+(parameterStatus2027().full?'2027 standart bordro parametreleri doğrulandı':parameterStatus2027().partial?'2027 parametreleri kısmen açıklandı':'Resmî 2027 parametreleri bekleniyor')+'</div>':'')
    .replace(/<aside\b[^>]*data-worktime-freshness="v1"[^>]*>[\s\S]*?<\/aside>/gi,'')
    .replace(/<p>Son içerik ve sistem güncellemesi:[^<]*<\/p>/gi,'');
  if(!/<h1\b[^>]*>[\s\S]*?<\/h1>/i.test(html))return html;
  // GEO answer stays directly after H1; insert the meta line immediately before it.
  const line='<p class="page-update-meta" data-page-update="v1">Son güncelleme: '+time(metadata.modifiedAt)+(scope.label?' · '+scope.label:'')+' · <a href="#sayfa-kaynaklari">Kaynaklar</a></p>';
  html=html.replace(/<\/h1>/i,'</h1>'+line);
  const sourceLine=scope.checkedAt?'<p data-parameter-check="v1">Parametreler: '+time(scope.checkedAt)+' itibarıyla geçerli (kayıtlı veri kontrolü).</p>':'';
  if(html.includes('id="sayfa-kaynaklari"')){
    html=html.replace(/(<section\b[^>]*id="sayfa-kaynaklari"[^>]*>[\s\S]*?<\/h2>)/i,'$1'+sourceLine);
  }else{
    const block='<section id="sayfa-kaynaklari" class="page-date-sources"><h2>Kaynaklar</h2>'+sourceLine+'<p><a href="/kaynak-politikasi/">Kaynak politikası</a> · <a href="/veriler/">Veri merkezi</a></p></section>';
    if(/<\/main>/i.test(html))html=html.replace(/<\/main>/i,block+'</main>');
    else html=html.replace(/<\/body>/i,block+'</body>');
  }
  return html.replace(/<\/head>/i,'<style data-page-update-style>.page-update-meta{font-size:13px;line-height:1.5;color:inherit;margin:8px 0 12px}.page-update-meta a{text-decoration:underline;text-underline-offset:2px}.page-date-sources{margin:24px 0}.page-date-sources p{font-size:14px}</style></head>');
}

function applyPageDates(html, metadata, pagePath) {
  let updated = updateJsonLd(html, metadata, pagePath);
  updated = applySingleFreshness(updated, metadata);
  updated = upsertMeta(
    updated,
    /<meta\b[^>]*name=["']last-modified["'][^>]*>/i,
    `<meta name="last-modified" content="${metadata.modifiedAt}">`
  );
  updated = upsertMeta(
    updated,
    /<meta\b[^>]*property=["']article:modified_time["'][^>]*>/i,
    `<meta property="article:modified_time" content="${metadata.modifiedAt}">`
  );

  if (/<html\b[^>]*data-page-modified=/i.test(updated)) {
    updated = updated.replace(/(<html\b[^>]*data-page-modified=["'])[^"']*(["'])/i, `$1${metadata.modifiedAt}$2`);
  } else {
    updated = updated.replace(/<html\b([^>]*)>/i, `<html$1 data-page-modified="${metadata.modifiedAt}">`);
  }

  return updated;
}

export async function applyContentDates(distDir) {
  const files = await walkHtml(distDir);
  const paths = [];

  for (const file of files) {
    const html = await readFile(file, 'utf8');
    const pagePath = pathFromHtml(html, file, distDir);
    const metadata = getPageMetadata(pagePath);
    const updated = applyPageDates(html, metadata, pagePath);
    await writeFile(file, updated);
    paths.push(metadata.path);
  }

  console.log(`merkezi içerik tarihleri uygulandı: ${files.length} HTML`);
  return Object.freeze({ pageCount: files.length, paths: Object.freeze(paths) });
}
