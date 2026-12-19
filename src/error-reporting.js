import { CloudflareClient, createTransport } from '@sentry/cloudflare';

const files = new Set([
  "annual-leave-calculator.js",
  "annual-leave-engine.js",
  "annual-planning.js",
  "app.js",
  "benefit-engine.js",
  "borrowing-calculator.js",
  "borrowing-engine.js",
  "bridge-engine.js",
  "calculation-link.js",
  "calculator-actions.js",
  "calculator-analytics.js",
  "contact-form.js",
  "daily-wage-calculator.js",
  "daily-wage-engine.js",
  "data-2026.js",
  "data-2027.js",
  "decision-ui.js",
  "emadder-scenario.js",
  "employer-cost-calculator.js",
  "employer-cost-engine.js",
  "estimate-2027.js",
  "fintech-ui.js",
  "guide-filters.js",
  "historical-payroll-calculator.js",
  "historical-payroll-data.js",
  "historical-payroll-engine.js",
  "humanized-ux.js",
  "min-pension-calculator.js",
  "min-pension-engine.js",
  "minimum-wage-calculator.js",
  "minimum-wage-engine.js",
  "mobile-calculator-ux.js",
  "mobile-payroll-view.js",
  "money-input.js",
  "net-salary-severance-calculator.js",
  "net-salary-severance-engine.js",
  "offer-comparison.js",
  "overtime-calculator.js",
  "overtime-engine.js",
  "parameters-2026.js",
  "payroll-change-reasons.js",
  "payroll-engine.js",
  "planning-ui.js",
  "promo-calculator.js",
  "promo-data.js",
  "promo-engine.js",
  "rent-calculator.js",
  "rent-engine.js",
  "result-actions.js",
  "result-breakdown.js",
  "result-feedback.js",
  "result-pdf.js",
  "retired-worker-engine.js",
  "retirement-calculator.js",
  "retirement-engine.js",
  "rw-calculator.js",
  "salary-raise-calculator.js",
  "salary-raise-engine.js",
  "site-shell.js",
  "tax-bracket-calculator.js",
  "tax-bracket-engine.js",
  "tax-chart-tooltips.js",
  "temporary-benefit-calculator.js",
  "temporary-benefit-engine.js",
  "termination-calculators.js",
  "termination-engine.js",
  "unemployment-calculator.js",
  "unemployment-engine.js",
  "web-vitals.js",
  "worktime-calculators.js",
  "worktime-engines.js",
  "zam-2027-calculator.js",
  "zam-2027-engine.js"
]);
const serverCodes = new Set(['ContactStorage','ContactRuntime','AssetRuntime','AssetUnavailable']);
const clientCodes = new Set(['BrowserRuntime','BrowserPromise']);
const empty = status => new Response(null, {status,headers:{'cache-control':'no-store'}});

export function projectReport(input) {
  if (!clientCodes.has(input?.code) || !files.has(input.file)) return;
  const {code,file,line,column} = input;
  if (!Number.isInteger(line) || line < 1 || line > 50000 ||
      !Number.isInteger(column) || column < 1 || column > 10000) return;
  return {code,file,line,column};
}

export async function reportBrowser(request, env, ctx) {
  if (request.method !== 'POST') return empty(405);
  if (request.headers.get('origin') !== new URL(request.url).origin ||
      request.headers.get('content-type') !== 'application/json') return empty(403);
  const size = Number(request.headers.get('content-length'));
  if (!size || size > 256) return empty(413);
  const report = projectReport(await request.json().catch(() => null));
  if (!report) return empty(400);
  scheduleReport(env, ctx, report);
  return empty(204);
}

export function scheduleReport(env, ctx, input) {
  if (!ctx?.waitUntil || !env.SENTRY_ENVIRONMENT) return;
  const data = typeof input === 'string' && serverCodes.has(input) ? {code:input} : projectReport(input);
  if (!data) return;
  ctx.waitUntil(deliver(env,data).catch(() => {}));
}

async function deliver(env, data) {
  const {code,file,line,column} = data;
  const dsn = file ? env.SENTRY_FRONTEND_DSN : env.SENTRY_WORKER_DSN;
  if (!dsn) return;
  if (env.ERROR_LIMIT && !(await env.ERROR_LIMIT.limit({key:code})).success) return;
  const environment = env.SENTRY_ENVIRONMENT === 'production' ? 'production' : 'development';
  const release = /^([a-f0-9]{12}|[a-f0-9]{40})$/.test(env.SENTRY_RELEASE) ? env.SENTRY_RELEASE : 'local';
  const exception = {type:code,value:environment === 'development' ? 'Sentry test error '+code : code};
  if (file) exception.stacktrace = {frames:[{filename:'app:///assets/'+file,lineno:line,colno:column,in_app:true}]};
  // No request object, user, raw error, headers, cookies or SDK-generated context.
  const client = new CloudflareClient({
    dsn,environment,release,integrations:[],stackParser:()=>[],
    sendDefaultPii:false,sendClientReports:false,enableLogs:false,maxBreadcrumbs:0,
    beforeSend: ({event_id,timestamp}) => ({
      event_id,timestamp,environment,release,platform:'javascript',level:'error',
      exception:{values:[exception]},fingerprint:file?[environment,code,file,String(line)]:[environment,code]
    }),
    transport: options => createTransport(options,async ({body}) => {
      const res = await fetch(options.url,{method:'POST',body,redirect:'error',
        headers:{
          'content-type':'application/x-sentry-envelope',
          // Explicitly suppress inherited visitor address headers on external subrequests.
          'cf-connecting-ip':'0.0.0.0','x-real-ip':'0.0.0.0','x-forwarded-for':'0.0.0.0'
        }});
      return {statusCode:res.status};
    })
  });
  client.init();
  client.captureEvent({level:'error',message:code});
  await client.close(4000);
}
