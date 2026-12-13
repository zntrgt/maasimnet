export function attachActions(result, read=()=>result.innerText){
  result.nextElementSibling?.matches('[data-result-actions]') && result.nextElementSibling.remove();
  const bar=document.createElement('div');
  bar.dataset.resultActions='';
  bar.style.cssText='display:flex;flex-wrap:wrap;gap:8px;margin:14px 0;grid-column:1/-1';
  const status=document.createElement('small');
  status.style.cssText='flex-basis:100%;font-size:14px';
  status.setAttribute('role','status');
  status.textContent='Paylaşmadan önce sonuçtaki kişisel bilgileri kontrol edin.';
  for(const [action,label] of Object.entries({pdf:'PDF indir',copy:'Kopyala',share:'Paylaş'})){
    const button=document.createElement('button');
    button.type='button';
    button.textContent=label;
    button.style.cssText='flex:auto;width:auto;min-height:44px;margin:0;border:1px solid #13556a;background:#effafe;color:#113d51;padding:10px;border-radius:10px;font:600 15px system-ui;cursor:pointer';
    button.addEventListener('click',async()=>{
      const title=document.querySelector('h1')?.innerText||'Maaşım.net';
      const text=[title,read(),location.origin+location.pathname,'Tahmini sonuçtur. Resmî belge değildir.'].join('\n\n');
      bar.querySelector('textarea')?.remove();
      button.disabled=true;
      const sharing=action==='share'&&!!navigator.share;
      try{
        if(action==='pdf'){
          status.textContent='PDF hazırlanıyor…';
          const {exportPdf}=await import('./result-pdf.js');
          await exportPdf(text);
          status.textContent='PDF indirmesi başlatıldı.';
        }else if(sharing){
          await navigator.share({title,text});
          status.textContent='Paylaşım menüsü kapandı.';
        }else{
          await navigator.clipboard.writeText(text);
          status.textContent=action==='share'?'Paylaşım menüsü desteklenmiyor. Sonuç kopyalandı.':'Sonuç kopyalandı.';
        }
        document.dispatchEvent(new CustomEvent('maasim-export',{detail:action==='pdf'?'pdf':sharing?'share':'copy'}));
      }catch(e){
        if(e.name==='AbortError'){status.textContent='Paylaşım iptal edildi.';return;}
        status.textContent='İşlem tamamlanamadı. Sonucu aşağıdan kopyalayabilirsiniz.';
        const area=document.createElement('textarea');
        area.setAttribute('aria-label','Kopyalanacak sonuç');
        area.readOnly=true;
        area.style.width='100%';
        area.value=text;
        bar.append(area);
        area.select();
      }finally{button.disabled=false;}
    });
    bar.append(button);
  }
  bar.append(status);
  result.after(bar);
}
