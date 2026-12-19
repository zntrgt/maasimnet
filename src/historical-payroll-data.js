const PPM = 1_000_000;

export const HISTORICAL_PAYROLL_CHECKED_AT = '2026-09-04';

const bracket = (upToTl, ratePercent) => Object.freeze({
  upToKurus: Number.isFinite(upToTl) ? Math.round(upToTl * 100) : Number.POSITIVE_INFINITY,
  ratePpm: Math.round((ratePercent / 100) * PPM)
});
const period = (fromMonth, minimumGrossTl, sgkCeilingTl, referenceMinimumNetTl) => Object.freeze({
  fromMonth,
  sgkFloorKurus: Math.round(minimumGrossTl * 100),
  minimumGrossKurus: Math.round(minimumGrossTl * 100),
  sgkCeilingKurus: Math.round(sgkCeilingTl * 100),
  referenceMinimumNetKurus: Math.round(referenceMinimumNetTl * 100)
});

export const HISTORICAL_AGI_OPTIONS = Object.freeze([
  Object.freeze({ id: 'single', label: 'Bekâr / eşi çalışan, çocuksuz', ratePpm: 500_000 }),
  Object.freeze({ id: 'working-spouse-1', label: 'Eşi çalışan, 1 çocuk', ratePpm: 575_000 }),
  Object.freeze({ id: 'working-spouse-2', label: 'Eşi çalışan, 2 çocuk', ratePpm: 650_000 }),
  Object.freeze({ id: 'working-spouse-3', label: 'Eşi çalışan, 3 çocuk', ratePpm: 750_000 }),
  Object.freeze({ id: 'working-spouse-4', label: 'Eşi çalışan, 4 çocuk', ratePpm: 800_000 }),
  Object.freeze({ id: 'working-spouse-5', label: 'Eşi çalışan, 5+ çocuk', ratePpm: 850_000 }),
  Object.freeze({ id: 'nonworking-spouse', label: 'Eşi çalışmayan, çocuksuz', ratePpm: 600_000 }),
  Object.freeze({ id: 'nonworking-spouse-1', label: 'Eşi çalışmayan, 1 çocuk', ratePpm: 675_000 }),
  Object.freeze({ id: 'nonworking-spouse-2', label: 'Eşi çalışmayan, 2 çocuk', ratePpm: 750_000 }),
  // 3. çocukla birlikte teorik oran %85'e ulaşır. Daha fazla çocukta oran artsa da
  // AGİ, asgari ücret üzerinden hesaplanan gelir vergisini aşamadığı için fiilî üst sınır %85'tir.
  Object.freeze({ id: 'nonworking-spouse-3', label: 'Eşi çalışmayan, 3+ çocuk', ratePpm: 850_000 })
]);

const CSG_B_ARCHIVE = 'https://www.csgb.gov.tr/poco-pages/asgari-ucret/';
const GIB_INCOME_TAX_LAW = 'https://gib.gov.tr/mevzuat/kanun/433';

