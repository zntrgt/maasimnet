import { BrowserClient } from '@sentry/browser';

// No global integrations or external browser transport. Send only the minimal
// projection to our own origin, with neither cookies nor the page referrer.
export async function capture(data, allowed) {
  if (!allowed()) return;
  const client = new BrowserClient({
    dsn: PUBLIC_BROWSER_DSN,
    integrations: [], defaultIntegrations: false, stackParser: () => [],
    sendDefaultPii: false, sendClientReports: false, enableLogs: false,
    maxBreadcrumbs: 0, autoSessionTracking: false,
    transport: () => ({
      async send() {
        if (!allowed()) return {};
        const response = await fetch('/api/runtime-error', {
          method:'POST', mode:'same-origin', credentials:'omit', referrerPolicy:'no-referrer',
          redirect:'error', headers:{'content-type':'application/json'},
          body:JSON.stringify(data)
        });
        return {statusCode: response.status};
      },
      async flush() { return true; }
    })
  });
  client.init();
  client.captureEvent({message:data.code,level:'error'});
  await client.close(2000);
}
