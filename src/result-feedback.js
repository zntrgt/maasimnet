import { attachActions } from './result-actions.js';
// The message is inside the form, near the invalid control even when it is off screen.
function reveal(node,position){
  const motion=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  node.style.scrollMarginTop='96px';
  node.focus({preventScroll:true});
  requestAnimationFrame(()=>{
    if(node.isConnected && node.getClientRects().length)
      node.scrollIntoView({behavior:motion?'instant':'smooth',block:position});
  });
}

export function formFeedback(form,result){
  const error=document.createElement('div');
  error.hidden=true;
  error.id='feedback-'+(form.id||form.dataset.decision||form.dataset.planning||'calculator');
  error.setAttribute('role','alert');
  error.tabIndex=-1;
  error.style.cssText='margin:8px 0 14px;padding:12px 14px;border:2px solid #ae3626;border-radius:12px;background:#fff4ed;color:#802215;font-size:16px;line-height:1.5;font-weight:650';
  let invalid, previous;
  function reset(){
    error.hidden=true;
    if(invalid){
      invalid.removeAttribute('aria-invalid');
      if(previous) invalid.setAttribute('aria-describedby',previous);
      else invalid.removeAttribute('aria-describedby');
      invalid=null;
    }
    result.hidden=true;
    if(result.tagName==='OUTPUT')result.textContent='';
    result.nextElementSibling?.matches('[data-result-actions]') && result.nextElementSibling.remove();
  }
  function fail(message,field){
    reset();
    const anchor=field || form.querySelector('button[type=submit]');
    if(field){
      invalid=field;
      previous=field.getAttribute('aria-describedby');
      field.closest('details')?.setAttribute('open','');
      field.setAttribute('aria-invalid','true');
      field.setAttribute('aria-describedby',[previous,error.id].filter(Boolean).join(' '));
    }
    error.textContent=message;
    if(field) (field.closest('label')||field).after(error);
    else if(anchor) anchor.before(error);
    else form.append(error);
    error.hidden=false;
    reveal(field||error,'center');
    document.dispatchEvent(new Event('maasim-validation'));
  }
  form.noValidate=true;
  form.addEventListener('input',reset);
  form.addEventListener('submit',event=>{
    reset();
    const field=Array.from(form.elements).find(f=>f.willValidate&&!f.validity.valid);
    if(!field)return;
    event.preventDefault();
    event.stopImmediatePropagation();
    const label=field.labels?.[0]?.firstChild?.textContent?.trim() || field.getAttribute('aria-label') || 'Bu alan';
    const v=field.validity;
    const message=v.valueMissing?'Bu bilgiyi doldurun.':v.badInput?'Geçerli bir değer girin.':
      v.rangeUnderflow||v.rangeOverflow ? (field.min==='1999-09-09'?'9 Eylül 1999 ile 30 Nisan 2008 arasında bir tarih seçin.':
      `${field.min?'En az '+field.min+'. ':''}${field.max?'En fazla '+field.max+'.':''}`):
      v.stepMismatch?(field.step==='1'?'Tam sayı girin.':'En fazla iki ondalık basamak girin.'):'Girilen değeri kontrol edin.';
    fail(label+' — '+message,field);
  },true);
  return {
    fail,
    show(){
      result.hidden=false;
      result.tabIndex=-1;
      attachActions(result);
      reveal(result,'start');
      document.dispatchEvent(new CustomEvent('maasim-result',{detail:result}));
    }
  };
}

// Older calculators render synchronously into a dedicated result and error pair.
export function bindCalculator(form,result,error){
  if(!form||!result||!error)return;
  const feedback=formFeedback(form,result);
  form.addEventListener('input',()=>{error.hidden=true;});
  form.addEventListener('submit',()=>{
    error.hidden=true;
    setTimeout(()=>{
      if(!error.hidden){
        const message=error.textContent;
        error.hidden=true;
        feedback.fail(message);
      }else if(!result.hidden)feedback.show();
      else feedback.fail('Sonuç oluşturulamadı. Girdiğiniz bilgileri kontrol edip tekrar deneyin.');
    },0);
  },true);
}
