import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { KADEMELI_EMEKLILIK as DATA } from '../content/kademeli-emeklilik.js';

const SITE = 'https://maasim.net';
const PATH = DATA.path;
const URL = `${SITE}${PATH}`;
const TITLE = 'Kademeli Emeklilik 2026: Son Durum, Tablo ve Hesaplama';
const DESCRIPTION = 'Kademeli emeklilik çıktı mı? 1999-2008 girişliler için TBMM teklifleri, EMADDER yaş ve prim tablosu, SGK şartları ve senaryo hesaplama.';
import { editorialTeamSchema } from '../content/editorial-authority.js';

const esc = (value = '') => String(value)
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;');

const fmt = (iso) => new Intl.DateTimeFormat('tr-TR', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC'
}).format(new Date(`${iso}T00:00:00Z`));

const S = DATA.sources;
const formatDays = (days) => new Intl.NumberFormat('tr-TR').format(days);

const faqs = [
  {
    q: 'Kademeli emeklilik çıktı mı?',
    a: `Hayır. ${fmt(DATA.reviewedAt)} itibarıyla 9 Eylül 1999 sonrası sigortalıların emeklilik yaş ve prim şartlarını yeniden kademelendiren yeni bir kanun yürürlüğe girmiş değil.`
  },
  {
    q: '2026’da kademeli emeklilik çıkacak mı?',
    a: 'Buna ilişkin kesinleşmiş resmî bir tarih veya takvim bulunmuyor. TBMM’de teklifler ve soru önergeleri var; ancak bunlar yürürlükte bir kanun anlamına gelmiyor.'
  },
  {
    q: '2000 ile 2008 arası kademeli emeklilik olacak mı?',
    a: 'Kesinleşmiş değil. Bu dönemi kapsayan kanun teklifleri TBMM’ye sunuldu ve bazıları komisyonda; kapsam ve şartlar ancak kabul edilen nihai kanun metniyle kesinleşebilir.'
  },
  {
    q: '99 sonrası kademeli emeklilik tablosu belli mi?',
    a: 'Yürürlükte resmî bir 2026 kademeli emeklilik tablosu yok. EMADDER’ın sunumunda 1999-2008 yılları için yaş ve prim günü önerisi bulunuyor; bu derneğin modelidir, uygulanacak kanun değildir.'
  },
  {
    q: 'EMADDER’ın önerdiği kademeli emeklilik tablosunda hangi şartlar var?',
    a: 'Derneğin sunumundaki 1999-2000 satırı kadınlar için 43, erkekler için 45 yaş ve 6.400 prim günü; 2008 satırı kadınlar için 51, erkekler için 53 yaş ve 7.000 prim günü öneriyor. Ara yıllar ve PDF kaynağı sayfadaki tabloda yer alıyor. Bu şartlar yasalaşmadı.'
  },
  {
    q: 'Kademeli emeklilik çıkarsa kimleri kapsar?',
    a: 'Henüz kesin kapsam yok. Mevcut bazı teklifler 8 Eylül 1999 ile 30 Nisan 2008 arasındaki sigorta başlangıçlarına odaklanıyor; nihai kapsam ancak yasalaşan metinle belirlenebilir.'
  },
  {
    q: 'Kademeli emeklilikte 25 yıl şartı var mı?',
    a: 'Mevcut 4/A mevzuatında 8 Eylül 1999-30 Nisan 2008 dönemi için 58/60 yaşla 7.000 gün seçeneğinin yanında 25 yıl sigortalılık ve en az 4.500 gün seçeneği de bulunur. Bu, henüz çıkmamış kademeli emeklilik düzenlemesi değildir.'
  },
  {
    q: 'Kademeli emeklilikte 2008 hangi ay esas alınıyor?',
    a: '4/A açısından SGK’nın resmî açıklamasında kritik tarih 30 Nisan 2008’dir. 30 Nisan 2008 sonrasında ilk kez sigortalı olanlar için 5510 sayılı Kanunla belirlenen şartlar uygulanır.'
  },
  {
    q: '13. Yargı Paketi’nde kademeli emeklilik var mı?',
    a: `${fmt(DATA.reviewedAt)} itibarıyla bilinmiyor; resmî bir bilgi yok. Saadet Partisi Genel Başkanı Mahmut Arıkan kademeli emekliliğin pakete eklenmesini istedi, ancak 13. Yargı Paketi TBMM’ye sunulmadığı için metni ve içeriği henüz belli değil.`
  },
  {
    q: 'Kademeli emeklilik için ortak kanun teklifi verildi mi?',
    a: `${fmt(DATA.reviewedAt)} kontrolünde hayır. BBP Genel Başkanı Mustafa Destici, Meclis açıldıktan sonra partilerle ortak bir teklif için girişimde bulunacaklarını söyledi; bu ortak teklifin TBMM’ye sunulduğuna dair kayıt bulunamadı. TBMM’de 2/2755 ve 2/2959 sayılı teklifler bekliyor; DEM Parti 26 Ekim 2026’da, haberlere göre YENİ Parti Burdur Milletvekili İzzet Akbulut da 16 Kasım 2026’da ayrı birer teklif sundu.`
  },
  {
    q: 'DEM Parti’nin kademeli emeklilik teklifi ne öngörüyor?',
    a: '26 Ekim 2026’da TBMM Başkanlığına sunulan teklif, 5510 sayılı Kanun’a Geçici Madde 113 eklenmesini öneriyor. Metne göre 8 Eylül 1999 sonrası sigortalı olup sigortalılık süresi ve prim günü şartını sağlayan ancak yaş şartına takılanlar yazılı başvuruyla yaşlılık aylığı alabilecek. Bu bir tekliftir; komisyon ve Genel Kurul’dan geçip yayımlanmadıkça yürürlüğe girmez.'
  },
  {
    q: 'YENİ Parti’nin kademeli emeklilik teklifi geri çekildi mi?',
    a: 'Evet. Haberlere göre YENİ Parti Burdur Milletvekili İzzet Akbulut’un 16 Kasım 2026’da sunduğu ve TBMM’de 2/4068 esas numarasıyla 18 Kasım’da Plan ve Bütçe Komisyonuna havale edilen teklif, TBMM komisyon listesinde “Geri Alındı – Geri Alındığı İçin İade” durumunda görünüyor; haberler geri alma tarihini 24 Kasım 2026 olarak veriyor. Teklif, 9 Eylül 1999-30 Nisan 2008 arasında ilk kez sigortalı olanlar için giriş yılına göre yıllık yaş kademeleri öneriyordu. Geri alınan teklif görüşülmez; 2/3988 sayılı DEM Parti teklifi ve daha önceki 2/2755 ile 2/2959 sayılı teklifler komisyondadır.'
  },
  {
    q: 'Kademeli emeklilik dosyası Erdoğan’ın önünde mi?',
    a: 'Bu iddianın dayanağı, EMADDER Başkanı Mihriban Uğurlu’nun Cumhurbaşkanı’nın talepten haberdar olduğunu söylemesidir. Cumhurbaşkanlığı veya Bakanlık tarafından açıklanmış resmî bir çalışma ya da karar yok.'
  },
  {
    q: 'EMADDER’ın önerisi yasalaştı mı?',
    a: 'Hayır. EMADDER bir sivil toplum kuruluşudur. Derneğin Bakanlıkla görüşmesi ve model sunması, önerinin Bakanlık tarafından kabul edildiği veya kanunlaştığı anlamına gelmez.'
  }
];

