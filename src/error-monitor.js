// Register only after opt-in. Never copy exception text, payloads or URLs into a report.
(() => {
  const revision = new URL(document.currentScript.src).searchParams.get('rev');
  const allowed = () => window.Cookiebot?.consent?.statistics === true;
  const seen = new Set();
  function report(code, source, line, column) {
    if (!allowed() || seen.size >= 3 || !source) return;
    let url;
    try { url = new URL(source); } catch { return; }
    if (url.origin !== location.origin || !/^\/assets\/[a-z0-9-]+\.js$/.test(url.pathname)) return;
    const file = url.pathname.slice(8);
    if (!Number.isInteger(line) || line < 1 || line > 50000) return;
    const key = file + ':' + line;
    if (seen.has(key)) return;
    seen.add(key);
    const data = {code, file, line, column: Number.isInteger(column) && column > 0 && column <= 10000 ? column : 1};
    import('/vendor/error-client.js?rev=' + encodeURIComponent(revision))
      .then(module => { if (allowed()) return module.capture(data, allowed); })
      .catch(() => {});
  }
  function runtime(e) { report('BrowserRuntime',e.filename,e.lineno,e.colno); }
  function rejection(e) {
    if (!(e.reason instanceof Error)) return;
    const frame = String(e.reason.stack || '').split('\n').slice(1)
      .map(line => line.match(/(https?:\/\/[^\s()]+\/assets\/[a-z0-9-]+\.js(?:\?[^\s()]*)?):(\d+):(\d+)\)?$/))
      .find(Boolean);
    if (frame) report('BrowserPromise',frame[1],Number(frame[2]),Number(frame[3]));
  }
  function sync() {
    const method = allowed() ? 'addEventListener' : 'removeEventListener';
    window[method]('error',runtime);
    window[method]('unhandledrejection',rejection);
  }
  for (const name of ['CookiebotOnConsentReady','CookiebotOnAccept','CookiebotOnDecline']) window.addEventListener(name,sync);
  sync();
})();
