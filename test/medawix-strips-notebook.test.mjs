// 🆕 26/12/2026 سعر الشريط وكشكول النواقص
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const load = (f) => { const m = { exports: {} }; new Function('module', readFileSync(new URL('../public/' + f, import.meta.url), 'utf8'))(m); return m.exports; };
const { boxesOf, costOf, best } = load('drug-guide.js'), { clean, text } = load('medawix-notebook.js'), share = load('medawix-share.js');
const rows = (await (await (await import('../app/medawix/data.json/route.js')).GET()).json()).rows;
const L = (boxes, s, perDay = 0, days = 0) => ({ boxes, perDay, days, ...(s ? { s: 1 } : {}) });

test('سعر الشريط: Augmentin 1 جم علبة 210 = شريطين، الشريط 105', () => {
  const r = rows.find((x) => x[2] === 'Augmentin 1 g 14 tab'); assert.equal(r[12], 2); assert.equal(r[4] / r[12], r[4] / 2);
  const d = { price: 210, n: 14, strips: 2, alts: [] };
  assert.equal(costOf(L(1, 1), d), 105); assert.equal(costOf(L(3, 1), d), 315); assert.equal(costOf(L(1), d), 210);
  assert.equal(boxesOf(L(1, 1, 2, 5), d), 2); assert.equal(boxesOf(L(1, 1, 1, 7), d), 1); assert.equal(boxesOf(L(1, 0, 1, 7), d), 1);
  assert.equal(costOf(L(2, 1), { price: 100, n: 30, strips: 3, alts: [] }), 66.67);
});
test('عدد شرايط مش مؤكد ← الحساب بالعلبة مهما كان الاختيار', () => { assert.equal(costOf(L(1, 1), { price: 210, n: 14, strips: 0, alts: [] }), 210); });
test('الأوفر بالشريط بيتقارن بشريط بس، ولنفس الكمية', () => {
  const alts = [{ price: 60, n: 14, strips: 0 }, { price: 80, n: 14, strips: 2 }], d = { price: 210, n: 14, strips: 2, alts };
  assert.equal(best(L(1, 1), d).cost, 40); assert.equal(best(L(1), d).cost, 60);
});
test('الملف: أقراص وكبسولات بس، وبيتقسم بالظبط، ومفيش حقل زيادة', () => {
  const s = rows.filter((r) => r[12]); assert.ok(s.length > 1000, s.length); assert.ok(rows.every((r) => r.length === 13));
  for (const r of s) { assert.match(r[6], /^(قرص|كبسولة)$/); assert.equal(r[5] % r[12], 0, r[2]); assert.ok(r[5] / r[12] >= 4 && r[5] / r[12] <= 30, r[2]); }
  const f = JSON.parse(readFileSync('data/strips.json', 'utf8')); assert.deepEqual(Object.keys(f), ['at', 'strips']); assert.ok(Object.values(f.strips).every(Number.isInteger));
});
test('المشاركة بالشريط', () => {
  const t = share.text({ rows: [{ ar: 'أوجمنتين', en: '', boxes: 1, strip: true, price: 105, sum: 105, date: '2026-12-26', days: 0 }], total: 105, out: [], month: false });
  assert.match(t, /شريط واحد = 105 جنيه/); assert.match(t, /بعلب أو شرايط كاملة/);
});
test('الكشكول: بيانات تالفة مابتوقعهوش، ومفيش تكرار', () => {
  for (const x of [null, '', '{', '{}', '[null,1,"a"]']) assert.deepEqual(clean(x), []);
  assert.deepEqual(clean(JSON.stringify([{ slug: 'a-1', q: 2 }, { slug: 'a-1', q: 5 }, { slug: '<b>', q: 1 }, { slug: 'b', q: 0 }, { t: ' شاش ', q: 3 }, { t: ' ', q: 1 }, { slug: 'c', q: 1.5 }]))
    , [{ slug: 'a-1', q: 2 }, { t: 'شاش', q: 3 }]);
});
test('رسالة الطلبية: الأسماء والأعداد بس', () => {
  const t = text([{ name: 'Augmentin 1 g 14 tab', q: 3 }, { name: 'شاش 10 سم', q: 12 }], new Date(2026, 11, 26));
  assert.equal(t, '*طلبية نواقص* 26/12/2026\n\n1. Augmentin 1 g 14 tab × 3\n2. شاش 10 سم × 12\n\nعدد الأصناف: 2\nmedawix.com/notebook');
});
test('الكشكول مابيبعتش حاجة غير لواتساب بضغطة، والصفحة محايدة', async () => {
  const s = readFileSync('public/medawix-notebook.js', 'utf8'); assert.doesNotMatch(s, /fetch\(|XMLHttp|sendBeacon|track\(/); assert.equal((s.match(/https:\/\/wa\.me/g) || []).length, 1);
  const h = await (await (await import('../app/medawix/notebook/route.js')).GET()).text(); assert.match(h, /id="dgnote"/); assert.doesNotMatch(h, /quaniny|كوانيني/i);
});