// Rates common to the six historical wage years, independent of current-year rates.
export const HISTORICAL_WAGE_RATES = Object.freeze({employeeSgkPpm:140_000,employeeUnemploymentPpm:10_000,stampTaxPpm:7_590});
const stampSource='https://cdn.gib.gov.tr/api/gibportal-file/file/getFileResources?objectKey=arsiv%2Ffileadmin%2Fuser_upload%2FTebligler%2FDamga_Vergisi%2F56_serno_damga_ver_genteb_ek.htm';
// SGK circular copies on third-party hosts are identified as such in the UI.
const pek=(number,url)=>Object.freeze({number,url});
export const HISTORICAL_PARAMETER_SOURCES=Object.freeze({
  2020:Object.freeze([pek('2020/2','https://portal.vergimerkezi.com.tr/mevzuat/sgk-mevzuati/prime-esas-kazanclarin-alt-ve-ust-sinirlari-ile-bazi-islemlere-esas-tutarlar-hakkinda-29012020-tarihli-ve-202002-sayili-genelge')]),
  2021:Object.freeze([pek('2021/1','https://portal.vergimerkezi.com.tr/mevzuat/sgk-mevzuati/prime-esas-kazanclarin-alt-ve-ust-sinirlari-ile-bazi-islemlere-esas-tutarlar-hakkinda-6012021-tarihli-ve-20211-sayili-genelge')]),
  2022:Object.freeze([pek('2022/1','https://www.lexpera.com.tr/resmi-gazete/metin/prime-esas-kazanclarin-alt-ve-ust-sinirlari-ile-bazi-islemlere-esas-tutarlarina-iliskin-07-01-2022-2'),pek('2022/13','https://dijital.vergimerkezi.com.tr/index.php/mevzuat/sgk-mevzuati/prime-esas-kazanclarin-alt-ve-ust-sinirlari-ile-bazi-islemlere-esas-tutarlar-hakkinda-06072022-tarihli-ve-20213-sayili-genelge')]),
  2023:Object.freeze([pek('2023/3','https://antalyaymmo.org.tr/mevzuatlar/25/prime-esas-kazanclarin-alt-ve-ust-sinirlari-ile-bazi-islemlere-esas-tutarlar-sgk-genelge'),pek('2023/22','https://www.lexpera.com.tr/resmi-gazete/metin/prime-esas-kazanclarin-alt-ve-ust-sinirlari-ile-bazi-islemlere-esas-tutarlar-hakkinda-11-07-2023')]),
  2024:Object.freeze([pek('2024/2','https://www.lexpera.com.tr/resmi-gazete/metin/prime-esas-kazanclarin-alt-ve-ust-sinirlari-ile-bazi-islemlere-esas-tutarlar-hakkinda-08-01-2024')]),
  2025:Object.freeze([pek('2025/2','https://dijital.vergimerkezi.com.tr/mevzuat/sgk-mevzuati/prime-esas-kazanclarin-alt-ve-ust-sinirlari-ile-bazi-islemlere-esas-tutarlara-iliskin-10012025-tarihli-ve-20252-sayili-genelge')])
});
// Her yılın GİB ücret geliri rehberi (resmî PDF); tarife ve istisnalar yıla özgü.
const TAX_GUIDES=Object.freeze({
  2020:'https://cdn.gib.gov.tr/api/gibportal-file/file/getFileResources?objectKey=arsiv%2Fonceki-dokumanlar%2F2020_ucret.pdf',
  2021:'https://intvrg.gib.gov.tr/hazirbeyan/assets/pdf/2021_ucretgelirirehber.pdf',
  2022:'https://intvrg.gib.gov.tr/hazirbeyan/assets/pdf/2022_ucretgelirirehber.pdf',
  2023:'https://intvrg.gib.gov.tr/hazirbeyan/assets/pdf/2023_ucretgelirirehber.pdf',
  2024:'https://intvrg.gib.gov.tr/hazirbeyan/assets/pdf/2024UcretGeliriVergiRehberi.pdf',
  2025:'https://intvrg.gib.gov.tr/hazirbeyan/assets/pdf/2025UcretGeliriVergiRehberi.pdf'
});
export function getHistoricalParameterSources(year){
 return {wage:CSG_B_ARCHIVE,tax:TAX_GUIDES[year]||GIB_INCOME_TAX_LAW,stamp:stampSource,pek:HISTORICAL_PARAMETER_SOURCES[year]};
}

