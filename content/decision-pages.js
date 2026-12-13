export const salaries = [75000,125000,150000,200000,250000,300000,350000,400000,500000];
export const salaryPath = n => `${n}-brut-maas-hesaplama`;
export const extraTools = {
  'yan-haklar-hesaplama':'Yan Haklar ve İstisna Hesaplama 2026',
  'bes-stopaj-hesaplama':'BES Stopaj ve Hak Ediş Hesaplama',
  'sgk-tavani-hesaplama':'SGK Tavanı ve Prim Devri Hesaplama 2026'
};
export const tools = {
  'prim-net-hesaplama':'Prim Net Hesaplama 2026',
  'bes-hesaplama':'BES ve OKS Hesaplama 2026',
  'giydirilmis-brut-ucret-hesaplama':'Giydirilmiş Brüt Ücret Hesaplama',
  'emeklilige-kadar-param-yeter-mi':'Emekliliğe Kadar Param Yeter mi?',
  'emekli-olmak-mi-calismak-mi':'Emekli Olmak mı, Çalışmaya Devam Etmek mi?',
  'kademeli-emeklilik-maliyeti':'Kademeli Emeklilik Senaryosunun Bütçeye Etkisi',
  ...extraTools
};
export const guides = {
  '1999-sonrasi-emeklilik-sartlari':'1999 Sonrası Emeklilik Şartları ve EYT Sınırı',
  '2000-2008-emeklilik-tablosu':'2000–2008 Girişliler İçin 4/A Emeklilik Tablosu',
  'primim-doldu-yasimi-bekliyorum':'Primim Doldu, Yaşımı Bekliyorum',
  'emadder-ve-tbmm-teklifleri':'EMADDER Tablosu ile TBMM Teklifleri Arasındaki Fark',
  'emeklilige-bes-yil-kala':'Emekliliğe Beş Yıl Kala Bütçe Planı'
};
export const decisionPaths = [...salaries.map(salaryPath),...Object.keys(tools),...Object.keys(guides)].map(key=>'/'+key+'/');
