(() => {
  try {
    window.localStorage.removeItem('maasim_consent_v1');
    document.cookie = 'maasim_consent=; Max-Age=0; Path=/; SameSite=Lax; Secure';
  } catch (_) {}

  const hasStatisticsConsent = () => window.Cookiebot?.consent?.statistics === true;
  const sendEvent = (name, params = {}) => {
    if (!hasStatisticsConsent() || typeof window.gtag !== 'function') return false;
    window.gtag('event', name, params);
    return true;
  };

  const measure = (event,params={})=>sendEvent(event,{...params,page_location:location.origin+location.pathname});
  document.addEventListener('maasim-result',()=>measure('result_shown'));
  document.addEventListener('maasim-validation',()=>measure('validation_error'));
  document.addEventListener('maasim-export',event=>{
    if(['pdf','copy','share'].includes(event.detail))measure('result_export',{method:event.detail});
  });
  let measuring=false;
  async function observeVitals(){
    if(measuring||!hasStatisticsConsent())return;
    measuring=true;
    try{
      const {onLCP,onINP,onCLS}=await import('./web-vitals.js');
      if(!hasStatisticsConsent()){measuring=false;return;}
      const report=({name,rating,value})=>measure('web_vital',{
        metric_name:name,metric_rating:rating,value:Math.round(value*(name==='CLS'?1000:1))
      });
      onLCP(report);
      onINP(report);
      onCLS(report);
      const host=document.referrer?new URL(document.referrer).hostname:'';
      if(['chatgpt.com','www.perplexity.ai','perplexity.ai','gemini.google.com','claude.ai'].includes(host))
        measure('ai_referral',{source_host:host});
    }catch{measuring=false;}
  }
  window.addEventListener('CookiebotOnAccept',observeVitals);
  window.addEventListener('CookiebotOnConsentReady',observeVitals);
  observeVitals();

  const hadStatisticsConsentAtLoad = hasStatisticsConsent();
  window.addEventListener('CookiebotOnAccept', () => {
    if (hadStatisticsConsentAtLoad || !hasStatisticsConsent()) return;
    if (document.getElementById('input-salary')) {
      sendEvent('calculator_view', {
        calculation_direction: document.getElementById('btn-mode-net')?.getAttribute('aria-pressed') === 'true' ? 'net' : 'gross',
        calculation_year: 2026,
        scenario_type: 'standard',
        consent_granted_after_load: true
      });
    }
  }, { once: true });

  let stopWaitingForConsentDialog = () => {};

  function openCookiePreferences(renewTrigger) {
    const status = document.getElementById('cookie-preferences-status');
    const unavailable = 'Çerez tercih penceresi şu anda yüklenemedi. Sayfayı yenileyip tekrar deneyin; gerekirse çerez engelleyicinizi kontrol edin. İzinleriniz değiştirilmedi.';
    const cmp = window.Cookiebot;
    stopWaitingForConsentDialog();
    if (typeof cmp?.renew !== 'function' && typeof cmp?.show !== 'function') {
      if (status) status.textContent = unavailable;
      return false;
    }

    let timer;
    let shown = false;
    const cleanup = () => {
      window.clearTimeout(timer);
      window.removeEventListener('CookiebotOnDialogDisplay', onDisplay);
      stopWaitingForConsentDialog = () => {};
    };
    const onDisplay = () => {
      shown = true;
      cleanup();
      if (status) status.textContent = '';
    };
    const isVisible = () => Boolean(document.getElementById('CybotCookiebotDialog')?.getClientRects().length);
    const fallback = () => {
      cleanup();
      if (isVisible()) return;
      if (status) status.textContent = unavailable;
      else if (renewTrigger.href) window.location.assign(renewTrigger.href);
    };

    // The previous consent dialog can still be fading out after a decision.
    // Do not let its pending close hide a newly requested dialog.
    if(cmp.hasResponse && isVisible()){
      const deadline=Date.now()+1200;
      const afterClose=()=>{
        if(!isVisible()){
          cleanup();
          if(!openCookiePreferences(renewTrigger))fallback();
        }else if(Date.now()<deadline)timer=window.setTimeout(afterClose,40);
        else cleanup();
      };
      stopWaitingForConsentDialog=cleanup;
      timer=window.setTimeout(afterClose,40);
      return true;
    }
    try {
      if (status) status.textContent = '';
      stopWaitingForConsentDialog = cleanup;
      window.addEventListener('CookiebotOnDialogDisplay', onDisplay, { once: true });
      const renew = typeof cmp.renew === 'function';
      if (renew) cmp.renew();
      else cmp.show();
      if (!shown && !isVisible()) {
        timer = window.setTimeout(() => {
          if (isVisible()) return cleanup();
          if (!renew || typeof cmp.show !== 'function') return fallback();
          try {
            cmp.show();
          } catch (_) {
            return fallback();
          }
          if (!shown && !isVisible()) timer = window.setTimeout(fallback, 600);
        }, 1800);
      } else {
        cleanup();
      }
      return true;
    } catch (_) {
      cleanup();
      if (status) status.textContent = unavailable;
      // CMP unavailable: keep the real link usable, including its fragment.
      return false;
    }
  }

  document.addEventListener('click', event => {
    const renewTrigger = event.target?.closest?.('[data-cookiebot-renew]');
    if (renewTrigger) {
      if (openCookiePreferences(renewTrigger)) event.preventDefault();
      return;
    }

    const blogCta = event.target.closest('.content-cta a[href], .context-links a[href]');
    if (blogCta) {
      sendEvent('blog_cta_clicked', {
        link_url: blogCta.href,
        link_text: (blogCta.textContent || '').trim().slice(0, 100),
        page_path: window.location.pathname
      });
    }
  });

  const button = document.querySelector('.site-menu-button');
  const menu = document.getElementById('site-mobile-menu');
  if (!button || !menu) return;

  const closeMenu = () => {
    button.setAttribute('aria-expanded', 'false');
    button.setAttribute('aria-label', 'Menüyü aç');
    menu.hidden = true;
  };

  button.addEventListener('click', () => {
    const open = button.getAttribute('aria-expanded') === 'true';
    button.setAttribute('aria-expanded', String(!open));
    button.setAttribute('aria-label', open ? 'Menüyü aç' : 'Menüyü kapat');
    menu.hidden = open;
  });
  menu.addEventListener('click', event => { if (event.target.closest('a')) closeMenu(); });
  document.addEventListener('keydown', event => { if (event.key === 'Escape') closeMenu(); });
  window.addEventListener('resize', () => { if (window.innerWidth > 1050) closeMenu(); });
})();