export const HISTORICAL_PAYROLL_DATA = Object.freeze({
  2020: Object.freeze({
    year: 2020,
    periods: Object.freeze([period(0, 2943, 22072.50, 2324.71)]),
    incomeTaxBrackets: Object.freeze([
      bracket(22_000, 15), bracket(49_000, 20), bracket(180_000, 27), bracket(600_000, 35), bracket(Infinity, 40)
    ]),
    agiEnabled: true,
    minimumWageTaxExemption: false,
    sourceUrls: Object.freeze([
      CSG_B_ARCHIVE,
      'https://cdn.gib.gov.tr/api/gibportal-file/file/getFileResources?objectKey=arsiv%2Fonceki-dokumanlar%2F2020_ucret.pdf',
      GIB_INCOME_TAX_LAW
    ])
  }),
  2021: Object.freeze({
    year: 2021,
    periods: Object.freeze([period(0, 3577.50, 26831.40, 2825.90)]),
    incomeTaxBrackets: Object.freeze([
      bracket(24_000, 15), bracket(53_000, 20), bracket(190_000, 27), bracket(650_000, 35), bracket(Infinity, 40)
    ]),
    agiEnabled: true,
    minimumWageTaxExemption: false,
    sourceUrls: Object.freeze([
      CSG_B_ARCHIVE,
      'https://intvrg.gib.gov.tr/hazirbeyan/assets/pdf/2021_ucretgelirirehber.pdf',
      GIB_INCOME_TAX_LAW
    ])
  }),
  2022: Object.freeze({
    year: 2022,
    periods: Object.freeze([
      period(0, 5004, 37530, 4253.40),
      period(6, 6471, 48532.50, 5500.35)
    ]),
    incomeTaxBrackets: Object.freeze([
      bracket(32_000, 15), bracket(70_000, 20), bracket(250_000, 27), bracket(880_000, 35), bracket(Infinity, 40)
    ]),
    agiEnabled: false,
    minimumWageTaxExemption: true,
    sourceUrls: Object.freeze([CSG_B_ARCHIVE, GIB_INCOME_TAX_LAW])
  }),
  2023: Object.freeze({
    year: 2023,
    periods: Object.freeze([
      period(0, 10008, 75060, 8506.80),
      period(6, 13414.50, 100608.90, 11402.32)
    ]),
    incomeTaxBrackets: Object.freeze([
      bracket(70_000, 15), bracket(150_000, 20), bracket(550_000, 27), bracket(1_900_000, 35), bracket(Infinity, 40)
    ]),
    agiEnabled: false,
    minimumWageTaxExemption: true,
    sourceUrls: Object.freeze([CSG_B_ARCHIVE, GIB_INCOME_TAX_LAW])
  }),
  2024: Object.freeze({
    year: 2024,
    periods: Object.freeze([period(0, 20002.50, 150018.90, 17002.12)]),
    incomeTaxBrackets: Object.freeze([
      bracket(110_000, 15), bracket(230_000, 20), bracket(870_000, 27), bracket(3_000_000, 35), bracket(Infinity, 40)
    ]),
    agiEnabled: false,
    minimumWageTaxExemption: true,
    sourceUrls: Object.freeze([CSG_B_ARCHIVE, GIB_INCOME_TAX_LAW])
  }),
  2025: Object.freeze({
    year: 2025,
    periods: Object.freeze([period(0, 26005.50, 195041.40, 22104.67)]),
    incomeTaxBrackets: Object.freeze([
      bracket(158_000, 15), bracket(330_000, 20), bracket(1_200_000, 27), bracket(4_300_000, 35), bracket(Infinity, 40)
    ]),
    agiEnabled: false,
    minimumWageTaxExemption: true,
    sourceUrls: Object.freeze([
      CSG_B_ARCHIVE,
      'https://intvrg.gib.gov.tr/hazirbeyan/assets/pdf/2025UcretGeliriVergiRehberi.pdf',
      GIB_INCOME_TAX_LAW
    ])
  })
});

export const HISTORICAL_YEARS = Object.freeze(Object.keys(HISTORICAL_PAYROLL_DATA).map(Number).sort((a,b) => b-a));

export function getHistoricalPayrollData(year) {
  const data = HISTORICAL_PAYROLL_DATA[Number(year)];
  if (!data) throw new RangeError(`Desteklenmeyen tarihsel bordro yılı: ${year}`);
  return data;
}

export function getHistoricalPeriod(year, monthIndex) {
  if (!Number.isInteger(monthIndex) || monthIndex < 0 || monthIndex > 11) throw new RangeError('Ay 0 ile 11 arasında olmalıdır.');
  const data = getHistoricalPayrollData(year);
  let selected = data.periods[0];
  for (const candidate of data.periods) if (candidate.fromMonth <= monthIndex) selected = candidate;
  return selected;
}

export function getHistoricalAgiOption(id = 'single') {
  const option = HISTORICAL_AGI_OPTIONS.find((item) => item.id === id);
  if (!option) throw new RangeError(`Geçersiz AGİ seçeneği: ${id}`);
  return option;
}
