import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { EDITORIAL_AUTHORITY, EDITORIAL_REVIEWER, renderEditorialSignature, renderEditorialReviewer } from '../content/editorial-authority.js';
import { patchMethodLinks } from './apply-auditable-methodology.js';
import { readPublishedPayrollAudit } from '../content/payroll-audit-report.js';
import { htmlFiles, LD, types, isArticle, isPage, pageRoute, isSelfCanonical, HOME_POLICY_LINKS } from './apply-prompt14.js';

export async function auditPrompt14(dist) {
  const audit = readPublishedPayrollAudit();
  const { reviewedRoutes, ...identity } = EDITORIAL_REVIEWER;
  if (reviewedRoutes.length === 0) assert.ok(Object.values(identity).every(v => v === null), 'reviewer identity must remain empty until verified');
  let signed=0, articles=0;
  const verifiedRoutes = new Set();
  const signature = renderEditorialSignature();
  const inspect = (node,route) => {
    if (!node || typeof node !== 'object') return;
    assert.ok(!types(node).includes('Person'), route+': Person schema');
    assert.ok(!Object.hasOwn(node,'reviewedBy'),route+': unverified reviewer');
    if (Object.hasOwn(node,'author') || isArticle(node)) {
      assert.equal(node.author?.['@type'],'Organization',route+': author type');
      assert.equal(node.author?.name,EDITORIAL_AUTHORITY.editorialTeam.name,route+': author name');
      assert.equal(node.author?.url,EDITORIAL_AUTHORITY.editorialTeam.url,route+': author URL');
    }
    if (isArticle(node) || isPage(node)) assert.equal(node.publisher?.['@id'],EDITORIAL_AUTHORITY.site.organizationId,route+': publisher');
    if (isArticle(node)) articles++;
    for (const child of Object.values(node)) inspect(child,route);
  };
  for (const file of await htmlFiles(dist)) {
    const html=await readFile(file,'utf8'),route=pageRoute(dist,file);
    assert.doesNotMatch(html,/uzman\s+onaylı|schema\.org\/Person/i,route+': prohibited editorial claim');
    const expectedReviewer = isSelfCanonical(html,route) ? renderEditorialReviewer(route) : '';
    if (!expectedReviewer) assert.doesNotMatch(html,/Kontrol eden|data-editorial-reviewer=/i,route+': unverified reviewer shown');
    else assert.equal(html.split(expectedReviewer).length-1,1,route+': verified reviewer should occur once');
    for (const [,body] of html.matchAll(LD)) inspect(JSON.parse(body),route);
    for (const tag of html.match(/<meta\b[^>]*\bname=["']author["'][^>]*>/gi)||[]) assert.match(tag,/content="Maaşım.net Editör Ekibi"/,route+': personal author metadata');
    if (!isSelfCanonical(html,route)) continue;
    signed++; verifiedRoutes.add(route);
    assert.equal(html.split(patchMethodLinks(signature,route)).length-1,1,route+': identical signature required exactly once');
    assert.equal((html.match(/class="editorial-byline"/g)||[]).length,1,route+': duplicate/legacy signature');
    const visible = html.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi,'');
    for (const m of visible.matchAll(/<(?:p|div|span)\b[^>]*class=["'][^"']*(?:byline|author-name|reviewer-name)[^"']*["'][^>]*>[\s\S]*?<\/(?:p|div|span)>/gi)) assert.ok(m[0].includes(EDITORIAL_AUTHORITY.editorialTeam.name),route+': non-corporate byline');
  }
  const sitemap=await readFile(join(dist,'sitemap.xml'),'utf8');
  for (const [,url] of sitemap.matchAll(/<loc>(https:\/\/maasim\.net[^<]*)<\/loc>/g)) assert.ok(verifiedRoutes.has(new URL(url).pathname),'unsigned sitemap page: '+url);
  const about=await readFile(join(dist,'hakkimizda','index.html'),'utf8');
  for (const token of ['Maaşım.net Editör Ekibi kimdir','İçerik veya veri düzeltme','5 iş günü içinde inceleriz','Son güncelleme','mailto:iletisim@maasim.net','href="/iletisim/"',audit.passed+'/'+audit.total+' başarılı test','datetime="'+audit.executedAt+'"']) assert.ok(about.includes(token),'about: '+token);
  const home=await readFile(join(dist,'index.html'),'utf8');
  assert.ok(home.match(/<main\b[\s\S]*?<\/main>/i)?.[0].includes(HOME_POLICY_LINKS),'home: corporate links must be in main body');
  assert.ok(signed>50 && articles>0,'insufficient coverage');
  console.log('Prompt 14: '+signed+' signed canonical pages, '+articles+' Article nodes; all HTML checked.');
}
