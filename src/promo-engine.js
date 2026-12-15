import { PROMOS, COMMIT_MONTHS } from './promo-data.js';

// Aylık maaşa göre koşulsuz promosyon. Dilim sınırı kaynakta yoksa yalnız aralık döner (exact=false).
export function promoForPension(promo, pensionTl) {
  if (promo.bands) {
    if (promo.minBandFrom && pensionTl < promo.minBandFrom) return { amount: null, exact: false };
    const hit = promo.bands.find((b) => pensionTl < b.below);
    return { amount: hit.amount, exact: true };
  }
  return { amount: promo.max, exact: false };
}

// Kampanya bitiş tarihleri Türkiye saatine göre o günün sonuna kadar geçerlidir.
export function istanbulToday(date = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Istanbul', year: 'numeric', month: '2-digit', day: '2-digit' }).format(date);
}

// until yoksa kampanyanın bitişi yayımlanmamıştır; varsa son gün dahil aktiftir.
export const isCampaignExpired = (promo, today = istanbulToday()) => Boolean(promo.until) && promo.until < today;

// Statik sayfa yeniden üretilmeden tarih geçerse: süresi yaklaşan ifadesini kaldır, süresi doldu notunu göster.
export function applyPromoExpiry(root, today = istanbulToday()) {
  for (const node of root.querySelectorAll('[data-promo-until]')) if (node.dataset.promoUntil < today) node.remove();
  for (const node of root.querySelectorAll('[data-promo-expired-after]')) if (node.dataset.promoExpiredAfter < today) node.hidden = false;
}

const rank = (row) => (row.exact && row.amount != null ? 0 : row.uncertain ? 2 : 1);

export function comparePromos(pensionTl, promos = PROMOS, today = istanbulToday()) {
  const value = Number(pensionTl);
  if (!Number.isFinite(value) || value <= 0 || value > 1_000_000) throw new Error('Aylık emekli maaşınızı girin.');
  return promos
    .filter((p) => !isCampaignExpired(p, today))
    .map((p) => ({ ...p, ...promoForPension(p, value) }))
    // Önce dilimi kesin bilinenler, sonra yalnız aralığı bilinenler, en sonda koşulsuz kısmı belirsiz olanlar.
    .sort((a, b) => (rank(a) - rank(b)) || ((b.amount ?? -1) - (a.amount ?? -1)) || ((b.totalMax ?? 0) - (a.totalMax ?? 0)));
}

// Taahhüt dolmadan banka değiştirilirse kalan aylara düşen kısmın orantılı iadesi (sözleşme esas alınır).
export function refundEstimate({ promoTl, monthsStayed, commitMonths = COMMIT_MONTHS }) {
  const promo = Number(promoTl);
  const stayed = Number(monthsStayed);
  if (!Number.isFinite(promo) || promo <= 0 || promo > 1_000_000) throw new Error('Aldığınız promosyon tutarını girin.');
  if (!Number.isInteger(stayed) || stayed < 0) throw new Error('Kaç ay kaldığınızı tam sayı olarak girin.');
  const remaining = Math.max(0, commitMonths - stayed);
  const refund = Math.round((promo * remaining / commitMonths) * 100) / 100;
  return { remainingMonths: remaining, refundTl: refund, monthlyValueTl: Math.round((promo / commitMonths) * 100) / 100 };
}
