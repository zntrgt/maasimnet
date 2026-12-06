import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { EDITORIAL_AUTHORITY, editorialTeamSchema, renderEditorialSignature, renderEditorialReviewer } from '../content/editorial-authority.js';
import { canonicalOf } from '../content/html-attrs.js';

export async function htmlFiles(dir) {
  const files = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) files.push(...await htmlFiles(path));
    else if (entry.name.endsWith('.html')) files.push(path);
  }
  return files;
}
export function mustReplace(html, marker, replacement, label) {
  if (!html.includes(marker)) throw new Error(label + ': required replacement marker missing: ' + marker);
  return html.replace(marker, () => replacement);
}
export const LD = /<script\b[^>]*\btype=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
export const types = node => (Array.isArray(node?.['@type']) ? node['@type'] : [node?.['@type']]).map(t => String(t).replace(/^https?:\/\/schema\.org\//,''));
export const isArticle = n => types(n).some(t => ['Article','BlogPosting','NewsArticle','TechArticle','Report','ScholarlyArticle'].includes(t));
export const isPage = n => types(n).some(t => t.endsWith('Page'));
const publisher = () => ({ '@id': EDITORIAL_AUTHORITY.site.organizationId });
const personIds = (value, ids = new Set()) => {
  if (value && typeof value === 'object') {
    if (types(value).includes('Person') && value['@id']) ids.add(value['@id']);
    for (const child of Object.values(value)) personIds(child, ids);
  }
  return ids;
};
function normalize(value, ids) {
  if (Array.isArray(value)) return value.map(v => normalize(v, ids)).filter(v => v !== undefined);
  if (!value || typeof value !== 'object') return value;
  if (types(value).includes('Person') || ids.has(value['@id'])) return undefined;
  const out = { ...value };
  if (isArticle(out)) out.author = editorialTeamSchema();
  if (isArticle(out) || isPage(out)) out.publisher = publisher();
  if (Object.hasOwn(out, 'author')) out.author = editorialTeamSchema();
  delete out.reviewedBy;
  for (const key of Object.keys(out)) {
    const child = normalize(out[key], ids);
    if (child === undefined) delete out[key];
    else out[key] = child;
  }
  return out;
}
export function normalizeEditorialSchema(html) {
  const ids = new Set();
  for (const [, body] of html.matchAll(LD)) personIds(JSON.parse(body), ids);
  return html.replace(LD, (full, body) => {
    const normalized = normalize(JSON.parse(body), ids);
    return normalized === undefined ? '' : full.replace(body, () => JSON.stringify(normalized).replace(/</g, '\\u003c'));
  }).replace(/<meta\b[^>]*\bname=["'](?:author|reviewer)["'][^>]*>/gi, tag => /name=["']author["']/i.test(tag) ? '<meta name="author" content="Maaşım.net Editör Ekibi">' : '');
}
export const HOME_POLICY_LINKS = '<p data-editorial-home-links="v1"><a href="/hakkimizda/">Hakkımızda</a> · <a href="/editoryal-politika/">Editoryal politika</a></p>';
const css = '<style data-editorial-signature-style="v1">[data-editorial-signature]{font-size:14px;line-height:1.65;margin:16px 0;overflow-wrap:anywhere}[data-editorial-signature] a,[data-editorial-home-links] a{text-decoration:underline;text-underline-offset:2px}</style>';
export function patchEditorialHtml(html, path, selfCanonical) {
  let next = normalizeEditorialSchema(html);
  if (!selfCanonical) return next;
  if (!next.includes('data-editorial-signature="v1"')) {
    const closing = next.includes('</main>') ? '</main>' : next.includes('</article>') ? '</article>' : '</body>';
    // Legacy bylines use the same class. Replace, rather than adding a second signature.
    const old = next.match(/<p\b[^>]*class=["']editorial-byline["'][^>]*>[\s\S]*?<\/p>/i)?.[0];
    next = old ? mustReplace(next, old, renderEditorialSignature(), path) : mustReplace(next, closing, renderEditorialSignature()+closing, path);
  }
  const reviewer = renderEditorialReviewer(path);
  if (reviewer && !next.includes('data-editorial-reviewer="v1"')) {
    const signature = renderEditorialSignature();
    next = mustReplace(next, signature, signature + reviewer, path);
  }
  if (path === '/' && !next.includes('data-editorial-home-links="v1"')) {
    next = mustReplace(next, '</main>', HOME_POLICY_LINKS+'</main>', path);
  }
  if (!next.includes('data-editorial-signature-style="v1"')) next = mustReplace(next, '</head>', css+'</head>', path);
  return next;
}
export function pageRoute(dist, file) {
  return '/' + file.slice(dist.length).replace(/^[/\\]+/,'').replaceAll('\\','/').replace(/index\.html$/,'');
}
export function isSelfCanonical(html, route) {
  return canonicalOf(html) === EDITORIAL_AUTHORITY.site.origin + route && !/<meta\b[^>]*http-equiv=["']refresh["']/i.test(html);
}
export async function applyPrompt14(dist) {
  for (const file of await htmlFiles(dist)) {
    const html = await readFile(file,'utf8');
    const route = pageRoute(dist,file);
    const updated = patchEditorialHtml(html,route,isSelfCanonical(html,route));
    if (updated !== html) await writeFile(file,updated,'utf8');
  }
}
