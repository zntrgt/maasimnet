// Dört hesaplayıcı sayfasına (SGK tavanı, prim neti, giydirilmiş brüt, BES stopaj) ayrı yazılmış açıklama bölümleri.
// Tüm tutarlar build sırasında sitenin kendi motorlarından hesaplanır; metinde elle yazılmış sonuç yoktur.
import { DATA_2026 as D } from '../src/data-2026.js';
import { calculatePayrollYear } from '../src/payroll-engine.js';
import { besExit } from '../src/benefit-engine.js';
import { calculateSeverance, calculateNotice } from '../src/termination-engine.js';

const tl = (k) => (k / 100).toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const pct = (ppm) => '%' + (ppm / 10000).toLocaleString('tr-TR');
const a = (url, text) => `<a href="${url.replaceAll('&', '&amp;')}">${text}</a>`;
const MONTHS = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
const LAW_5510 = 'https://www.mevzuat.gov.tr/mevzuatmetin/1.5.5510.pdf';
const LAW_1475 = 'https://www.mevzuat.gov.tr/mevzuatmetin/1.5.1475.pdf';
const LAW_4857 = 'https://www.mevzuat.gov.tr/mevzuatmetin/1.5.4857.pdf';

const table = (caption, cols, rows) => `<div class="decision-scroll" role="region" aria-label="${caption}" tabindex="0"><table><caption>${caption}</caption><thead><tr>${cols.map((c) => `<th scope="col">${c}</th>`).join('')}</tr></thead><tbody>${rows.map(([k, ...v]) => `<tr><th scope="row">${k}</th>${v.map((x) => `<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;

const year = (baseKurus, month = null, extraKurus = 0) => {
  const extra = Array(12).fill(0);
  if (month != null) extra[month] = extraKurus;
  return calculatePayrollYear({ baseGrossKurusByMonth: Array(12).fill(baseKurus), extraGrossKurusByMonth: extra });
};
const total = (rows, key = 'netKurus') => rows.reduce((t, r) => t + r[key], 0);

function sgkCeiling() {
  const ceiling = D.payroll.sgkCeilingKurus;
  const min = D.payroll.minimumGrossKurus;
  const bonus = 10000000, june = 5;
  const fit = year(25000000, june, bonus);
  const lost = year(28000000, june, bonus);
  const usedFit = fit[june + 1].sgkBaseKurus - 25000000 + fit[june + 2].sgkBaseKurus - 25000000;
  const usedLost = lost[june + 1].sgkBaseKurus - 28000000 + lost[june + 2].sgkBaseKurus - 28000000;
  const overFit = 25000000 + bonus - ceiling, overLost = 28000000 + bonus - ceiling;
  const burned = overLost - usedLost;
  const share = D.payroll.employeeRatesPpm.sgk + D.payroll.employeeRatesPpm.unemployment;
  const rows = (r, base) => [june, june + 1, june + 2].map((i) => [MONTHS[i], tl(base + (i === june ? bonus : 0)), tl(r[i].sgkBaseKurus)]);
  return `<h2>Tavanı aşan prim nereye gider?</h2>
<p>2026'da SGK'ya prim ödenen aylık kazancın üst sınırı ${tl(ceiling)} TL. Bu tutar brüt asgari ücretin (${tl(min)} TL) ${Math.round(ceiling / min)} katı. Sınır ${a(LAW_5510, '5510 sayılı Kanun')}'un 82. maddesinden, yılın tutarı ise ${a(D.sources.sgk.url, 'SGK prime esas kazanç tablosundan')} gelir. Aylık ücretin tavanı geçen kısmı o ay primsiz kalır ve bir yere taşınmaz.</p>
<p>Prim ve ikramiye gibi ücret dışı ödemelerde durum farklı. Tavanı aşan kısım, izleyen iki ayda tavana kadar boşluk varsa o aylara eklenir. Boşluk yetmezse kalan kısma hiç prim ödenmez. Aşağıdaki iki örnekte aynı 100.000 TL brüt prim haziranda ödeniyor. Tek fark aylık ücret.</p>
${table('250.000 TL ücret ve haziranda 100.000 TL prim', ['Ay', 'Brüt ödeme', 'SGK matrahı'], rows(fit, 25000000))}
<p>250 bin TL ücrette haziranda tavanı aşan ${tl(overFit)} TL'nin tamamı temmuz ve ağustosa sığıyor. Temmuzda yeni bir ödeme olmadan matrah tavana çıkıyor, ağustosta kalan ${tl(fit[june + 2].sgkBaseKurus - 25000000)} TL ekleniyor. Bu kişi o iki ay normalden daha az net alır, çünkü primin SGK kesintisi sonraki bordrolara yayılır.</p>
${table('280.000 TL ücret ve haziranda 100.000 TL prim', ['Ay', 'Brüt ödeme', 'SGK matrahı'], rows(lost, 28000000))}
<p>280 bin TL ücrette tavanı aşan tutar ${tl(overLost)} TL, ama sonraki iki ayın boşluğu toplam ${tl(usedLost)} TL. Geriye kalan ${tl(burned)} TL'ye prim kesilmez. Çalışan bu kısımda %${(share / 10000).toLocaleString('tr-TR')} SGK ve işsizlik payından kurtulur. Karşılığında bu tutar emekli aylığının hesabına giren kazançlara da girmez. Yüksek ücrette primin "neti" daha yüksek çıkar, ama aynı primin sigorta karşılığı daha düşüktür.</p>
<p>Bordronuzda temmuz veya ağustos SGK matrahı aylık brütünüzden yüksekse sebebi büyük ihtimalle bu devirdir. Ölçmek için yukarıdaki araca prim ayını ve tutarını girin. Model aralıkta durur, ertesi yıla devreden kısmı ayrıca uyarır.</p>`;
}

function bonusNet() {
  const base = 10000000, bonus = 5000000;
  const ref = year(base);
  const cases = [1, 5, 10].map((m) => {
    const r = year(base, m, bonus);
    return [MONTHS[m], tl(r[m].netKurus - ref[m].netKurus), tl(total(r) - total(ref)), r[m].incomeTaxRatesPpm.map(pct).join(' + ')];
  });
  const levels = [5000000, 10000000, 20000000].map((b) => {
    const r0 = year(b), r = year(b, 5, bonus);
    const add = r[5].netKurus - r0[5].netKurus;
    return [tl(b) + ' TL', tl(add), '%' + Math.round(add * 100 / bonus)];
  });
  return `<h2>Aynı prim farklı ayda neden farklı net görünür?</h2>
<p>Bordroda gelir vergisi yılbaşından itibaren biriken matraha göre kesilir. Şubatta ödenen prim, matrah henüz alt dilimdeyken gelir. Kasımda ödenen prim ise yılın kalanında zaten üst dilime girmiş bir matrahın üstüne eklenir. Bu yüzden prim ayının bordrosuna yansıyan net değişir. Yıl toplamı ise ücret SGK tavanının altındaysa hemen hemen aynı kalır.</p>
${table('100.000 TL brüt ücret ve 50.000 TL brüt prim', ['Prim ayı', 'O ayın netine eklenen', 'Yıllık nete eklenen', 'Prime uygulanan dilim'], cases)}
<p>Şubattaki ${cases[0][1]} TL ile kasımdaki ${cases[2][1]} TL arasındaki fark kaybolmaz, sonraki aylara kayar. Şubatta prim alan biri yılın ilerleyen aylarında üst dilime daha erken girer ve maaş bordrosu daha erken düşer. İkisinin de yıllık neti ${cases[0][2]} TL artar. Bütçe yaparken prim ayının netine değil, yıllık farka bakmak daha doğru.</p>
<p>Maaş seviyesi değiştikçe aynı primin net oranı da değişir. Haziranda ödenen 50.000 TL brüt prim için:</p>
${table('Haziranda 50.000 TL brüt primin ay neti', ['Aylık brüt ücret', 'Prim ayına eklenen net', 'Brüt primin net oranı'], levels)}
<p>Bir teklif veya prim bildirimi "net" diye verilmişse hangi ayın bordrosuna göre hesaplandığını sorun. Ücretiniz SGK tavanına yakınsa primin bir kısmı sonraki aylara devreder. Bu durumda ayrıntı için ${a('/sgk-tavani-hesaplama/', 'SGK tavanı hesabına')} bakın.</p>`;
}

function dressedGross() {
  const inp = { startIso: '2020-03-01', endIso: '2026-09-30', baseGrossKurus: 8000000, mealKurus: 400000, transportKurus: 250000, annualRegularBenefitsKurus: 12000000 };
  const s = calculateSeverance(inp), n = calculateNotice(inp);
  const uncapped = Math.round(s.dressedGrossKurus * s.serviceFactor);
  const sc = D.publishedData.severanceCeiling;
  return `<h2>Giydirilmiş brüte ne girer, ne girmez?</h2>
<p>Kıdem tazminatında yalnız çıplak brüt ücret kullanılmaz. ${a(LAW_1475, '1475 sayılı Kanun')}'un hâlâ yürürlükte olan 14. maddesi, ücrete ek olarak işçiye sağlanan ve para ile ölçülebilen sözleşmeden veya kanundan doğan menfaatlerin de hesaba katılmasını ister. Uygulamada buna giydirilmiş brüt ücret denir.</p>
${table('Hesaba katılan ve katılmayan ödemeler', ['Ödeme', 'Genel uygulama'], [
    ['Düzenli yemek ve yol ödemesi', 'Eklenir'],
    ['Her yıl tekrarlanan ikramiye ve primler', 'Son 12 aydaki toplamın aylık payı eklenir'],
    ['Kira, yakacak, giyim gibi süreklilik gösteren yardımlar', 'Eklenir'],
    ['Fazla çalışma, hafta tatili ve genel tatil ücreti', 'Süreklilik göstermediği için genelde eklenmez'],
    ['Tek seferlik ödemeler ve masraf karşılıkları', 'Eklenmez']
  ])}
<p>Bu tablo yerleşik uygulamayı özetler. Bir ödemenin süreklilik taşıyıp taşımadığı uyuşmazlıkta bordrolar ve iş sözleşmesine göre değerlendirilir.</p>
<p>Örnek: 80.000 TL brüt, aylık 4.000 TL yemek, 2.500 TL yol ve yıllık 120.000 TL düzenli prim. Giydirilmiş brüt ${tl(s.dressedGrossKurus)} TL eder. ${inp.startIso.slice(0, 4)} Mart'ta başlayıp 30 Eylül 2026'da biten bir iş ilişkisinde kıdem için ${s.serviceFactor.toLocaleString('tr-TR', { maximumFractionDigits: 2 })} yıl hesaplanır.</p>
${table('Aynı giydirilmiş brütün iki tazminattaki etkisi', ['Kalem', 'Esas alınan tutar', 'Brüt sonuç'], [
    ['Kıdem tazminatı', tl(s.basisKurus) + ' TL (tavan)', tl(s.grossKurus) + ' TL'],
    ['Tavan olmasaydı kıdem', tl(s.dressedGrossKurus) + ' TL', tl(uncapped) + ' TL'],
    ['İhbar tazminatı (' + n.noticePeriod.weeks + ' hafta)', tl(n.dressedGrossKurus) + ' TL', tl(n.grossKurus) + ' TL']
  ])}
<p>Giydirilmiş brüt ${tl(sc.secondHalfKurus)} TL'lik kıdem tavanını geçtiği anda ek menfaatler kıdemi artırmaz. Bu örnekte tavan nedeniyle ${tl(uncapped - s.grossKurus)} TL brüt fark oluşur. 1 Ocak–30 Haziran 2026 arası fesihlerde tavan ${tl(sc.firstHalfKurus)} TL'dir. İhbar tazminatında ise kıdem tavanı yoktur. ${a(LAW_4857, '4857 sayılı İş Kanunu')}'nun 17. maddesindeki bildirim süresi giydirilmiş ücretle çarpılır. Bu yüzden yemek, yol ve prim kalemlerini doğru girmek, maaşı tavanın üstünde olanlar için de ihbar tarafında para eder.</p>`;
}

function besStop() {
  const b = { paid: 30000000, balance: 42000000, statePaid: 6000000, stateBalance: 7800000 };
  const cases = [[2, 'leave', '2 yıl, erken ayrılma'], [5, 'leave', '5 yıl, erken ayrılma'], [8, 'leave', '8 yıl, erken ayrılma'], [11, 'leave', '11 yıl, erken ayrılma'], [11, 'retire', '11 yıl, emeklilik']];
  const out = cases.map(([y, r, label]) => { const o = besExit({ years: y, reason: r, ...b }); return { label, o }; });
  const at8 = out[2].o, at11 = out[3].o, ret = out[4].o;
  return `<h2>Sözleşmeyi ne zaman bozarsanız ne kadar kesinti olur?</h2>
<p>BES'ten çıkışta süreye bağlı iki kalem birlikte değişir. Biri devlet katkısının size ödenen payı, diğeri getiriden kesilen stopaj oranı. Aşağıdaki örnekte katılımcı toplam 300.000 TL ödemiş, kişisel birikimi 420.000 TL'ye çıkmış. Devlet katkısı olarak yatırılan 60.000 TL'nin değeri 78.000 TL. Tek değişen sözleşmede geçen süre ve çıkış nedeni.</p>
${table('Aynı birikimde süreye göre çıkış', ['Durum', 'Devlet katkısı hak edişi', 'Stopaj oranı', 'Stopaj', 'Tahmini net ödeme'], out.map(({ label, o }) => [label, '%' + o.vested + ' (' + tl(o.state) + ' TL)', '%' + o.rate, tl(o.tax) + ' TL', tl(o.net) + ' TL']))}
<p>Erken ayrılmada en büyük sıçrama 10. yılda. 8. yılda çıkan katılımcı ${tl(at8.net)} TL alırken 11. yılda çıkan ${tl(at11.net)} TL alıyor. Farkın bir kısmı hak edişin %${at8.vested}'ten %${at11.vested}'a çıkmasından, bir kısmı da stopajın %${at8.rate}'ten %${at11.rate}'a düşmesinden geliyor. Emeklilik hakkıyla çıkışta devlet katkısının tamamı ödenir ve stopaj %${ret.rate}'e iner. Bu örnekte net ödeme ${tl(ret.net)} TL olur.</p>
<p>Stopaj tüm bakiyeye değil, yalnız getiriye uygulanır. Getiri, kişisel bakiye ile hak edilen devlet katkısı değerinden ilgili ana paraların çıkarılmasıyla bulunur. Oranlar ${a(D.sources.besIncomeTax.url, 'GİB düzenlemesine')}, hak ediş kademeleri ${a(D.sources.besStateContribution.url, 'EGM devlet katkısı sayfasına')} dayanır. 3 yılı doldurmadan çıkan kişi devlet katkısından hiçbir şey alamaz, ama getirisi yine stopaja girer.</p>
<p>Çıkmayı düşünüyorsanız şirketinizin dökümünde sözleşme başlangıç tarihine bakın. Önceki bir sözleşmeden aktarım yaptıysanız süre genelde eski sözleşmenin tarihinden sayılır. Eşiğe birkaç ay kaldıysa beklemek, hak ediş kademesi değiştiği için doğrudan para eder.</p>`;
}

export const TOOL_EDITORIAL = Object.freeze({
  'sgk-tavani-hesaplama': sgkCeiling,
  'prim-net-hesaplama': bonusNet,
  'giydirilmis-brut-ucret-hesaplama': dressedGross,
  'bes-stopaj-hesaplama': besStop
});