const timelineHtml = DATA.timeline.map((item) => `
  <li class="ke-timeline__item">
    <time datetime="${esc(item.date)}">${esc(fmt(item.date))}</time>
    <div><strong>${esc(item.label)}</strong><p>${esc(item.text)}</p>${item.sourceUrl ? `<p class="ke-timeline__sources"><a href="${esc(item.sourceUrl)}" target="_blank" rel="noopener noreferrer">${esc(item.sourceLabel)}</a>${item.reportUrl ? ` · <a href="${esc(item.reportUrl)}" target="_blank" rel="noopener noreferrer">${esc(item.reportLabel || '22 Eylül tarihli haber')}</a>` : ''}</p>` : ''}</div>
  </li>`).join('');

const emadderRowsHtml = DATA.emadderProposal.map((row) => `
  <tr><th scope="row">${esc(row.start)}</th><td>${esc(row.women)} yaş</td><td>${esc(row.men)} yaş</td><td>${esc(formatDays(row.days))} gün</td></tr>`).join('');

const faqHtml = faqs.map((item) => `
  <details class="ke-faq">
    <summary>${esc(item.q)}</summary>
    <p>${esc(item.a)}</p>
  </details>`).join('');

const schema = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'WebApplication', '@id': `${URL}#app`, url: `${URL}#emadder-hesaplama`,
      name: '4/A emeklilik ve EMADDER senaryo karşılaştırması',
      applicationCategory: 'FinanceApplication', operatingSystem: 'Web', inLanguage: 'tr-TR',
      publisher: { '@id': `${SITE}/#organization` }, isPartOf: { '@id': `${URL}#page` },
      description: 'Yürürlükteki şartlar ile EMADDER önerisini karşılaştırır. Öneri varsayımsaldır, hak doğurmaz.'
    },
    {
      '@type': 'Organization',
      '@id': `${SITE}/#organization`,
      name: 'Maaşım.net',
      url: `${SITE}/`
    },
    {
      '@type': 'WebSite',
      '@id': `${SITE}/#website`,
      url: `${SITE}/`,
      name: 'Maaşım.net',
      publisher: { '@id': `${SITE}/#organization` },
      inLanguage: 'tr-TR'
    },
    {
      '@type': 'Article',
      '@id': `${URL}#article`,
      headline: TITLE,
      description: DESCRIPTION,
      url: URL,
      mainEntityOfPage: { '@id': `${URL}#page` },
      author: editorialTeamSchema(),
      publisher: { '@id': `${SITE}/#organization` },
      datePublished: DATA.publishedAt,
      dateModified: DATA.modifiedAt,
      inLanguage: 'tr-TR',
      about: [
        'Kademeli emeklilik',
        'Türkiye emeklilik sistemi',
        'SGK',
        '1999-2008 sigorta başlangıcı'
      ],
      citation: [
        S.sgk4a,
        S.officialGazetteEyt,
        S.proposal3988,
        S.proposal4068Withdrawn,
        S.proposal2755,
        S.proposal2959,
        S.question37366,
        S.question48458,
        S.emadderPresentation,
        S.desticiInterview,
        S.desticiReport,
        S.emadderMinistry
      ]
    },
    {
      '@type': 'WebPage',
      '@id': `${URL}#page`,
      url: URL,
      name: TITLE,
      description: DESCRIPTION,
      isPartOf: { '@id': `${SITE}/#website` },
      datePublished: DATA.publishedAt,
      dateModified: DATA.modifiedAt,
      inLanguage: 'tr-TR'
    },
    {
      '@type': 'FAQPage',
      '@id': `${URL}#faq`,
      mainEntity: faqs.map((item) => ({
        '@type': 'Question',
        name: item.q,
        acceptedAnswer: { '@type': 'Answer', text: item.a }
      }))
    },
    {
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Ana Sayfa', item: `${SITE}/` },
        { '@type': 'ListItem', position: 2, name: 'Kademeli Emeklilik 2026', item: URL }
      ]
    }
  ]
};

