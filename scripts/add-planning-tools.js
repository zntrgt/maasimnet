import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { months } from '../src/annual-planning.js';
import { PAYROLL_PARAMETERS_2026 as params } from '../src/parameters-2026.js';
import { calculatePayrollYear, summarizePayroll } from '../src/payroll-engine.js';

const field = (name, label, value, min = 0) => `<label>${label}<input type="number" name="${name}" min="${min}" max="100000000" step="0.01" required inputmode="decimal" value="${value}"></label>`;
export const style = `<style>
.plan-tool{border:1px solid #809796;border-radius:18px;padding:clamp(14px,3vw,28px);margin:24px auto;min-width:0}
.plan-tool label,.plan-tool output{display:block;margin:14px 0;line-height:1.6;font-weight:600}
.plan-tool input,.plan-tool select,.plan-tool button{display:block;border:1px solid #71908c;border-radius:10px;padding:10px 12px;width:100%;min-width:0;box-sizing:border-box;font-size:16px;background:#fff;color:#14332f}
.plan-tool button{background:#086557;color:white;cursor:pointer;font-weight:700}
.plan-tool output{white-space:pre-line;overflow-wrap:anywhere;border-left:4px solid #109881;padding-left:12px;font-variant-numeric:tabular-nums}
.plan-tool output:empty{display:none}.plan-tool a{text-decoration:underline}
</style>`;
const bonus = `<section class="plan-tool" id="prim-net"><h2>Tek seferlik primin neti ne kadar?</h2>
<p>2026’da aynı işverende 12 tam ay, standart 4/a, sabit brüt, sıfır başlangıç matrahı ve tek prim varsayılır. Primli bordrodan primsiz bordroyu çıkarırız. Tutarları TL olarak girin.</p>
<form data-planning="bonus">
${field('base','Aylık brüt maaş','100000',params.minimumGrossKurus / 100)}
${field('bonus','Bir defalık brüt prim','50000')}
<label>Ödeme ayı<select name="month">${months.map((m,i)=>`<option value="${i}">${m}</option>`).join('')}</select></label>
<button type="submit">Primli ve primsiz neti karşılaştır</button><output aria-live="polite"></output></form>
<p>Tavanı aşan prim için izleyen iki ayın boşluğu dikkate alınır. Hesap aralıkta biter.</p>
<a href="/maas-teklifi-karsilastirma/">İki maaş teklifini karşılaştır</a> · <a href="/blog/yan-haklar-ve-vergi/#bes-oks">BES ve OKS katkısını hesapla</a></section>`;
export const pension = `<section class="plan-tool" id="bes-oks"><h2>BES ve OKS devlet katkısı hesaplama 2026</h2>
<p>TL cinsinden uygun kişisel ödemelerin %20’si üzerinden her sistem için ayrı hesaplanır. Yıllık 396.360 TL ödeme ile 79.272 TL sınıra ulaşılır. İşveren katkısını eklemeyin.</p>
<form data-planning="pension">
<label>2026 içinde henüz ödeme yapılmamış kalan ay sayısı<input name="count" type="number" min="0" max="12" step="1" required value="1"></label>
${['BES','OKS'].map(key => field(key+'Paid',key+' · Bu yıl limite sayılan toplam ödeme (TL)',0)+field(key+'Monthly',key+' · Kalan her ay için ödeme (TL)',0)).join('')}
<button type="submit">Katkı ve kalan limiti hesapla</button><output aria-live="polite"></output></form>
<p>Varsa önceki yıldan bu yılın limitine sayılan tutarı ilk alana dahil edin. Sonuç hak edilmiş nakit tutarını göstermez. OKS başlangıç katkısı, ek teşvikler ve fon getirileri kapsam dışıdır.</p>
<p>Kaynaklar · <a href="https://www.egm.org.tr/bireysel-emeklilik/devlet-katkisi/">EGM BES</a> · <a href="https://egm.org.tr/otomatik-katilim/devlet-katkisi/">EGM OKS</a> · <a href="/maas-teklifi-karsilastirma/">Ücret paketlerini karşılaştır</a></p></section>`;

