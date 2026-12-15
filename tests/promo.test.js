import test from 'node:test';
import assert from 'node:assert/strict';
import { PROMOS, PROMO_SOURCES, PROMO_CHECKED_AT } from '../src/promo-data.js';
import { comparePromos, promoForPension, refundEstimate } from '../src/promo-engine.js';
import { amountText } from '../src/promo-calculator.js';

test('her banka en az iki kaynağa dayanır, kaynaklar tanımlı ve kontrol tarihinden eski değil', () => {
  for (const p of PROMOS) {
    assert.ok(p.sources.length >= 2, p.bank);
    for (const k of p.sources) assert.ok(PROMO_SOURCES[k], `${p.bank}: ${k}`);
    assert.ok(p.min <= p.max, p.bank);
    if (p.bands) assert.equal(p.bands.at(-1).amount, p.max, p.bank);
    assert.match(p.site, /^https:\/\//);
  }
  for (const s of Object.values(PROMO_SOURCES)) assert.ok(s.date <= PROMO_CHECKED_AT);
  assert.equal(new Set(PROMOS.map((p) => p.key)).size, PROMOS.length);
});

test('dilim sınırları: 20.000 TL ve üzeri en üst dilim, alt sınırlar dahil değil', () => {
  const ziraat = PROMOS.find((p) => p.key === 'ziraat');
  assert.equal(promoForPension(ziraat, 9_999.99).amount, 5_000);
  assert.equal(promoForPension(ziraat, 10_000).amount, 8_000);
  assert.equal(promoForPension(ziraat, 23_552).amount, 12_000);
  const halk = PROMOS.find((p) => p.key === 'halkbank');
  assert.equal(promoForPension(halk, 9_000).amount, null);
  assert.equal(promoForPension(halk, 12_000).amount, 8_000);
});

test('karşılaştırma: önce kesin dilimler, belirsiz koşulsuz tutarlar en sonda', () => {
  const rows = comparePromos(23_552, PROMOS, PROMO_CHECKED_AT);
  assert.ok(rows.slice(0, 4).every((r) => r.exact));
  assert.ok(rows.slice(-2).every((r) => r.uncertain));
  assert.match(amountText(rows.at(-1)), /koşullu olabilir/);
  const qnb = rows.find((r) => r.key === 'qnb');
  assert.equal(qnb.amount, 20_000);
  assert.equal(qnb.exact, true);
  // ING'nin dilimleri Kasım 2026'da iki kaynakta açıklandı; dilimsiz satır biçimi sentetik satırla korunur.
  assert.equal(amountText(rows.find((r) => r.key === 'ing')), '15.000 TL');
  assert.match(amountText({ amount: 12_000, exact: false, uncertain: false }), /En fazla .*dilim sınırları açıklanmadı/);
  assert.match(amountText(comparePromos(9_000, PROMOS, PROMO_CHECKED_AT).find((r) => r.key === 'halkbank')), /açıklanmadı/);
  assert.throws(() => comparePromos(0), /maaş/);
});

test('erken taşıma iadesi kalan aylara orantılı', () => {
  assert.deepEqual(refundEstimate({ promoTl: 12_000, monthsStayed: 12 }), { remainingMonths: 24, refundTl: 8_000, monthlyValueTl: 333.33 });
  assert.equal(refundEstimate({ promoTl: 12_000, monthsStayed: 40 }).refundTl, 0);
  assert.throws(() => refundEstimate({ promoTl: 12_000, monthsStayed: 1.5 }), /tam sayı/);
});

test('published campaign end dates cannot precede the data review date', () => {
  for (const p of PROMOS) if (p.until) assert.ok(p.until >= PROMO_CHECKED_AT, p.bank);
});

test('kampanya bitişi Türkiye saatine göre son gün dahil değerlendirilir', async () => {
  const { istanbulToday, isCampaignExpired } = await import('../src/promo-engine.js');
  assert.equal(istanbulToday(new Date('2026-12-31T20:59:00Z')), '2026-12-31');
  assert.equal(istanbulToday(new Date('2026-12-31T21:00:00Z')), '2027-01-01');
  assert.equal(isCampaignExpired({ until: '2026-12-31' }, '2026-12-31'), false);
  assert.equal(isCampaignExpired({ until: '2026-12-31' }, '2027-01-01'), true);
  assert.equal(isCampaignExpired({}, '2099-01-01'), false);
});

test('süresi geçen kampanya sayfada "son günü" olarak gösterilmez, süresi doldu notu görünür', async () => {
  const { html } = await import('../scripts/add-promo-page.js');
  const live = html('2026-12-07');
  const upcoming = live.match(/data-promo-until="2026-12-31">[^<]+/)?.[0] ?? '';
  for (const bank of ['Albaraka Türk', 'Akbank', 'Garanti BBVA', 'Yapı Kredi', 'Vakıf Katılım', 'İş Bankası', 'DenizBank']) assert.ok(upcoming.includes(bank), bank);
  assert.equal((live.match(/data-promo-expired-after="2026-12-31" hidden>/g) || []).length, 7);
  assert.doesNotMatch(live, /Kasım kampanyası 30 Kasım/);
  const after = html('2027-01-01');
  assert.match(after, /15 Aralık 2026 tarihli kontrolde <strong>koşulsuz nakitte/);
  const schema = JSON.parse(after.match(/<script type="application\/ld\+json">([^<]+)<\/script>/)[1]);
  assert.match(schema['@graph'].find((x) => x['@type'] === 'FAQPage').mainEntity[0].acceptedAnswer.text, /^15 Aralık 2026 tarihli kontrolde/);
  assert.doesNotMatch(after, /data-promo-until=|son günü 31 Aralık/);
  assert.equal((after.match(/data-promo-expired-after="2026-12-31"><strong>Kampanya süresi doldu/g) || []).length, 7);
});

test('tarayıcı tarafı: tarih geçince yaklaşan kampanya ifadesi kalkar, not görünür', async () => {
  const { applyPromoExpiry } = await import('../src/promo-engine.js');
  const node = (attrs) => ({ dataset: attrs, hidden: true, removed: false, remove() { this.removed = true; } });
  const until = node({ promoUntil: '2026-12-31' });
  const note = node({ promoExpiredAfter: '2026-12-31' });
  const root = { querySelectorAll: (sel) => (sel === '[data-promo-until]' ? [until] : [note]) };
  applyPromoExpiry(root, '2026-12-31');
  assert.equal(until.removed, false); assert.equal(note.hidden, true);
  applyPromoExpiry(root, '2027-01-01');
  assert.equal(until.removed, true); assert.equal(note.hidden, false);
});


test('hesaplayıcı son günü dahil eder, ertesi gün süresi dolanları sıralamaz', () => {
  const before = comparePromos(23_552, PROMOS, '2026-12-31');
  const after = comparePromos(23_552, PROMOS, '2027-01-01');
  assert.equal(before.length - after.length, 7);
  for (const key of ['albaraka', 'vakifkatilim', 'isbank', 'denizbank']) assert.ok(before.some((row) => row.key === key), key);
  assert.equal(after[0].key, 'qnb');
  assert.ok(!after.some((p) => p.until && p.until < '2027-01-01'));
  assert.deepEqual(comparePromos(23_552, before.filter((p) => p.until), '2027-01-01'), []);
});