const css = `
:root{font-family:Inter,ui-sans-serif,system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;color:#222222;background:#f6f8fb}*{box-sizing:border-box}body{margin:0}.ke-shell{width:min(1120px,calc(100% - 32px));margin:0 auto;padding:42px 0 80px}.ke-crumb{font-size:13px;color:#6a6a6a;margin:0 0 22px}.ke-crumb a,.ke-article a,.ke-aside a{color:#0f766e;text-decoration-thickness:1px;text-underline-offset:3px}.ke-hero{padding:clamp(26px,5vw,54px);border:1px solid #ebebeb;border-radius:28px;background:linear-gradient(135deg,#fff 0%,#f0f0f0 100%);box-shadow:0 24px 80px rgba(15,39,71,.07)}.ke-eyebrow{display:inline-flex;padding:7px 11px;border-radius:999px;background:#ccfbf1;color:#115e59;font-size:12px;font-weight:900;letter-spacing:.08em;text-transform:uppercase}.ke-hero h1{max-width:900px;margin:16px 0;color:#222222;font-size:clamp(38px,6vw,64px);line-height:1.02;letter-spacing:-.05em}.ke-lead{max-width:860px;margin:0;color:#5c5c5c;font-size:19px;line-height:1.72}.ke-status{display:grid;grid-template-columns:1.45fr repeat(3,minmax(0,1fr));gap:12px;margin-top:28px}.ke-status__main,.ke-stat{padding:18px;border:1px solid #dddddd;border-radius:18px;background:#fff}.ke-status__main{border-color:#fbbf24;background:#fffbeb}.ke-status__main span,.ke-stat span{display:block;color:#6a6a6a;font-size:12px;font-weight:800;text-transform:uppercase;letter-spacing:.05em}.ke-status__main strong{display:block;margin-top:7px;color:#92400e;font-size:21px}.ke-stat strong{display:block;margin-top:7px;color:#222222;font-size:16px}.ke-update-note{margin-top:14px;padding:14px 16px;border-radius:14px;background:#222222;color:#fff;font-size:14px;line-height:1.6}.ke-layout{display:grid;grid-template-columns:minmax(0,1fr) 280px;gap:42px;align-items:start;margin-top:42px}.ke-article{min-width:0}.ke-article section{scroll-margin-top:90px}.ke-article h2{margin:48px 0 14px;color:#222222;font-size:30px;line-height:1.18;letter-spacing:-.025em}.ke-article h3{margin:30px 0 10px;color:#222222;font-size:22px}.ke-article p,.ke-article li{color:#484848;font-size:16.5px;line-height:1.78}.ke-article strong{color:#222222}.ke-answer{margin:18px 0 24px;padding:18px 20px;border-left:4px solid #0f766e;border-radius:0 14px 14px 0;background:#f0fdfa}.ke-answer strong{display:block;margin-bottom:5px;color:#115e59}.ke-warning{padding:18px 20px;border:1px solid #fde68a;border-radius:16px;background:#fffbeb;color:#78350f}.ke-warning strong{color:#78350f}.ke-table-wrap{overflow-x:auto;margin:20px 0}.ke-table{width:100%;border-collapse:collapse;background:#fff;border:1px solid #ebebeb}.ke-table th,.ke-table td{padding:13px 14px;border-bottom:1px solid #ebebeb;text-align:left;vertical-align:top;font-size:14.5px;line-height:1.55}.ke-table th{background:#f7f7f7;color:#222222}.ke-table td{color:#484848}.ke-source-tag{display:inline-flex;margin-left:6px;padding:2px 7px;border-radius:999px;background:#ebebeb;color:#5c5c5c;font-size:11px;font-weight:800}.ke-aside{position:sticky;top:86px;padding:20px;border:1px solid #ebebeb;border-radius:20px;background:#fff}.ke-aside h2{margin:0 0 12px;color:#222222;font-size:16px}.ke-aside nav{display:grid;gap:9px}.ke-aside nav a{font-size:13.5px;text-decoration:none}.ke-aside__meta{margin-top:20px;padding-top:16px;border-top:1px solid #ebebeb;color:#6a6a6a;font-size:12.5px;line-height:1.6}.ke-timeline{list-style:none;padding:0;margin:22px 0}.ke-timeline__item{display:grid;grid-template-columns:135px minmax(0,1fr);gap:18px;padding:18px 0;border-top:1px solid #ebebeb}.ke-timeline__item time{color:#6a6a6a;font-size:13px;font-weight:850}.ke-timeline__item strong{color:#222222}.ke-timeline__item p{margin:4px 0 0;font-size:15px}.ke-sources{display:grid;gap:10px;padding:0;list-style:none}.ke-sources li{padding:13px 15px;border:1px solid #ebebeb;border-radius:14px;background:#fff}.ke-sources small{display:block;margin-top:4px;color:#6a6a6a}.ke-faq{margin:10px 0;border:1px solid #ebebeb;border-radius:14px;background:#fff;overflow:hidden}.ke-faq summary{cursor:pointer;padding:16px 18px;font-weight:850;color:#222222}.ke-faq p{margin:0;padding:0 18px 18px;font-size:15.5px}.ke-editorial{margin-top:34px;padding:20px;border:1px solid #99f6e4;border-radius:18px;background:#f0fdfa}.ke-editorial h2{margin-top:0;font-size:21px}.ke-links{display:flex;flex-wrap:wrap;gap:9px;margin-top:16px}.ke-links a{padding:9px 12px;border:1px solid #99f6e4;border-radius:10px;background:#fff;text-decoration:none;font-size:13px;font-weight:800}.ke-proposal-card{margin:22px 0;padding:clamp(16px,3vw,28px);border:1px solid #99f6e4;border-radius:22px;background:linear-gradient(145deg,#f0fdfa,#fff);box-shadow:0 14px 38px rgba(15,118,110,.08)}.ke-proposal-label{display:inline-block;padding:6px 10px;border-radius:8px;background:#0f766e;color:#fff;font-size:12px;font-weight:850;letter-spacing:.03em}.ke-article .ke-proposal-card h3{margin:16px 0 8px}.ke-proposal-card .ke-table-wrap{margin:18px 0 12px}.ke-proposal-table{border-radius:12px;overflow:hidden}.ke-proposal-table caption{text-align:left;padding:12px 14px;background:#222222;color:#fff;font-size:15px;font-weight:800}.ke-proposal-table thead th{background:#d9f5ee;color:#115e59}.ke-proposal-table tbody tr:nth-child(even){background:#f8fffd}.ke-proposal-table tbody th{background:transparent;color:#222222}.ke-proposal-table td:nth-child(n+2){font-variant-numeric:tabular-nums;white-space:nowrap}.ke-article .ke-proposal-note{font-size:14px;line-height:1.6}@media(max-width:900px){.ke-layout{grid-template-columns:1fr}.ke-aside{position:static;order:-1}.ke-status{grid-template-columns:1fr 1fr}.ke-status__main{grid-column:1/-1}}@media(max-width:620px){.ke-shell{width:min(100% - 22px,1120px);padding-top:28px}.ke-hero{padding:24px 20px;border-radius:20px}.ke-hero h1{font-size:38px}.ke-lead{font-size:17px}.ke-status{grid-template-columns:1fr}.ke-status__main{grid-column:auto}.ke-layout{gap:22px}.ke-article h2{font-size:26px}.ke-timeline__item{grid-template-columns:1fr;gap:5px}.ke-table th,.ke-table td{min-width:145px}.ke-proposal-table th,.ke-proposal-table td{min-width:110px}.ke-proposal-table th:first-child{min-width:175px}}`;

