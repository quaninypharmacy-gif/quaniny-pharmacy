// 30/12/2026 بلاغ الصيدلي: Pulmicort وLungocort وBudexan وLungotropium وAtrovent مش ظاهرين بدايل لبعض
import test from 'node:test';
import assert from 'node:assert/strict';
import { items, identOf, alternativesOf } from '../lib/catalog/data.mjs';
import { formKey } from '../lib/catalog/alternatives.mjs';
import { marketItems } from '../lib/catalog/market.mjs';
const it = (id) => items.find((x) => x.id === id), alts = (id) => alternativesOf(it(id), 99).map((x) => x.id).sort((a, b) => a - b);
test('البديل بكمية المادة فى الأمبول مش بالرقم المكتوب على العلبة', () => {
  assert.deepEqual(alts(2297), [391, 1710]);   // Pulmicort 0.25 مجم/مل × 2 مل = 0.5 مجم = Budexan 0.5 وLungocort 0.5
  assert.deepEqual(alts(2298), [1711, 4294]);  // Pulmicort 0.5 مجم/مل × 2 مل = 1 مجم = Lungocort 1 وPulmiside 1، ومش Budexan 0.5
  assert.ok(!alts(2298).includes(1710) && !alts(2298).includes(391));
  assert.deepEqual(alts(210), [181, 1713]); assert.deepEqual(alts(209), [1712]);
  assert.deepEqual(marketItems.filter((m) => m.key === identOf(it(2298)).key).map((m) => m.en.split(' ')[0]).sort(), ['BUDELIZER', 'BUDEXAN', 'SONIDAIR']);
});
test('اسم بيبدأ بـ Neb مش جلسة استنشاق', () => {
  assert.equal(formKey({ name_en: 'Nebilet 5 mg 14 tab', form: '' }), 'tab'); assert.equal(formKey({ name_en: 'NEBCIN 80MG/2ML INJ.', form: '' }), 'inj-amp');
  assert.equal(formKey({ name_en: 'ASMATROPIM 500MCG/2ML 20 NEBULIZER VIAL SOLN.', form: '' }), 'nebulizer'); assert.equal(formKey({ name_en: 'X 30 X 0.4 ML SDU eye drops', form: '' }), 'eye-drops');
});
test('Pulmicort: كمية الأمبول فى الشرح مش فى الاسم، عشان البحث بـ 0.5 مايجيبش 0.25', () => {
  assert.doesNotMatch(it(2297).name_en + it(2297).name_ar, /(?<!\d)0\.5/); assert.match(it(2297).usage, /0\.5 مجم/); assert.match(it(2298).usage, /فيه 1 مجم/);
});