function salaryTable() {
  const fmt = n => (n/100).toLocaleString('tr-TR',{minimumFractionDigits:2, maximumFractionDigits:2});
  const rows = [75000,100000,125000,150000,200000,250000,300000,350000].map(base => {
    const year = calculatePayrollYear({baseGrossKurusByMonth:Array(12).fill(base*100)});
    const lowest = year.reduce((min, r) => r.netKurus < min.netKurus ? r : min);
    const steps = year.filter((r,i) => i && r.incomeTaxRatesPpm.at(-1) > year[i-1].incomeTaxRatesPpm.at(-1));
    return `<tr><th scope="row">${fmt(base*100)}</th><td>${months[lowest.month]} · ${fmt(lowest.netKurus)}</td><td>${fmt(summarizePayroll(year).annualNetKurus)}</td><td>${steps.map(r=>months[r.month]+' %'+r.incomeTaxRatesPpm.at(-1)/10000).join(', ')||'—'}</td></tr>`;
  });
  return `<section class="plan-tool" id="yuksek-brut"><h2>Yüksek brüt maaşlarda vergi dilimi takvimi</h2><p>2026, 12 tam ay, tek işveren, sabit brüt ve standart çalışan. Ek ödeme ve başlangıç matrahı yok. Eşit en düşük netlerde ilk ay gösterilir. Oranlar yalnız ilgili dilime giren kısma uygulanır.</p>
  <div style="overflow-x:auto" tabindex="0" role="region" aria-label="Yüksek maaş tablosu"><table><caption>2026 ücret karşılaştırması (TL)</caption><thead><tr><th>Aylık brüt</th><th>En düşük net</th><th>Yıllık net</th><th>Dilim geçişleri</th></tr></thead><tbody>${rows.join('')}</tbody></table></div>
  <a href="/prim-ikramiye-maas-hesaplama/#prim-net">Prim eklenirse ne değişir?</a></section>`;
}

export async function addPlanningTools(dist) {
  const home = join(dist,'index.html');
  const start = '<section class="calculator-layout';
  const html = await readFile(home,'utf8');
  if (!html.includes(start)) throw new Error('Missing salary form');
  const end = html.indexOf('<!-- Quick Nav -->');
  if (end < 0) throw new Error('Missing payroll table');
  const links = `<p class="p-4"><a href="/prim-ikramiye-maas-hesaplama/#prim-net">Tek seferlik primin netini hesapla</a> · <a href="/100000-brut-maas-hesaplama/#yuksek-brut">Yüksek maaşlarda vergi dilimi takvimi</a> · <a href="/blog/yan-haklar-ve-vergi/#bes-oks">BES ve OKS katkısı</a></p>`;
  await writeFile(home,html.slice(0,end)+links+html.slice(end));
  for (const [path, marker, content] of [
    ['prim-ikramiye-maas-hesaplama','<section aria-labelledby="bonus-answer">',bonus],
    ['blog/yan-haklar-ve-vergi','<section class="answer">',pension],
    ['100000-brut-maas-hesaplama','</article>',salaryTable()]
  ]) {
    const file = join(dist,path,'index.html');
    let html = await readFile(file,'utf8');
    if (!html.includes(marker)) throw new Error('Missing planning anchor '+path);
    const script = content.includes('data-planning') ? '<script type="module" src="/assets/planning-ui.js"></script>' : '';
    html = html.replace('</head>',style+script+'</head>');
    if (marker === '</article>') html = html.replace(marker,content+marker);
    else {
      const pos = html.indexOf('</section>',html.indexOf(marker)) + 10;
      html = html.slice(0,pos)+content+html.slice(pos);
    }
    await writeFile(file,html);
  }
}
