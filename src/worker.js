import { consolidatedRedirectFor } from './consolidated-redirects.js';

import { reportBrowser, scheduleReport } from './error-reporting.js';
import { needsTcf, withoutTcf, isHtmlResponse } from './consent-region.js';

const RATE_WINDOW_MS = 10 * 60 * 1000;
const RATE_LIMIT = 5;
const rateBuckets = new Map();

const SECURITY_HEADERS = Object.freeze({
  'strict-transport-security': 'max-age=2592000; includeSubDomains',
  'x-frame-options': 'DENY',
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'strict-origin-when-cross-origin',
  'permissions-policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
  'cross-origin-opener-policy': 'same-origin'
});

const CACHE_POLICIES = Object.freeze({
  html: {
    browser: 'public, max-age=0, must-revalidate',
    edge: 'public, s-maxage=300, stale-while-revalidate=86400'
  },
  code: {
    browser: 'public, max-age=86400, stale-while-revalidate=604800',
    edge: 'public, s-maxage=604800, stale-while-revalidate=2592000'
  },
  image: {
    browser: 'public, max-age=2592000, stale-while-revalidate=604800',
    edge: 'public, s-maxage=2592000, stale-while-revalidate=2592000'
  },
  document: {
    browser: 'public, max-age=3600, stale-while-revalidate=86400',
    edge: 'public, s-maxage=86400, stale-while-revalidate=604800'
  }
});

function withSecurityHeaders(response) {
  const headers = new Headers(response.headers);
  for (const [name, value] of Object.entries(SECURITY_HEADERS)) headers.set(name, value);
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers
  });
}

function cachePolicyFor(pathname, contentType = '') {
  const lowerPath = pathname.toLowerCase();
  const lowerType = contentType.toLowerCase();

  if (
    lowerType.includes('text/html') ||
    lowerPath === '/' ||
    lowerPath.endsWith('/') ||
    lowerPath.endsWith('.html')
  ) return CACHE_POLICIES.html;

  if (/\.(?:css|js|mjs|json)$/.test(lowerPath)) return CACHE_POLICIES.code;
  if (/\.(?:svg|png|jpe?g|webp|avif|gif|ico)$/.test(lowerPath)) return CACHE_POLICIES.image;
  if (/\.(?:xml|txt)$/.test(lowerPath)) return CACHE_POLICIES.document;

  return CACHE_POLICIES.html;
}

function withStaticCacheHeaders(response, pathname) {
  if (!response.ok) return response;

  const headers = new Headers(response.headers);
  const policy = cachePolicyFor(pathname, headers.get('content-type') || '');
  headers.set('cache-control', policy.browser);
  headers.set('cdn-cache-control', policy.edge);

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers
  });
}

const json = (body, status = 200) => withSecurityHeaders(new Response(JSON.stringify(body), {
  status,
  headers: {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store'
  }
}));

function clean(value, max) {
  return String(value || '').trim().replace(/\r/g, '').slice(0, max);
}

function validEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) && !/[\r\n]/.test(value);
}

function recentSubmissions(ip) {
  const now = Date.now();
  const bucket = (rateBuckets.get(ip) || []).filter((stamp) => now - stamp < RATE_WINDOW_MS);
  if (bucket.length) rateBuckets.set(ip, bucket);
  else rateBuckets.delete(ip);
  return bucket;
}

function rateAllowed(ip) {
  return recentSubmissions(ip).length < RATE_LIMIT;
}

function recordSuccessfulSubmission(ip) {
  const bucket = recentSubmissions(ip);
  bucket.push(Date.now());
  rateBuckets.set(ip, bucket);
}

async function saveToGoogleSheets(env, payload, request) {
  if (!env.GOOGLE_SHEETS_WEBHOOK_URL || !env.FORM_WEBHOOK_SECRET) {
    throw new Error('GOOGLE_SHEETS_CONFIG_MISSING');
  }

  const response = await fetch(env.GOOGLE_SHEETS_WEBHOOK_URL, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      secret: env.FORM_WEBHOOK_SECRET,
      name: payload.name,
      email: payload.email,
      subject: payload.subject,
      message: payload.message,
      source: '/iletisim/',
      country: request.cf?.country || ''
    }),
    redirect: 'follow'
  });

  if (!response.ok) throw new Error(`GOOGLE_SHEETS_HTTP_${response.status}`);

  const result = await response.json().catch(() => null);
  if (!result?.ok) throw new Error(`GOOGLE_SHEETS_REJECTED_${result?.error || 'unknown'}`);
}

