import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const m = { exports: {} };
new Function('module', readFileSync(new URL('../public/drug-guide.js', import.meta.url), 'utf8'))(m);
const { boxesOf, best } = m.exports;
const L = (boxes, perDay = 0, days = 0) => ({ boxes, perDay, days });

test('عدد العلب من الجرعة والأيام بيتقرّب لفوق', () => {
  const d = { price: 60, n: 20, alts: [] };
  assert.equal(boxesOf(L(3), d), 3);
  assert.equal(boxesOf(L(1, 2, 10), d), 1);
  assert.equal(boxesOf(L(1, 3, 7), d), 2);
  assert.equal(boxesOf(L(1, 0.5, 30), d), 1);
  assert.equal(boxesOf(L(2, 3, 7), { price: 60, n: 0, alts: [] }), 2, 'عبوة مش معروفة ← العلب زي ما كتبها');
});
test('الأوفر = أقل تكلفة لنفس الكمية مش أقل سعر قرص', () => {
  const d = { price: 50, n: 10, alts: [{ price: 120, n: 30 }, { price: 45, n: 10 }] };
  assert.equal(best(L(1), d).cost, 45);          // العلبة الكبيرة قرصها أرخص بس تمنها أعلى
  assert.equal(best(L(1, 1, 30), d).cost, 120);  // 30 قرص: 120 مقابل 135
});
test('علبة أصغر مابتتحسبش توفير وهمي', () => {
  const d = { price: 100, n: 30, alts: [{ price: 40, n: 10 }] };
  assert.equal(best(L(1), d), null);             // محتاج 3 علب = 120
});
test('الأدوية الحساسة مابيتقترحش ليها تبديل', () => {
  assert.equal(best(L(1), { price: 100, n: 30, sensitive: true, alts: [{ price: 10, n: 30 }] }), null);
});