const page = `<!doctype html>
<html lang="tr">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>${esc(TITLE)} | Maaşım.net</title>
  <meta name="description" content="${esc(DESCRIPTION)}">
  <meta name="robots" content="index,follow,max-image-preview:large">
  <link rel="canonical" href="${URL}">
  <meta property="og:type" content="article">
  <meta property="og:title" content="${esc(TITLE)}">
  <meta property="og:description" content="${esc(DESCRIPTION)}">
  <meta property="og:url" content="${URL}">
  <meta property="og:site_name" content="Maaşım.net">
  <meta property="og:image" content="${SITE}/assets/logo.svg">
  <meta property="article:published_time" content="${DATA.publishedAt}">
  <meta property="article:modified_time" content="${DATA.modifiedAt}">
  <style>${css}  .ke-scenario-fields { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(100%,14rem),1fr)); gap:1rem; margin:1rem 0; }
  .ke-scenario-fields label { display:grid; align-content:end; gap:.35rem; }
  .ke-scenario-fields input, .ke-scenario-fields select, #emadder-scenario-form button { font:inherit; padding:.6rem; border:1px solid #6a6a6a; border-radius:.4rem; }
  #emadder-scenario-form button { color:#fff; background:#1e3a5f; cursor:pointer; }
  #emadder-scenario-result { margin-top:1.25rem; scroll-margin-top:96px; }
  #emadder-scenario-result[hidden], #emadder-scenario-form [hidden] { display:none!important; }
  #emadder-scenario-form [aria-invalid="true"] { outline:2px solid #ae3626; outline-offset:2px; }
  #emadder-scenario-form [role="alert"] { grid-column:1/-1; }
  #emadder-scenario-form button:disabled { opacity:.65; cursor:wait; }
  .ke-result-grid { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:.75rem; }
  .ke-result-card { padding:1rem; border:1px solid #ccd5e1; border-radius:.75rem; background:#fff; color:#222222; }
  .ke-result-card--proposal { border-color:#86bbb3; background:#eef8f6; }
  .ke-result-card .ke-result-label { margin:0; font-size:.95rem; }
  .ke-result-card .ke-result-date { margin:.4rem 0; font-size:1.4rem; font-weight:750; line-height:1.2; }
  .ke-result-card .ke-result-detail, .ke-result-card .ke-result-note { margin:.35rem 0 0; font-size:.9rem; line-height:1.4; }
  .ke-result-card .ke-result-note { font-weight:650; }
  @media (max-width:580px) { .ke-result-grid { grid-template-columns:1fr; } }
</style>
  <script type="application/ld+json">${JSON.stringify(schema)}</script>
</head>
<body>
  <main class="ke-shell">
    <p class="ke-crumb"><a href="/">Ana Sayfa</a> / Kademeli Emeklilik 2026</p>

    <header class="ke-hero">
      <span class="ke-eyebrow">Sürekli Güncellenen Dosya</span>
      <h1>${esc(TITLE)}</h1>
      <p class="ke-lead"><time datetime="${DATA.reviewedAt}">${esc(fmt(DATA.reviewedAt))}</time> itibarıyla kademeli emeklilik henüz yasalaşmadı. 2/3988 sayılı kanun teklifi TBMM’de komisyon aşamasında; 2/4068 sayılı teklif geri alındı. 1999–2008 girişliler için yürürlükteki SGK şartlarını, EMADDER öneri tablosunu ve koşullu emeklilik senaryosunu karşılaştırabilirsiniz.</p>

      <p class="ke-calc-cta"><a href="#emadder-hesaplama"><strong>EMADDER önerisi uygulanırsa ne zaman emekli olurdunuz?</strong> Senaryonuzu hesaplayın →</a></p>
      <div class="ke-status" aria-label="Kademeli emeklilik güncel durum">
        <div class="ke-status__main"><span>2026 güncel durum</span><strong>${esc(DATA.status)}</strong></div>
        <div class="ke-stat"><span>Yeni yasa yürürlükte mi?</span><strong>Hayır</strong></div>
        <div class="ke-stat"><span>Resmî 2026 tablosu var mı?</span><strong>Hayır</strong></div>
        <div class="ke-stat"><span>Son kaynak kontrolü</span><strong>${esc(fmt(DATA.reviewedAt))}</strong></div>
      </div>

      <p><a href="#1999-2008">Yürürlükteki 4/A şartları</a> · <a href="#emadder-tablosu">EMADDER öneri tablosu</a> · <a href="#ornek-emeklilik-hesabi">Örnek emeklilik hesabı</a></p>
    </header>

    <div class="ke-layout">
      <article class="ke-article">
        <section id="emadder-hesaplama">
          <h2>Kademeli emeklilik hesaplama: EMADDER önerisi senaryosu</h2>
          <p id="emadder-scenario-note" class="ke-warning"><strong>EMADDER önerisi yasalaşmadı.</strong> Sonuç, önerideki şartlar aynen yürürlüğe girer ve size uygulanırsa yaş ve prim koşullarını ne zaman tamamlayabileceğinizi gösteren varsayımsal bir tarihtir. Kapsam, geçiş hükümleri ve yürürlük tarihi nihai yasaya bağlıdır.</p>
          <form id="emadder-scenario-form" aria-describedby="emadder-scenario-note">
            <p>Bu hesap 9 Eylül 1999–30 Nisan 2008 arasında ilk kez sigortalı olan 4/A (SSK) çalışanlarını kapsar. Girilen bilgiler tarayıcınızda işlenir.</p>
            <div class="ke-scenario-fields">
              <label>Cinsiyet <select id="scenario-gender" required><option value="">Seçin</option><option value="K">Kadın</option><option value="E">Erkek</option></select></label>
              <label>Doğum tarihi <input id="scenario-birth" type="date" required></label>
              <label>İlk sigorta giriş tarihi <input id="scenario-start" type="date" min="1999-09-09" max="2008-04-30" required></label>
              <label>Bugünkü toplam prim günü <input id="scenario-days" type="number" min="0" max="20000" step="1" required></label>
              <label>Bundan sonra yılda ödenecek prim günü <input id="scenario-rate" type="number" min="0" max="360" step="1" value="360" required></label>
            </div>
            <button type="submit" disabled>Emeklilik tarihlerini karşılaştır</button>
            <p data-scenario-loading role="status">Hesaplayıcı yükleniyor. Bu mesaj kalırsa sayfayı yenileyin veya JavaScript ayarlarını kontrol edin.</p>
            <noscript>Hesaplama için JavaScript’i etkinleştirin.</noscript>
          </form>
          <div id="emadder-scenario-result" class="ke-scenario-results" role="status" aria-live="polite" aria-atomic="true" hidden></div>
          <p><a href="${S.emadderPresentation}">Hesabın dayanağı: EMADDER önerisi (PDF, s. 7)</a> · <a href="/emeklilik-hesaplama/">Yürürlükteki şartlara göre hesapla</a></p>
        <p><a href="/kidem-tazminati-hesaplama/">Bugünkü kıdem tazminatını hesapla</a> · <a href="/emekli-calisan-maas-hesaplama/">Emekli çalışan net maaşını gör</a></p>
        </section>
      <div class="ke-update-note"><strong>Son resmî gelişme:</strong> ${esc(DATA.proposalCheck)} ${esc(DATA.latestOfficialUpdate)} <a href="${S.proposal4068Withdrawn}">TBMM Plan ve Bütçe Komisyonu esas havale listesi (2/4068: Geri Alındı)</a> · <a href="${S.proposal3988}">2/3988 sayılı teklifin TBMM kaydı</a>.</div>

        <section id="cikti-mi">
          <h2>Kademeli emeklilik çıktı mı?</h2>
          <div class="ke-answer"><strong>Kısa cevap: Hayır.</strong> ${esc(fmt(DATA.reviewedAt))} itibarıyla 9 Eylül 1999 sonrasında sigortalı olanların emeklilik yaş ve prim şartlarını yeniden kademelendiren yeni bir kanun yürürlüğe girmiş değil.</div>
          <p>Bu konuda en sık yapılan hata, <strong>kanun teklifi</strong>, <strong>soru önergesi</strong>, <strong>sivil toplum talebi</strong> ve <strong>yürürlüğe girmiş kanunu</strong> aynı şeymiş gibi aktarmak. Oysa hukuki sonuç doğuran aşama farklıdır: bir düzenlemenin emeklilik şartlarını gerçekten değiştirmesi için yasama sürecinin tamamlanması ve yürürlüğe girmesi gerekir.</p>
          <p>3 Mart 2023’te Resmî Gazete’de yayımlanan 7438 sayılı düzenleme EYT kapsamındaki kişiler açısından yaş şartını kaldırdı. Ancak bu düzenleme, 9 Eylül 1999 ve sonrasında ilk defa sigortalı olanlar için yeni bir kademeli emeklilik sistemi oluşturmadı. <a href="${S.officialGazetteEyt}" target="_blank" rel="noopener noreferrer">7438 sayılı düzenlemeyi Resmî Gazete’de görüntüleyebilirsiniz</a>.</p>
          <p>Çalışma ve Sosyal Güvenlik Bakanlığının 2026’da TBMM’ye gönderdiği yanıtlardan biri de mevcut EYT kapsamını yeniden açıklıyor. 7/37366 esas numaralı soru önergesine verilen ve 7 Eylül 2026’da TBMM kayıtlarına giren cevapta 8 Eylül 1999 ve öncesi ile 9 Eylül 1999 ve sonrası arasındaki mevcut kapsam ayrımı tekrar ediliyor. Bu yanıt <strong>yeni bir kademeli emeklilik modeli veya yürürlük tarihi ilan etmiyor</strong>. Bununla birlikte, bir yanıtta yeni düzenleme duyurulmaması, Bakanlık içinde hiçbir hazırlık bulunmadığının tek başına kanıtı olarak da yorumlanmamalı. <a href="${S.question37366}" target="_blank" rel="noopener noreferrer">TBMM kaydını inceleyin</a>.</p>
        </section>

        <section id="gelecek-mi">
          <h2>Kademeli emeklilik gelecek mi, ne zaman çıkacak?</h2>
          <div class="ke-answer"><strong>Bugün verilebilecek doğrulanmış cevap:</strong> Konu TBMM ve kamuoyu gündeminde; ancak kabul edilmiş bir düzenleme ve açıklanmış resmî bir yürürlük takvimi yok.</div>
          <p>“Kademeli emeklilik gelecek mi?” ve “kademeli emeklilik ne zaman?” aramaları doğal olarak bir tarih arıyor. Fakat mevcut resmî verilerden belirli bir ay veya yıl çıkarmak mümkün değil. TBMM’ye sunulmuş teklifler olması yasama sürecinin başladığını gösterir; tekliflerin komisyonda bulunması ise kanunlaştıkları anlamına gelmez.</p>
          <p>Örneğin 5 Aralık 2024’te sunulan <strong>2/2755</strong> esas numaralı teklif, 8 Eylül 1999 ile 30 Nisan 2008 arasında sigorta başlangıcı bulunan kişiler için emeklilik prim ve yaş şartlarının kademeli uygulanmasını amaçlıyor. TBMM’nin güncel kaydında teklifin son durumu <strong>“Komisyonda”</strong>. <a href="${S.proposal2755}" target="_blank" rel="noopener noreferrer">2/2755 sayılı teklifin TBMM kaydı</a>.</p>
          <p>3 Mart 2025’te sunulan <strong>2/2959</strong> esas numaralı başka bir teklif ise prim ödeme gün sayılarının düşürülmesi ve işçi, memur ve sözleşmeli personele ilişkin kademeli düzenlemeler öngörüyor. Bu teklif de TBMM kayıtlarında komisyonda. <a href="${S.proposal2959}" target="_blank" rel="noopener noreferrer">2/2959 sayılı teklifin TBMM kaydı</a>.</p>
          <h3 id="tbmm-teklifleri">TBMM kademeli emeklilik teklifleri: karşılaştırmalı durum</h3>
          <div class="ke-table-wrap" role="region" aria-label="TBMM kademeli emeklilik teklifleri" tabindex="0">
            <table class="ke-table">
              <caption>Son kayıtlı kaynak kontrolü: ${esc(fmt(DATA.reviewedAt))}</caption>
              <thead><tr><th scope="col">Esas numarası</th><th scope="col">Öneri</th><th scope="col">Durum</th></tr></thead>
              <tbody>
                <tr><th scope="row"><a href="${S.proposal2755}">2/2755</a></th><td>1999–2008 dönemi için kademeli yaş ve prim şartları</td><td>Komisyonda</td></tr>
                <tr><th scope="row"><a href="${S.proposal2959}">2/2959</a></th><td>Prim günü ve kademeli emeklilik düzenlemeleri</td><td>Komisyonda</td></tr>
                <tr><th scope="row"><a href="${S.proposal3988}">2/3988</a></th><td>Prim ve süre şartlarını sağlayıp yaş şartına takılanlar için aylık bağlanması önerisi</td><td>Komisyonda</td></tr>
                <tr><th scope="row"><a href="${esc(S.proposal4068Withdrawn)}">2/4068</a></th><td>Haberlerde bildirilen giriş yılına göre yaş kademeleri</td><td>Geri alındı</td></tr>
              </tbody>
            </table>
          </div>
          <p>Bu dört kayıt yürürlükte bir emeklilik hakkı oluşturmaz. EMADDER tablosu ise ayrı bir dernek önerisidir.</p>
          <div class="ke-warning"><strong>Neden “gelecek” demiyoruz?</strong> Çünkü Meclis’e teklif sunulması, teklifin kabul edileceği veya aynı içerikle yasalaşacağı anlamına gelmez. Bu sayfada tahmin yerine mevcut hukuki aşamayı gösteriyoruz.</div>
        </section>

        <section id="2026">
          <h2>2026’da kademeli emeklilik çıkacak mı?</h2>
          <p><strong>${esc(fmt(DATA.reviewedAt))} itibarıyla 2026 içinde yasalaşacağına dair kesinleşmiş resmî bir takvim bulunmuyor.</strong> Buna karşılık konu 2026 boyunca TBMM’de yazılı soru önergeleriyle gündeme gelmeye devam etti.</p>
          <p>3 Haziran 2026 tarihli 7/45214 esas numaralı önerge doğrudan kademeli emeklilik düzenlemesi yapılması yönündeki talepleri konu aldı ve 17 Ağustos 2026’da cevaplandı. <a href="${S.question45214}" target="_blank" rel="noopener noreferrer">TBMM’deki önerge kaydını görüntüleyin</a>.</p>
          <p>Daha güncel olarak 4 Eylül 2026 tarihinde <strong>7/48458</strong> esas numaralı bir yazılı soru önergesi verildi. 3 Kasım 2026 kaynak kontrolünde TBMM kaydında yanıt görünmüyordu; durum “Cevaplanmadığı Gelen Kağıtlarda İlan Edildi” idi. Sayfadaki “15 günlük cevaplanma süresi devam ediyor” ibaresi güncel bir yasa takvimi olarak yorumlanmamalı. <a href="${S.question48458}" target="_blank" rel="noopener noreferrer">TBMM kaydı</a>.</p>
        </section>

        <section id="1999-2008">
          <h2>1999-2008 arası kademeli emeklilik ne anlama geliyor?</h2>
          <p>Kademeli emeklilik tartışmasının merkezinde ağırlıklı olarak <strong>8 Eylül 1999 sonrasındaki sigorta başlangıçları ile 30 Nisan 2008 arasındaki dönem</strong> bulunuyor. Bunun nedeni, sosyal güvenlik mevzuatındaki geçiş tarihlerinin emeklilik yaş ve prim koşullarında belirgin farklılıklar yaratması.</p>
          <p>SGK’nın 4/A çalışanlar için yayımladığı mevcut kurallara göre 8 Eylül 1999 ile 30 Nisan 2008 arasında ilk defa hizmet akdiyle çalışmaya başlayanlar şu iki yoldan birindeki şartları sağlayarak yaşlılık aylığına hak kazanabiliyor:</p>

          <div class="ke-table-wrap">
            <table class="ke-table">
              <thead><tr><th>Mevcut 4/A yolu</th><th>Kadın</th><th>Erkek</th><th>Prim / sigortalılık şartı</th></tr></thead>
              <tbody>
                <tr><td>Normal yol</td><td>58 yaş</td><td>60 yaş</td><td>7.000 prim günü</td></tr>
                <tr><td>Alternatif yol</td><td>58 yaş</td><td>60 yaş</td><td>25 yıl sigortalılık + en az 4.500 gün</td></tr>
              </tbody>
            </table>
          </div>

          <p>Bu tablo <strong>kademeli emeklilik önerisi değil, bugün yürürlükteki 4/A şartlarının özetidir</strong>. Kaynak: <a href="${S.sgk4a}" target="_blank" rel="noopener noreferrer">SGK – 4/A Hizmet Akdi ile Çalışanlar</a>.</p>

          <h3>2000 ile 2008 arası kademeli emeklilik olacak mı?</h3>
          <p>Henüz kesinleşmiş değil. TBMM’de bu tarih aralığına odaklanan teklifler var; ancak bugün için 2000-2008 arasında işe başlayan herkese uygulanacak kesinleşmiş yeni yaş veya prim şartı bulunmuyor. Bir teklifin belirli yılları kapsaması ile o yıllar için kazanılmış bir emeklilik hakkı doğması aynı şey değildir.</p>

          <h3>Kademeli emeklilikte 2008 hangi ay?</h3>
          <p>Google’da sık aranan “kademeli emeklilik 2008 hangi ay?” sorusunda kritik ayrım <strong>30 Nisan 2008</strong>. SGK, 4/A kapsamında 8 Eylül 1999-30 Nisan 2008 arasında ilk kez sigortalı olanları bir dönem olarak ele alıyor; 30 Nisan 2008 sonrasında ilk kez sigortalı olanlar için 5510 sayılı Kanunla belirlenen şartların geçerli olduğunu açıklıyor. Bu nedenle yalnızca “2008 öncesi” demek teknik olarak yeterince hassas değildir.</p>
        </section>

        <section id="tablo">
          <h2>Kademeli emeklilik tablosu 2026 belli oldu mu?</h2>
          <div class="ke-answer"><strong>Hayır.</strong> Yürürlükte, SGK tarafından uygulanmak üzere yayımlanmış bir “2026 kademeli emeklilik tablosu” bulunmuyor.</div>
          <p>İnternette “99 sonrası kademeli emeklilik tablosu”, “2000-2008 kademeli emeklilik tablosu” veya belirli yaş ve prim günlerini kesinleşmiş gibi gösteren çok sayıda içerik bulunuyor. Bunların bir bölümü TBMM’ye sunulmuş tekliflerden, bir bölümü sivil toplum kuruluşlarının modellerinden, bir bölümü ise kaynağı belirsiz sosyal medya paylaşımlarından türetiliyor.</p>
          <p>Üstelik TBMM’ye sunulan teklifler dahi tek bir model önermiyor. 2/2755 ile 2/2959 aynı amaç çevresinde farklı düzenleme önerileri içeriyor. Dolayısıyla tekliflerden birindeki rakamları “resmî kademeli emeklilik tablosu” diye yayımlamak yanıltıcı olur.</p>
          <p>Maaşım.net’te ancak kabul edilen nihai düzenlemenin şartları hukuken kesinleştiğinde bunu <strong>“resmî tablo”</strong> olarak etiketleyeceğiz. Teklif aşamasındaki rakamlar varsa açıkça “kanun teklifindeki öneri” olarak ayrıştırılacak.</p>
        </section>

        <section id="emadder-tablosu">
          <h2>EMADDER’ın önerdiği kademeli emeklilik tablosu</h2>
          <p>Emeklilikte Adalet Derneği’nin “Emadder Sunum” belgesindeki <strong>“Önerilen Kademeli Yaş ile Geçiş Tablosu”</strong> aşağıdaki yaş ve prim günü şartlarını içeriyor. Belgedeki 9 Eylül 1999–2008 sigorta başlangıcı satırlarını okunabilir biçimde aktardık.</p>
          <div class="ke-proposal-card">
            <span class="ke-proposal-label">EMADDER ÖNERİSİ · YASALAŞMADI</span>
            <h3>Sigorta başlangıç yılına göre önerilen yaş ve prim günü</h3>
            <div class="ke-table-wrap" role="region" aria-label="EMADDER kademeli emeklilik öneri tablosu" tabindex="0">
              <table class="ke-table ke-proposal-table">
                <caption>EMADDER kademeli emeklilik öneri tablosu (1999–2008)</caption>
                <thead><tr><th scope="col">Sigorta başlangıcı</th><th scope="col">Kadın yaşı</th><th scope="col">Erkek yaşı</th><th scope="col">Prim günü (her ikisi)</th></tr></thead>
                <tbody>${emadderRowsHtml}
                </tbody>
              </table>
            </div>
            <p class="ke-proposal-note"><strong>Kaynak:</strong> <a href="${S.emadderPresentation}" target="_blank" rel="noopener noreferrer">EMADDER, “Emadder Sunum” PDF, s. 7</a> · <a href="${S.emadderDocuments}" target="_blank" rel="noopener noreferrer">Derneğin dokümanlar sayfası</a>. Belgedeki emekli sayısı ve oranı tahminleri bu özete alınmadı.</p>
          </div>
          <div class="ke-warning"><strong>Bu tablo mevcut emeklilik şartı değildir.</strong> EMADDER’ın savunduğu model, TBMM’de kabul edilmiş bir kanun veya SGK’nın uyguladığı resmî tablo değildir. Sunumdaki “2008” satırı ay ve gün ayrımı yapmıyor; hangi tarihlerin kapsanacağı ancak yürürlüğe giren bir kanunla belirlenebilir.</div>
        </section>



        <section id="ornek-emeklilik-hesabi">
          <h2>Kademeli emeklilik çıkarsa ne zaman emekli olurum?</h2>
          <p>Emeklilik tarihi, yürürlüğe girecek düzenlemenin kapsamına ve şartlarına bağlı. Aşağıdaki örnek, bugünkü 4/A kurallarıyla EMADDER’ın önerisini aynı kişi için karşılaştırıyor.</p>
          <p><strong>Kurgusal örnek</strong> · Erkek, 4/A (SSK), doğum tarihi 15 Mayıs 1985, ilk sigorta başlangıcı 1 Haziran 2006. 7.000 prim gününün tamamlandığını ve statünün değişmediğini varsayıyoruz.</p>
          <div class="ke-table-wrap" role="region" aria-label="Örnek emeklilik karşılaştırması" tabindex="0">
            <table class="ke-table">
              <caption>2006 girişli bir 4/A çalışanı için emeklilik karşılaştırması</caption>
              <thead><tr><th scope="col">Senaryo</th><th scope="col">Yaş ve prim şartı</th><th scope="col">Örnekte şartların tamamlandığı tarih</th></tr></thead>
              <tbody>
                <tr><th scope="row">Yürürlükteki 4/A kuralı</th><td>60 yaş ve 7.000 gün</td><td><time datetime="2045-05-15">15 Mayıs 2045</time></td></tr>
                <tr><th scope="row">EMADDER önerisi (yasalaşmadı)</th><td>51 yaş ve 6.850 gün</td><td><time datetime="2036-05-15">15 Mayıs 2036</time> (varsayımsal)</td></tr>
              </tbody>
            </table>
          </div>
          <p>Bu örnekte iki senaryoda da belirleyici şart yaş. Mevcut 25 yıl sigortalılık ve 4.500 gün seçeneği de 60 yaşta sonuç veriyor. Öneri satırı, EMADDER’ın 2006 girişliler için yayımladığı şartların bu kişiye aynen uygulanması varsayımıyla hesaplandı.</p>
          <p><a href="${S.sgk4a}">SGK 4/A şartları</a> · <a href="${S.emadderPresentation}">EMADDER önerisi (PDF, s. 7)</a> · <a href="/emeklilik-hesaplama/">Kendi bilgilerinle emeklilik hesabı yap</a></p>
        </section>

        <section id="kimleri-kapsar">
          <h2>Kademeli emeklilik çıkarsa kimleri kapsar?</h2>
          <p>Henüz yasa olmadığı için kesin kapsam bilinmiyor. Mevcut bazı teklifler 8 Eylül 1999 ile 30 Nisan 2008 arasındaki sigorta başlangıçlarına odaklanıyor. Ancak olası bir düzenlemenin 4/A çalışanları, 4/B Bağ-Kur kapsamındakileri ve 4/C kamu görevlilerini hangi şartlarla kapsayacağı; kadın ve erkekler için yaşların nasıl belirleneceği; prim gününün ne olacağı; başlangıç tarihinin gün bazında nereden çekileceği ancak kabul edilen metinle kesinleşebilir.</p>
          <p>Bu nedenle “1999-2008 arasındaki herkes kesin kapsama girecek” veya “şu yılda işe başlayan kesin şu yaşta emekli olacak” gibi ifadeler bugün için doğrulanmış bilgi değildir.</p>

          <h3>Kademeli emeklilikte 25 yıl şartı var mı?</h3>
          <p>Burada mevcut mevzuat ile olası yeni düzenleme sıkça birbirine karışıyor. Mevcut 4/A kurallarında 8 Eylül 1999-30 Nisan 2008 dönemi için 58/60 yaş ve 7.000 gün seçeneği bulunuyor. İkinci yol ise yine aynı yaşlarla <strong>25 yıldan beri sigortalı olmak ve en az 4.500 gün prim ödemek</strong>. Dolayısıyla “25 yıl” bugün yürürlükteki seçeneklerden birinin unsurudur; henüz yasalaşmamış kademeli emeklilik modelinin kesin şartı değildir.</p>
        </section>

        <section id="emadder">
          <h2>EMADDER’ın kademeli emeklilik talebi ne durumda?</h2>
          <p>Emeklilikte Adalet Derneği (EMADDER), 1999 sonrasında ilk kez sigortalı olanlar için kademeli emeklilik talebini kamuoyuna taşıyan sivil toplum kuruluşlarından biri. EMADDER’ın açıklamaları, <strong>derneğin kendi faaliyetleri ve talepleri açısından birincil kaynaktır</strong>; ancak devletin resmî kararı veya yürürlükteki mevzuat yerine geçmez.</p>
          <p>Dernek, 20 Ağustos 2026’da Çalışma ve Sosyal Güvenlik Bakan Yardımcısı Ahmet Aydın ile Bakanlıkta görüştüğünü ve kendi çözüm önerisini aktardığını açıkladı. <a href="${S.emadderMinistry}" target="_blank" rel="noopener noreferrer">EMADDER’ın 20 Ağustos açıklaması</a>. Dernek ayrıca 10 Ağustos 2026’da Hayati Yazıcı ile görüşme gerçekleştirdiğini duyurdu. <a href="${S.emadderHayatiYazici}" target="_blank" rel="noopener noreferrer">EMADDER’ın 10 Ağustos açıklaması</a>.</p>
          <p>Bu temaslar, kademeli emeklilik talebinin siyasi ve bürokratik muhataplarla görüşüldüğünü gösterir. Fakat görüşmenin yapılmış olması, sunulan modelin Bakanlıkça kabul edildiği, hükümet teklifine dönüştüğü veya yasalaşacağı anlamına gelmez. Sayfada bu iki statüyü özellikle ayrı tutuyoruz.</p>
          <p>Derneğin önerdiği yaş ve prim şartlarını <a href="#emadder-tablosu">kaynaklı EMADDER tablosunda</a> inceleyebilirsiniz. EMADDER ayrıca 18 Ekim 2026 saat 14.00 için Ankara Ulus Meydanı’nda bir buluşma çağrısı yayımladı; bu bir dernek etkinliğidir. <a href="${S.emadderOctoberEvent}" target="_blank" rel="noopener noreferrer">EMADDER duyurusu</a>.</p>
        </section>

        <section id="gelismeler">
          <h2>Kademeli emeklilik son durum: gelişmeler zaman çizelgesi</h2>
          <p>Aşağıdaki kronoloji, “son dakika” başlıkları yerine doğrulanabilir kayıtların tarihini ve hukuki statüsünü takip eder. Yeni bir gelişme doğrulandığında en yeni kayıt üste eklenir.</p>
          <ol class="ke-timeline">${timelineHtml}</ol>
        </section>

        <section id="nasil-guncelleniyor">
          <h2>Bu sayfa nasıl güncelleniyor?</h2>
          <p>Maaşım.net bu sayfayı sürekli güncellenen bir referans dosyası olarak tutar. Kaynak önceliği <strong>Resmî Gazete, TBMM, SGK ve Çalışma ve Sosyal Güvenlik Bakanlığı</strong> gibi birincil resmî kaynaklardadır. Sivil toplum kuruluşlarının açıklamaları yalnız kendi talep ve faaliyetlerini doğrulamak için; haber kaynakları ise mümkün olduğunda birincil belgeye ulaşmayı kolaylaştıran ikincil kaynak olarak kullanılır.</p>
          <p>Sayfanın “son güncelleme” tarihi her gün otomatik değiştirilmez. Yalnızca kullanıcının kararını veya konunun hukuki durumunu anlamlı biçimde etkileyen yeni bir bilgi eklendiğinde yenilenir. Böylece “güncel” görünmek için sahte tazelik oluşturulmaz.</p>
          <p>Bir kaynakta yeni teklif, komisyon işlemi, Bakanlık yanıtı veya sivil toplum görüşmesi görülmesi durumunda önce olayın statüsü belirlenir: <strong>kanun mu, teklif mi, soru önergesi mi, resmî açıklama mı, talep mi?</strong> Sayfadaki ana durum kutusu ancak gerçekten hukuki statüyü değiştiren bir gelişme varsa değiştirilir.</p>
        </section>

        <section id="kaynaklar">
          <h2>Temel kaynaklar</h2>
          <ul class="ke-sources">
            <li><a href="${S.sgk4a}" target="_blank" rel="noopener noreferrer"><strong>SGK — 4/A Hizmet Akdi ile Çalışanlar</strong></a><small>8 Eylül 1999-30 Nisan 2008 dönemi için yürürlükteki 4/A yaş ve prim şartları.</small></li>
            <li><a href="${S.officialGazetteEyt}" target="_blank" rel="noopener noreferrer"><strong>Resmî Gazete — 7438 sayılı Kanun</strong></a><small>EYT düzenlemesinin yayımlanan resmî metni.</small></li>
            <li><a href="${S.proposal2755}" target="_blank" rel="noopener noreferrer"><strong>TBMM — 2/2755 sayılı Kanun Teklifi</strong></a><small>1999-2008 dönemine kademeli şartlar öngören teklif; güncel statüsü komisyonda.</small></li>
            <li><a href="${S.proposal2959}" target="_blank" rel="noopener noreferrer"><strong>TBMM — 2/2959 sayılı Kanun Teklifi</strong></a><small>Kademeli emeklilik ve prim şartlarıyla ilgili farklı bir teklif; güncel statüsü komisyonda.</small></li>
            <li><a href="${S.question37366}" target="_blank" rel="noopener noreferrer"><strong>TBMM — 7/37366 Yazılı Soru Önergesi</strong></a><small>7 Eylül 2026’da kayda giren Bakanlık cevabını içerir.</small></li>
            <li><a href="${S.question48458}" target="_blank" rel="noopener noreferrer"><strong>TBMM — 7/48458 Yazılı Soru Önergesi</strong></a><small>4 Eylül 2026 tarihli güncel önerge; son durum sayfa kontrolünde doğrulanır.</small></li>
            <li><a href="${S.emadderMinistry}" target="_blank" rel="noopener noreferrer"><strong>EMADDER — Bakanlık görüşmesi açıklaması</strong></a><small>Derneğin kendi faaliyetine ilişkin birincil açıklama; resmî mevzuat kaynağı değildir.</small></li>
            <li><a href="${S.emadderPresentation}" target="_blank" rel="noopener noreferrer"><strong>EMADDER — Emadder Sunum (PDF, s. 7)</strong></a><small>Bu sayfadaki 1999–2008 öneri tablosunun özgün kaynağı; dernek modelidir, yürürlükteki mevzuat değildir.</small></li>
            <li><a href="${S.desticiJointBill}" target="_blank" rel="noopener noreferrer"><strong>SuperHaber — Destici röportajı, 23 Eylül 2026</strong></a><small>Ortak teklif için görüşme niyetine dair ilk elden aktarılan açıklama; TBMM’ye sunulmuş yeni bir ortak teklif kaydı değildir.</small></li>
            <li><a href="${S.desticiInterview}" target="_blank" rel="noopener noreferrer"><strong>Ülke TV röportajından kesit — EMADDER paylaşımı</strong></a><small>Destici’nin kademeli emeklilik talebini Cumhurbaşkanı’na ilettiğini söylediği açıklama; siyasi temas kaynağıdır, mevzuat kaynağı değildir.</small></li>
          </ul>

          <div class="ke-editorial">
            <h2>Editoryal not</h2>
            <p>Bu içerik emeklilik hakkı konusunda genel bilgilendirme sağlar; kişisel emeklilik tarihi hesabı değildir. İlk sigorta tarihi, statü, hizmet birleştirmesi ve özel durumlar sonucu değiştirebilir. Kesin kişisel işlem için SGK kayıtları ve yürürlükteki mevzuat esas alınmalıdır.</p>
            <div class="ke-links"><a href="/kaynak-politikasi/">Kaynak Politikası</a><a href="/editoryal-politika/">Editoryal Politika</a><a href="/sgk-prim-hesaplama/">SGK Prim Hesaplama</a><a href="/iletisim/">Düzeltme bildir</a></div>
          </div>
        </section>

        <section id="sss">
          <h2>Kademeli emeklilik hakkında sık sorulan sorular</h2>
          ${faqHtml}
        </section>
      </article>

      <aside class="ke-aside">
        <h2>Bu sayfada</h2>
        <nav aria-label="İçindekiler">
          <a href="#cikti-mi">Kademeli emeklilik çıktı mı?</a>
          <a href="#gelecek-mi">Gelecek mi, ne zaman?</a>
          <a href="#tbmm-teklifleri">TBMM tekliflerinin durumu</a>
          <a href="#2026">2026’da çıkacak mı?</a>
          <a href="#1999-2008">1999-2008 arası</a>
          <a href="#tablo">2026 tablosu var mı?</a>
          <a href="#emadder-tablosu">EMADDER öneri tablosu</a>
          <a href="#kimleri-kapsar">Kimleri kapsar?</a>
          <a href="#emadder">EMADDER ne diyor?</a>
          <a href="#gelismeler">TBMM son durum ve gelişmeler</a>
          <a href="#emadder-hesaplama">Kademeli emeklilik hesaplama</a>
          <a href="#kaynaklar">Kaynaklar</a>
          <a href="#sss">SSS</a>
        </nav>
        <div class="ke-aside__meta">
          <strong>Son kaynak kontrolü:</strong> ${esc(fmt(DATA.reviewedAt))}
        </div>
      </aside>
    </div>
  </main>
<script type="module" src="/assets/emadder-scenario.js"></script>
</body>
</html>`;

export async function addKademeliEmeklilik(dist) {
  const dir = join(dist, PATH.replace(/^\/+|\/+$/g, ''));
  await mkdir(dir, { recursive: true });
  await writeFile(join(dir, 'index.html'), page);
  console.log(`Kademeli emeklilik canlı dosyası üretildi: ${PATH}`);
  return { generated: 1, path: PATH };
}
