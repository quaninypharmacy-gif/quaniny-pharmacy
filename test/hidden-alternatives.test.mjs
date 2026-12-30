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
// 🆕 30/12/2026 المراجعة التانية («عدد البدايل قليله مش مريح»)
test('تركيبة بتركيز واحد في السوق: البديل يظهر حتى لو الاسم مش كاتب التركيز', () => {
  assert.equal(mk('COSOPT EYE DROPS 5 ML', 'DORZOLAMIDE+TIMOLOL'), mk('TWINZOL 20/5 MG/ML EYE DROPS 5 ML', 'TIMOLOL+DORZOLAMIDE'));
  assert.equal(mk('TOBRADEX EYE DROPS 5 ML', 'TOBRAMYCIN+DEXAMETHASONE'), mk('X 0.3%/0.1% EYE DROPS 5 ML', 'TOBRAMYCIN+DEXAMETHASONE'));
  assert.ok(mk('DAKTACORT CREAM 15 GM', 'MICONAZOLE+HYDROCORTISONE'));
  assert.equal(mk('X EYE DROPS 5 ML', 'DORZOLAMIDE+LATANOPROST'), null); // مش في القايمة
  assert.equal(mk('X 1% CREAM 15 GM (5%)', 'LIDOCAINE+PRILOCAINE'), null); // رقم غير المعروف = تناقض
  assert.equal(mk('X PLUS 20 TAB', 'PARACETAMOL+CAFFEINE'), null); // ليها أكتر من تركيز
});
test('وحدات وأشكال كانت بتضيع: MIU، I.U.، وحدة بعد كل رقم، ومحاليل بحجمها', async () => {
  const { cleanName } = await import('../lib/catalog/market-clean.mjs'), c = (en, ing) => mk(cleanName(en), ing);
  assert.equal(c('ROVAC 3 M.I.U. 10 F.C.TAB.', 'SPIRAMYCIN'), 'spiramycin|tab|3000000iu');
  assert.equal(c('BERIATE P 250I.U. VIAL', 'BLOOD-COAGULATION FACTOR VIII'), 'blood-coagulation factor viii|inj-vial|250iu');
  assert.equal(c('CLIDIASPASM 5MG/2.5MG 30 F.C. TABS.', 'CHLORDIAZEPOXIDE+CLIDINIUM BROMIDE'), 'chlordiazepoxide+clidinium|tab|2500mcg+5000mcg');
  const g = (n) => c(n, 'GLUCOSE (DEXTROSE)');
  assert.equal(g('GLUCOSE 5% (OTSUKA) I.V. INF. 500 ML (RUBBER CAP)'), g('DEXTROSE 5% (ALLMED) I.V. INF. 500 ML'));
  assert.notEqual(g('GLUCOSE 5% (OTSUKA) I.V. INF. 500 ML'), g('GLUCOSE 5% (OTSUKA) I.V. INF. 250 ML'));
  assert.ok(!/%/.test(c('ZOCILLIN 2 GM / 0.25 GM VIAL', 'PIPERACILLIN+TAZOBACTAM') || '')); // كانت بتتقري 800%
  assert.doesNotMatch(c('DELESTRA RECTAL OINT. 30 GM', 'POLICRESULEN+CINCHOCAINE') || '', /\|supp/);
});
test('«نفس المادة بتركيز أو شكل تاني» منفصلة عن البدايل ومابتكررهاش', async () => {
  const { readFileSync } = await import('node:fs'), m = { exports: {} };
  new Function('module', readFileSync(new URL('../public/drug-guide.js', import.meta.url), 'utf8'))(m); const { familyOf } = m.exports;
  const d = { i: 0, en: 'A 500 mg 20 tab' }, alt = { i: 1, en: 'B 500 mg 20 tab' }, syr = { i: 2, en: 'C 250 mg/5 mL syrup' }, tab = { i: 3, en: 'Z 1 g 10 tab' }, off = { i: 4, en: 'D 1 g 10 tab', st: 3 }, old = { i: 5, en: 'E 1 g 10 tab', old: true };
  assert.deepEqual(familyOf(d, [d, alt, syr, tab, off, old], [alt]).map((x) => x.i), [3, 2]); // نفس الشكل الأول، والملغي والقديم لأ
  const F = await import('../lib/catalog/family.mjs'), { extras } = await import('../lib/catalog/extra.mjs');
  assert.equal(F.oursFamily(by.get(nm(/^Cataflam 50 mg 20 tab/))) >= 0, true);
  assert.ok(!extras.some((x) => x.byBrand && x.ingredient)); // المواد المتكمّلة مابتفتحش صفحات على quaniny.com
});
