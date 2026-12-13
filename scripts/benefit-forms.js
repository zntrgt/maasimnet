import { months } from '../src/annual-planning.js';
import { PAYROLL_PARAMETERS_2026 as p } from '../src/parameters-2026.js';
const amount=(name,label,value=0,max=100000000,step=0.01,min=0)=>`<label>${label}<input type="number" name="${name}" step="${step}" value="${value}" min="${min}" max="${max}" required></label>`;
const select=(name,label,options)=>`<label>${label}<select name="${name}">${Object.entries(options).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select></label>`;
const form=(kind,content,cta)=>`<form class="plan-tool" data-decision="${kind}"><p>Tutarları TL olarak binlik ayırıcı kullanmadan girin.</p><div class="decision-grid">${content}</div><button type="submit">${cta}</button><output aria-live="polite"></output></form>`;
export const benefitForms={
 'bes-stopaj-hesaplama':form('exitBes',
   amount('years','Tamamlanan hak ediş yılı',6,100,1)+select('reason','Çıkış türü',{leave:'Emeklilikten önce ayrılma',retire:'Emeklilik hakkı teyit edildi (56 yaş ve 10 yıl)',death:'Vefat',disability:'Maluliyet'})+
   amount('paid','Kişisel katkı ana parası',100000)+amount('balance','Kişisel hesap, getiri dahil',130000)+
   amount('statePaid','Devlet katkısı ana parası',20000)+amount('stateBalance','Devlet hesabı, getiri dahil ve hak ediş öncesi',25000),
   'Hak ediş ve net ödemeyi hesapla'),
 'yan-haklar-hesaplama':form('benefits',select('month','2026 ödeme ayı',months)+amount('days','Fiilen çalışılan gün',22,31,1)+
   '<div data-april hidden>'+amount('early','1–16 Nisan arasında çalışılan gün',12,16,1)+'</div>'+
   amount('food','Günlük brüt nakit yemek',350)+amount('travel','Günlük ulaşım tutarı',150)+select('travelMode','Ulaşım biçimi',{cash:'Nakit yol',card:'Yalnız toplu taşıma kartı'})+
   amount('health','İşverenin aylık özel sağlık primi')+amount('employerBes','İşverenin aylık BES ödemesi'),'İstisna ve matrahları ayır'),
 'sgk-tavani-hesaplama':form('ceiling',select('month','2026 prim ayı',months)+amount('gross','Aylık sabit brüt maaş',250000,100000000,0.01,p.minimumGrossKurus/100)+amount('bonus','Tek seferlik brüt prim',100000),'Tavanı ve iki aylık devri göster')
};
export const benefitCopy={
 'bes-stopaj-hesaplama':[
 'BES’ten toplu çıkışta devlet katkısı hak edişini, getiri üzerinden stopajı ve diğer kesintiler öncesi tahmini net ödemeyi hesaplayın.',
 'Vergi hangi tutara uygulanır?', 'Kişisel bakiye ile hak edilen devlet bakiyesinden ilgili ana paralar çıkarılır. Pozitif getiriye erken ayrılmada 10 yıldan önce %15, 10 yıldan itibaren %10, emeklilik, vefat ve maluliyette %5 uygulanır.',
 'Devlet katkısının ne kadarı ödenir?', 'Olağan ayrılışta 3 yıldan önce %0, 3 yılda %15, 6 yılda %35, 10 yılda %60. Emeklilik hakkı kullanıldığında, vefat veya maluliyette %100. Standart gönüllü BES tam çıkışı içindir. Şirketinizin bildirdiği hak ediş süresini kullanın. Kısmi ödeme, geçiş hükümleri, giriş aidatı ve özel kesintiler kapsam dışıdır.'],
 'yan-haklar-hesaplama':[
 '2026 nakit yemek ve ulaşım ödemelerinin gelir vergisi ile SGK istisnalarını, işveren BES ve özel sağlık ödemelerinin ortak prim sınırını hesaplayın.',
 'Nakit ve kart aynı mı?', 'İşyerinde yemek verilmediği ve servis sağlanmadığı varsayılır. Fiilî gün başına nakit yemekte gelir vergisi sınırı 300 TL, SGK sınırı 17 Nisan öncesi 158 TL, sonrasında 300 TL. Nakit yol istisnasızdır. Yalnız ulaşımda kullanılan ayni kart için KDV hariç günlük 158 TL gelir vergisi sınırı ve ayni yardım varsayımı kullanılır.',
 'Özel sağlık ve BES nasıl birleşir?', 'İşverenin ödediği özel sağlık ve BES için ortak aylık SGK istisnası brüt asgari ücretin %30’udur. Bu kalemler için gelir vergisi indirimi hesaplanmaz. Gösterilen matrahlar, çalışan primi indirimi ve aylık SPEK tavanı öncesi ilave tutarlardır.'],
 'sgk-tavani-hesaplama':[
 '2026 brüt maaşınız ve bir defalık priminiz için SGK tavanını aşan tutarı, izleyen iki ayın boşluğunu ve kullanılan prim matrahını hesaplayın.',
 'Tüm ücret fazlası devreder mi?', 'Bu örnekte sadece ücret dışı primin tavanı aşan kısmı izleyen iki ayda boşluk varsa kullanılır. Aylık temel ücretin tavan üstü bölümü devre konu edilmez.',
 'Aralık sonrası nasıl ele alınır?', 'Bordro motoru aralıkta durur. Sonraki yıla ilişkin hesaplanmamış bakiye ayrıca uyarılır. Örnek tam ay, sabit ücret ve tek işveren içindir.']
};
