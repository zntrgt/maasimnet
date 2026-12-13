// Explicit actions only. Wait for the result layout and for mobile keyboard dismissal.
let stopReveal = () => {};
export function reveal(node, position='start') {
  if (!node) return;
  stopReveal();
  const viewport = window.visualViewport;
  const controller = new AbortController();
  const {signal} = controller;
  let pending = 0;
  const align = () => {
    pending = 0;
    if (signal.aborted || !node.isConnected || !node.getClientRects().length) return;
    const rect = node.getBoundingClientRect();
    const height = viewport?.height || innerHeight;
    const target = position === 'center' ? Math.max(80, (height - rect.height) / 2 - 28) : 96;
    const delta = rect.top - (viewport?.offsetTop || 0) - target;
    if (Math.abs(delta)>1) window.scrollBy({top:delta,behavior:'instant'});
  };
  const schedule = () => { if (!pending) pending = requestAnimationFrame(align); };
  const timer = setTimeout(()=>controller.abort(),900);
  stopReveal = () => { clearTimeout(timer); controller.abort(); };
  for (const type of ['pointerdown','touchstart','wheel','keydown','input'])
    window.addEventListener(type,stopReveal,{signal,passive:true,once:true});
  viewport?.addEventListener('resize',schedule,{signal});
  if (!node.matches('input,select,textarea,button,a[href]')) node.tabIndex=-1;
  node.focus({preventScroll:true});
  schedule();
  // Recheck after a deferred result card update or a keyboard animation.
  for (const ms of [120,400]) setTimeout(()=>{if(!signal.aborted)schedule();},ms);
}

export function runCalculationAndFocusPayroll({
  calculate,
  summaryElement,
  payrollElement,
  viewportWidth,
  mobileBreakpoint = 768
}) {
  if (typeof calculate !== 'function') {
    throw new TypeError('calculate bir fonksiyon olmalıdır.');
  }

  if (calculate() === false) return false;
  if (summaryElement) {
    reveal(summaryElement);
    return true;
  }

  if (
    viewportWidth < mobileBreakpoint &&
    payrollElement &&
    typeof payrollElement.scrollIntoView === 'function'
  ) {
    payrollElement.scrollIntoView({
      behavior: 'smooth',
      block: 'start'
    });
    return true;
  }

  return false;
}
