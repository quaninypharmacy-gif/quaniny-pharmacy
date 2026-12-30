// 🆕 30/12/2026 «ابحث عن بدائل مستخبية تانية»: كتابة المادة أو الشكل أو التركيز كانت بتفصل نفس الدوا، والمختلف فعلًا لازم يفضل مفصول.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { identify } from '../lib/catalog/alternatives.mjs';
import { items, identOf, alternativesOf } from '../lib/catalog/data.mjs';

const by = new Map(items.map((i) => [i.id, i])), key = (id) => identOf(by.get(id)).key;
const mk = (en, ing, price = 100) => identify({ type: 'drug', name_en: en, active_ingredient: ing, form: '', strength: '', usage: '', price }).key;
const same = (...ids) => { const k = key(ids[0]); assert.ok(k, by.get(ids[0]).name_en); for (const i of ids) assert.equal(key(i), k, `${by.get(ids[0]).name_en} / ${by.get(i).name_en}`); };
const apart = (a, b) => { assert.ok(key(a) && key(b)); assert.notEqual(key(a), key(b), `${by.get(a).name_en} / ${by.get(b).name_en}`); };
const nm = (re) => { const x = items.filter((i) => re.test(i.name_en)); assert.equal(x.length, 1, String(re) + x.length); return x[0].id; };

test('Famotiflux 3 فيال بديل أمبولات فاموتيدين 20 مجم/2 مل', () => {
  assert.match(by.get(3970).name_ar, /3 فيال/);
  const a = alternativesOf(by.get(3970), 99).map((x) => (x.item || x).name_en).join(' | ');
  for (const w of ['Antodine', 'Gastrotidine', 'Famotidine 20 mg 5 amp']) assert.ok(a.includes(w), a);
});
test('اسم الملح أو طريقة الكتابة مايخبيش البديل', () => {
  assert.equal(mk('X 5 MG 30 TABS.', 'BISOPROLOL FUMARATE'), mk('Y 5 MG 30 TABS.', 'Bisoprolol'));
  assert.equal(mk('X 1000 MG 30 TABS.', 'METFORMIN HCL'), mk('Y 1000 MG 30 TABS.', 'Metformin'));
  assert.equal(mk('X 100 MG 12 TABS.', 'SILDENAFIL CITRATE'), mk('Y 100 MG 12 TABS.', 'Sildenafil'));
});
test('أملاح مختلفة فعلًا تفضل مفصولة', () => {
  apart(nm(/^Cataflam 50 mg 20 tab/), nm(/^Voltaren 50 mg 20 tab/));
  apart(nm(/^Divakote ER 500/), nm(/^Depakine Chrono 500/));
  apart(nm(/^Olfen 1% 50 g/), nm(/^Voltaren Emulgel 1% 50 g/));
});
test('مواد فعالة اتصلحت: مابقتش بديل للدوا الغلط', () => {
  same(2760, 2056); assert.match(key(2760), /^levodropropizine\|/);
  assert.match(key(1677), /simvastatin/); assert.match(key(1091), /^torasemide\|/); assert.match(key(631), /^mebeverine\+sulpiride\|/);
  assert.ok(!alternativesOf(by.get(1677), 99).some((x) => /Atoreza|Atrozemb/.test((x.item || x).name_en)));
});
test('بخاخ الأنف مش بديل لبخاخ الصدر حتى لو مكتوب metered', () => {
  assert.match(mk('FLIXONASE 50 MCG/METERED NASAL SPRAY 120 DOSE', 'FLUTICASONE'), /\|nasal-spray\|/);
  assert.match(mk('FLIXOTIDE EVOHALER 50MCG/ACTUATION INHALER', 'FLUTICASONE'), /\|inhal-mdi\|/);
});
test('مراجعة الـ 16 صنف: المادة الحقيقية ظاهرة (مسكن أو مضاد حيوي ماكانش مكتوب)', () => {
  const ing = (id) => by.get(id).active_ingredient;
  for (const [id, re] of [[1181, /Ketoprofen/], [508, /Ibuprofen/], [143, /Ibuprofen/], [330, /Metronidazole \+ Tetracycline/], [1029, /Fluorometholone/], [876, /Methocarbamol/]]) assert.match(ing(id), re);
  assert.doesNotMatch(ing(2934), /Melatonin/); assert.doesNotMatch(ing(1728), /Povidone/);
});