async function handleContact(request, env) {
  if (request.method !== 'POST') return json({ message: 'Yalnızca POST desteklenir.' }, 405);

  const contentLength = Number(request.headers.get('content-length') || 0);
  if (contentLength > 20_000) return json({ message: 'İstek çok büyük.' }, 413);

  const origin = request.headers.get('origin');
  if (origin) {
    try {
      if (new URL(origin).origin !== new URL(request.url).origin) {
        return json({ message: 'Geçersiz kaynak.' }, 403);
      }
    } catch {
      return json({ message: 'Geçersiz kaynak.' }, 403);
    }
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ message: 'Geçersiz form verisi.' }, 400);
  }

  const payload = {
    name: clean(body.name, 100),
    email: clean(body.email, 160),
    subject: clean(body.subject, 120),
    message: clean(body.message, 5000),
    company: clean(body.company, 120),
    privacyConsent: clean(body.privacyConsent, 20),
    startedAt: Number(body.startedAt || 0)
  };

  if (payload.company) return json({ ok: true });

  const elapsed = Date.now() - payload.startedAt;
  if (!payload.startedAt || elapsed < 3000 || elapsed > 2 * 60 * 60 * 1000) {
    return json({ message: 'Form süresi doğrulanamadı. Sayfayı yenileyip tekrar deneyin.' }, 400);
  }

  if (
    payload.name.length < 2 ||
    !validEmail(payload.email) ||
    payload.subject.length < 2 ||
    payload.message.length < 20 ||
    payload.privacyConsent !== 'accepted'
  ) {
    return json({ message: 'Lütfen zorunlu alanları geçerli biçimde doldurun.' }, 400);
  }

  const ip = request.headers.get('cf-connecting-ip') || 'unknown';
  if (!rateAllowed(ip)) {
    return json({ message: 'Çok fazla başarılı gönderim yapıldı. Birkaç dakika sonra tekrar deneyin.' }, 429);
  }

  try {
    await saveToGoogleSheets(env, payload, request);
    recordSuccessfulSubmission(ip);
    return json({ ok: true });
  } catch {
    return json({ message: 'Mesaj şu anda kaydedilemedi. Lütfen daha sonra tekrar deneyin.' }, 502);
  }
}

export function permanentRedirectFor(pathname) {
  const match = pathname.match(/^\/brutten-nete-(202[0-5])\/?$/);
  if (match) return `/${match[1]}-maas-hesaplama/`;
  return consolidatedRedirectFor(pathname);
}

export function canonicalRedirectFor(requestUrl) {
  const url = new URL(requestUrl);
  if (url.pathname === '/api/contact' || url.pathname === '/api/runtime-error') return null;

  const redirectPath = permanentRedirectFor(url.pathname);
  const needsCanonicalHost = url.hostname === 'www.maasim.net' || url.protocol !== 'https:';
  const needsTrailingSlash = url.pathname !== '/' && !url.pathname.endsWith('/') && !url.pathname.split('/').at(-1).includes('.');
  if (!redirectPath && !needsCanonicalHost && !needsTrailingSlash) return null;

  const target = new URL(url.href);
  target.protocol = 'https:';
  target.hostname = 'maasim.net';
  if (redirectPath) {
    const destination = new URL(redirectPath, target.origin);
    target.pathname = destination.pathname;
    target.hash = destination.hash;
    target.search = '';
  } else if (needsTrailingSlash) {
    target.pathname = `${url.pathname}/`;
  }
  return target.href;
}

function isPageRequest(request, url) {
  if (request.method !== 'GET' && request.method !== 'HEAD') return false;
  if (url.hostname !== 'maasim.net' || url.protocol !== 'https:') return false;
  return url.pathname === '/' || url.pathname.endsWith('/') || url.pathname.endsWith('.html');
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname === '/api/runtime-error') return reportBrowser(request,env,ctx);
    if (url.pathname === '/api/contact') {
      try {
        const response = await handleContact(request,env);
        if (response.status === 502) scheduleReport(env,ctx,'ContactStorage');
        return response;
      } catch {
        scheduleReport(env,ctx,'ContactRuntime');
        return json({message:'İletişim hizmeti şu anda kullanılamıyor.'},500);
      }
    }

    // HTML pages run through the Worker first (run_worker_first) so the consent
    // framework can follow the visitor's country. Existing pages keep their
    // asset-first behaviour; anything else falls through to the original flow.
    if (isPageRequest(request, url)) {
      try {
        const page = await env.ASSETS.fetch(request);
        if (isHtmlResponse(page)) {
          const regional = needsTcf(request.cf?.country) ? page : withoutTcf(page);
          return withSecurityHeaders(withStaticCacheHeaders(regional, url.pathname));
        }
      } catch {
        // fall through to the original flow
      }
    }

    const redirectUrl = canonicalRedirectFor(url.href);
    if (redirectUrl) return Response.redirect(redirectUrl, 301);

    try {
      const assetResponse = await env.ASSETS.fetch(request);
      if (assetResponse.status >= 500) scheduleReport(env,ctx,'AssetUnavailable');
      return withSecurityHeaders(withStaticCacheHeaders(assetResponse, url.pathname));
    } catch {
      scheduleReport(env,ctx,'AssetRuntime');
      return withSecurityHeaders(new Response('Sayfa şu anda yüklenemiyor.',{status:503}));
    }
  }
};
