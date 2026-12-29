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
test('الملف: أقراص وكبسولات وأمبولات ولبوس بس، وبيتقسم بالظبط، ومفيش حقل زيادة', () => {
  const s = rows.filter((r) => r[12]); assert.ok(s.length > 1000, s.length); assert.ok(rows.every((r) => r.length === 13));
  for (const r of s) {
    if (/^(أمبول|فيال)$/.test(r[6])) { assert.equal(r[5], r[12], r[2]); assert.ok(r[5] <= 60, r[2]); continue; } // القطعة = أمبول واحد
    if (r[6] === 'لبوسة') { const k = r[5] / r[12]; assert.ok(Number.isInteger(k) && k >= 3 && k <= 6, r[2]); continue; } // شريط لبوس
    assert.match(r[6], /^(قرص|كبسولة)$/); assert.equal(r[5] % r[12], 0, r[2]); assert.ok(r[5] / r[12] >= 4 && r[5] / r[12] <= 30, r[2]);
  }
  const f = JSON.parse(readFileSync('data/strips.json', 'utf8')); assert.deepEqual(Object.keys(f), ['at', 'strips']); assert.ok(Object.values(f.strips).every(Number.isInteger));
});
// 🆕 29/12/2026 طلب الصيدلي: علب الاستنشاق 20 أمبول كانت بتبان بسعر العلبة بس
test('أمبولات الاستنشاق متقسمة بالأمبول', () => {
  const list = rows.filter((r) => /^(pulmicort|atrovent|lungocort|lungotropium|pulmiside|swabivent|budexan|asmatropim)/i.test(r[2])); assert.equal(list.length, 13);
  for (const r of list) { assert.equal(r[5], 20, r[2]); assert.equal(r[6], 'أمبول', r[2]); assert.equal(r[12], 20, r[2]); }
  const d = { price: 586, n: 20, strips: 20, alts: [] };
  assert.equal(costOf(L(1, 1), d), 29.3); assert.equal(costOf(L(20, 1), d), 586); assert.equal(boxesOf(L(1, 1, 2, 5), d), 10); assert.equal(boxesOf(L(1, 0, 2, 5), d), 1);
});
test('اللبوس بالشريط زي السيستم، وأعداد الصيدلي للأمبولات المتضاربة', () => {
  const by = (id) => rows.find((r) => r[10] === id);
  assert.deepEqual([2895, 1117, 689, 2274].map((i) => [by(i)[5], by(i)[12]]), [[10, 2], [8, 2], [12, 2], [30, 6]]);
  assert.equal(by(6)[5], 5); assert.equal(by(6)[12], 0); assert.equal(by(3997)[5], 5); // علبة شريط واحد
  for (const [i, n] of [[2990, 8], [3053, 6], [3970, 3], [4009, 3]]) { assert.equal(by(i)[5], n); assert.equal(by(i)[12], n); } // كلام الصيدلي 29/12
  assert.equal(costOf(L(1, 1), { price: 54, n: 10, strips: 2, alts: [] }), 27);
});
test('المشاركة بالأمبول', () => {
  const row = { ar: 'بولميكورت', en: '', strip: true, part: 'أمبول', price: 29.3, date: '2026-12-29', days: 0 }, t = (n) => share.text({ rows: [{ ...row, boxes: n, sum: 29.3 * n }], total: 29.3 * n, out: [], month: false });
  assert.match(t(1), /أمبول واحد = 29.3 جنيه/); assert.match(t(2), /أمبولين/); assert.match(t(5), /5 أمبولات/); assert.match(t(12), /12 أمبول ×/); assert.doesNotMatch(t(5), /شرايط|شريط/);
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
