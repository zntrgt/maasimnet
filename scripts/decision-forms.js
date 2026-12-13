import { months } from '../src/annual-planning.js';
import { PAYROLL_PARAMETERS_2026 as pay } from '../src/parameters-2026.js';
import { pension } from './add-planning-tools.js';
const field=(key,label,value=0,min=0,max=100000000,step=0.01)=>`<label>${label}<input name="${key}" type="number" inputmode="decimal" min="${min}" max="${max}" step="${step}" required value="${value}"></label>`;
const date=(key,label,min='1900-01-01',max='2100-12-31')=>`<label>${label}<input name="${key}" required type="date" min="${min}" max="${max}"></label>`;
const month=(key,label,index)=>`<label>${label}<select name="${key}">${months.map((m,i)=>`<option value="${i}" ${i===index?'selected':''}>${m}</option>`).join('')}</select></label>`;
const amounts=field('gross','Son aylık brüt ücret',0,0.01)+field('meal','Aylık düzenli yemek')+field('road','Aylık düzenli yol')+field('annual','Son 12 ayda toplam düzenli prim')+field('other','Diğer aylık düzenli menfaatler');
const budget=field('savings','Kullanılabilir net birikim')+field('expense','Aylık gider')+field('income','Aylık sabit net gelir')+field('inflation','Yıllık gider artışı (%)',0,0,100)+field('yieldRate','Yıllık net birikim getirisi (%)',0,0,100);
const form=(mode,fields,cta)=>`<form class="plan-tool" data-decision="${mode}"><p>Tutarları TL olarak, binlik ayırıcı kullanmadan girin. Hesap bu cihazda yapılır.</p><div class="decision-grid">${fields}</div><button type="submit">${cta}</button><output aria-live="polite"></output><noscript>Hesap için JavaScript’i etkinleştirin.</noscript></form>`;
import { benefitForms } from './benefit-forms.js';
export const forms = {
  ...benefitForms,
  'prim-net-hesaplama':form('bonus',field('gross','Aylık brüt maaş',100000,pay.minimumGrossKurus/100)+field('extra','Tek seferlik brüt prim',50000)+month('monthA','İlk ödeme seçeneği',0)+month('monthB','İkinci ödeme seçeneği',5),'İki ödeme ayını karşılaştır'),
  'bes-hesaplama':pension,
  'giydirilmis-brut-ucret-hesaplama':form('dressed',amounts,'Giydirilmiş brütü hesapla'),
  'emeklilige-kadar-param-yeter-mi':form('runway',date('from','Bütçe başlangıcı')+date('target','İlk aylığa kadar hedef tarih')+budget+`<label class="wide"><input name="include" type="checkbox"> 2026 çıkışı için net kıdemi hesapla ve ekle</label><fieldset class="wide" hidden disabled><legend>Kıdeme hak kazanıldığı varsayılır</legend><p>Aynı ödemeyi birikime ayrıca eklemeyin. Kullanılmamış damga istisnası sıfır kabul edilir.</p>${date('entry','İşe giriş')}${date('leave','İşten ayrılış','2026-01-01','2026-12-31')}${amounts}</fieldset>`,'Finansman açığını hesapla'),
  'emekli-olmak-mi-calismak-mi':form('exit',field('period','Karşılaştırma süresi (ay)',12,1,720,1)+field('delay','Emekliliği erteleme (ay)',6,0,720,1)+field('net','Mevcut aylık net ücret')+field('pension','Beklenen emekli aylığı')+field('after','Emeklilikle birlikte alınabilen aylık net ücret')+field('now','Bugün alınabilecek net kıdem')+field('later','Erteleme sonundaki net kıdem'),'Nakit toplamlarını karşılaştır'),
  'kademeli-emeklilik-maliyeti':form('scenario',`<label>Cinsiyet<select name="gender" required><option value="">Seçin</option><option value="K">Kadın</option><option value="E">Erkek</option></select></label>`+date('birth','Doğum tarihi')+date('start','İlk 4/a girişi','1999-09-09','2008-04-30')+field('days','Toplam prim günü',0,0,20000,1)+field('rate','Bundan sonra yılda ödenecek gün',0,0,360,1)+budget,'Mevcut kuralları ve varsayımı karşılaştır')
};
