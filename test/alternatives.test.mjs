// 23/12/2026 قواعد البدائل: نفس المادة + التركيز + الشكل، والناقص أو المتناقض = مفيش بديل
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { items, alternativesOf, identOf, suspectGroups } from '../lib/catalog/data.mjs';
import { identify } from '../lib/catalog/alternatives.mjs';
const it = (name_en, active_ingredient, form, strength, price = 10) => ({ type: 'drug', name_en, active_ingredient, form, strength, price });
const key = (...a) => identify(it(...a)).key;

test('كل بديل ليه نفس المفتاح، والعلاقة فى الاتجاهين', () => {
  for (const x of items) for (const a of alternativesOf(x, 999)) {
    assert.equal(identOf(a).key, identOf(x).key);
    assert.ok(alternativesOf(a, 999).includes(x), `${x.name_en} <-> ${a.name_en}`);
  }
});
test('الشكل: كريم ≠ مرهم ≠ كريم مهبلي، وقرص عادي ≠ ممتد، وقرص ≠ كبسولة', () => {
  const s = new Set([key('X 2% 15 g cream', 'Miconazole', 'Cream', '2%'), key('Gyno X 2% 40 g cream', 'Miconazole', 'Vaginal cream', '2%'), key('X 2% 15 g oint', 'Miconazole', 'Oint', '2%')]);
  assert.equal(s.size, 3);
  assert.notEqual(key('A 500 mg 30 tab', 'Metformin', 'Tab', '500MG'), key('A XR 500 mg 30 tab', 'Metformin', 'Tab', '500MG'));
  assert.notEqual(key('A 200 mg 30 tab', 'Valproate', 'Tab', '200MG'), key('A Chrono 200 mg 30 tab', 'Valproate', 'Tab', '200MG'));
  assert.notEqual(key('A 40 mg 14 tab', 'Esomeprazole', 'Tab', '40MG'), key('A 40 mg 14 cap', 'Esomeprazole', 'Cap', '40MG'));
});
test('حجم العبوة مش تركيز، والمتناقض مالوش بديل', () => {
  assert.equal(key('X 120 mL syrup', 'Thyme', 'Syrup', '120ML'), null);
  assert.equal(key('X 50 g cream', 'Diclofenac', 'Cream', '50G'), null);
  assert.equal(key('X 7.5 mg 28 tab', 'Ivabradine', 'Tab', '5MG'), null);
  assert.equal(key('X 0.1% drops', 'Diclofenac', 'drop', '0.1%'), null, 'نقط من غير مكان');
});
test('التركيبات: كل المواد لازم، والترتيب الملتبس مرفوض', () => {
  assert.equal(key('Amaglust 30/2 mg 30 tab', 'Glimepiride + Pioglitazone', 'Tab', '30MG'), 'glimepiride+pioglitazone|tab|2000mcg+30000mcg');
  assert.equal(key('X 5/10 mg 30 tab', 'Bisoprolol + Amlodipine', 'Tab', '5/10 mg'), null);
  assert.ok(key('X 5/5 mg 30 tab', 'Bisoprolol + Amlodipine', 'Tab', '5/5 mg'));
});
test('نفس التركيز بكتابتين، والعربي زي الإنجليزي', () => {
  assert.equal(key('X 2.5 mg/5 mL 100 mL syrup', 'Desloratadine', 'Syrup', '2.5 mg/5 mL'), key('Y 0.5 mg/mL 60 mL syrup', 'ديسلوراتادين', 'syrup', '0.5 mg/mL'));
  assert.equal(key('X 5.000 I.U. 30 cap', 'Cholecalciferol', 'cap', ''), key('X 5,000 IU 30 cap', 'Vitamin D3', 'cap', '5000 IU'));
});
test('سعر الوحدة من عدد العبوة', () => {
  assert.equal(identify(it('X 500 mg, 30 film-coated tablets', 'Metformin', 'Tab', '500MG', 60)).unitPrice, 2);
  assert.equal(identify(it('X 100 mg/5 mL 60 mL susp', 'Nitazoxanide', 'Susp', '100 mg/5 mL', 30)).unitPrice, 0.5);
  assert.equal(identify(it('X 500 mg tab', 'Metformin', 'Tab', '500MG', 60)).unitPrice, null);
});
test('المجموعات المشكوك فيها مش معروضة', () => { for (const [, g] of suspectGroups) for (const x of g) assert.deepEqual(alternativesOf(x), []); });
