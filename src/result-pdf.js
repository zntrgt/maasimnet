// Load local dependencies on explicit request only.
function library(file,key){
  if(window[key])return window[key];
  return new Promise((resolve,reject)=>{
    const script=document.createElement('script');
    script.dataset.cookieconsent='ignore';
    script.src='/vendor/'+file;
    script.onload=()=>resolve(window[key]);
    script.onerror=reject;
    document.head.append(script);
  });
}
export async function exportPdf(text){
  const [{PDFDocument,rgb},kit,bytes]=await Promise.all([
    library('pdf-lib-1.17.1.js','PDFLib'),
    library('fontkit-1.1.1.js','fontkit'),
    fetch('/vendor/DejaVuSans.ttf').then(res=>res.arrayBuffer())
  ]);
  const doc=await PDFDocument.create();
  doc.registerFontkit(kit);
  const font=await doc.embedFont(bytes,{subset:true});
  const ink=rgb(.05,.18,.26),accent=rgb(.02,.39,.42);
  let page,y;
  const draw=(line,size)=>{
    if(!page||y<60){
      page=doc.addPage([595,842]);
      page.drawText('Maaşım.net     /     '+new Date().toLocaleDateString('tr-TR'),{font,x:42,y:790,size:14,color:accent});
      page.drawText('Bilgilendirme amaçlıdır.     •     '+doc.getPageCount(),{font,x:42,y:30,size:9,color:accent});
      y=750;
    }
    page.drawText(line,{font,x:42,y,size,color:ink});
    y-=size+6;
  };
  for(const [i,row] of text.split(/\r?\n/).entries()){
    if(!row.trim()){y-=7;continue;}
    const size=i===0?16:11;
    let line='';
    for(const word of row.trim().replaceAll('\t','  |  ').split(/ +/)){
      if(line && font.widthOfTextAtSize(line+' '+word,size)>510){draw(line,size);line='';}
      if(line)line+=' ';
      for(const ch of word){
        if(font.widthOfTextAtSize(line+ch,size)>510){draw(line,size);line='';}
        line+=ch;
      }
    }
    draw(line,size);
  }
  const link=document.createElement('a');
  link.href=URL.createObjectURL(new Blob([await doc.save()],{type:'application/pdf'}));
  link.download='maasim-sonuc.pdf';
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(()=>URL.revokeObjectURL(link.href),60000);
}
