import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { marketItems, oursFor } from '../lib/catalog/market.mjs';
import { identOf } from '../lib/catalog/data.mjs';
import { moreItems, moreDate } from '../lib/catalog/market-more.mjs';
import { catalogPrice } from '../lib/api/prices.mjs';

test('أصناف الموزع: اسم وسعر حقيقيين، كود ثابت من غير تكرار، ومفيش عروض ولا وصف منقول', () => {
  assert.ok(moreItems.length > 11000); assert.equal(new Set(moreItems.map((m) => m.code)).size, moreItems.length); assert.match(moreDate, /^\d{4}-\d\d-\d\d$/);
  for (const m of moreItems) { assert.ok(m.ar.length > 2 && m.price > 1, m.code); assert.ok(m.ar.length < 90 && m.en.length < 90, m.ar); assert.doesNotMatch(m.ar + m.en, /خصم|لا يرتجع|<|pharmaoverseas/i, m.ar); }
  assert.deepEqual(JSON.parse(readFileSync(new URL('../data/market-more.json', import.meta.url))).fields, ['code', 'ar', 'en', 'ingredient', 'price', 'medicine']);
});
test('البديل بنفس المفتاح بس، والمش دوا أو اللي من غير مادة مالوش بديل، والسعر الشاذ متشال (26/12/2026: القياس على نص المجموعة، alternatives-core)', () => {
  let n = 0;
  for (const m of moreItems) { if (!m.medicine || !m.ingredient) assert.equal(m.key, null, m.en); for (const it of oursFor(m)) { n++; const d = identOf(it); assert.equal(d.key, m.key); if (d.unitPrice) assert.ok(Math.max(d.unitPrice, m.unitPrice) / Math.min(d.unitPrice, m.unitPrice) <= 60, m.en); } }
  assert.ok(n > 300, String(n));
});
test('سعر الموزع القديم مش معروض', () => { const b = moreItems.find((m) => /^BISOLOCK 10MG 20/.test(m.en)); assert.ok(b.old); const n = moreItems.filter((m) => m.old).length; assert.ok(n > 10 && n < 120, String(n)); assert.ok(moreItems.every((m) => !m.ar.startsWith('%'))); });
test('مش بتتطلب من /api/order، وأرقام المجموعات واحدة فى الملفين', async () => {
  for (const m of moreItems.slice(0, 500)) assert.equal(catalogPrice(`s-${m.code}`), null);
  const a = await (await import('../app/medawix/market.json/route.js')).GET().json(), r = (await import('../app/medawix/market-more.json/route.js')).GET(), b = await r.json();
  assert.equal(r.headers.get('x-robots-tag'), 'noindex'); assert.equal(b.rows.length, moreItems.length);
  const key = new Map(a.rows.map((x, i) => [x[7], marketItems[i].key]).filter((x) => x[0] >= 0)); let same = 0;
  b.rows.forEach((x, i) => { if (key.has(x[7])) { same++; assert.equal(key.get(x[7]), moreItems[i].key); } }); assert.ok(same > 100, String(same));
});
test('مركّب مش بيتحط مع المفرد: Bisolock D (فيه مدر) مالوش مجموعة بيسوبرولول، والمادة المنقولة من اسم ناقص اتشالت', () => { // 🩹 23/12/2026
  for (const c of ['61962', '36094', '21317', '42865', '896', '1734', '47127', '27621']) { const m = moreItems.find((x) => x.code === c); assert.equal(m.ingredient, '', m.en); assert.equal(m.key, null, m.en); }
  for (const m of moreItems) if (m.key && !/[+&,]/.test(m.ingredient)) assert.doesNotMatch(m.en, /(?<![a-z.])(d|h|co|hct|comp)(?![a-z.])\s*\d+(\.\d+)?\s*(mg)?\s*[-\/]\s*\d/i, m.en);
});
test('أصناف الموزع التاني (كود i): العربي بنفس أرقام الإنجليزي، ومفيش أكواد مناقصات ولا أسعار شراء', () => { // 🆕 23/12/2026
  const L = moreItems.filter((m) => m.code.startsWith('i')); assert.ok(L.length > 1500, String(L.length));
  for (const m of L) { assert.match(m.code, /^i\d+$/); assert.doesNotMatch(m.en, /^TN\b|booth|pharmacyPrice/i, m.en); if (/\d\.\d/.test(m.en) && /5\.228|100\/150/.test(m.ar)) assert.fail(m.ar); }
  const aug = L.find((m) => /^AUGMENTIN 228\.5/.test(m.en)); if (aug) assert.match(aug.ar, /228\.5/);
  assert.ok(!L.some((m) => /^HI BIOTIC/.test(m.en)), 'موجود باسم Hibiotic');
});
test('كوزمتكس ومستلزمات (كود k): سعر مستهلك بس، ومفيش مورد ولا كوانيني ولا دوا', () => { // 🆕 26/12/2026
  const L = moreItems.filter((m) => m.code.startsWith('k')); assert.ok(L.length > 3000 && L.length < 4500, String(L.length));
  const names = new Set(moreItems.filter((m) => !m.code.startsWith('k')).map((m) => m.ar.replace(/\s/g, '')));
  for (const m of L) {
    assert.match(m.code, /^k\d+$/); assert.equal(m.medicine, 0, m.ar); assert.equal(m.key, null, m.ar); assert.equal(m.ingredient, '', m.ar);
    assert.doesNotMatch(m.ar, /كوانين|quaniny|[أا]ورينت ميد|مخزن|أوريجينال قها|قليوب|جمهور|غير مسعر|شكل جديد|(?<!(^| )عل)ى( |$)/i, m.ar);
    assert.doesNotMatch(m.ar, /(^| )[ء-ي] [ء-ي] [ء-ي]( |$)/, m.ar); assert.ok(!names.has(m.ar.replace(/\s/g, '')), m.ar);
  }
  for (const w of ['بامبرز', 'أوبال', 'زولا', 'جيليت', 'فوكس']) assert.ok(L.some((m) => m.ar.includes(w)), w);
});
