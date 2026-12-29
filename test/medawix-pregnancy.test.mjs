// 29/12/2026 الحمل والرضاعة: كلام النشرة بالحرف، ومفيش «آمن» ولا حرف A/B/C، والتحذير الصريح مايضيعش.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const m = { exports: {} }; new Function('module', read('public/medawix-interactions.js'))(m);
const I = m.exports, D = JSON.parse(read('data/medawix-pregnancy.json'));
const W = (k) => Object.keys(D.items).filter((x) => D.items[x][k]?.warn);

test('التحذير الصريح فى النشرة بيطلع فوق، ومحدش يضيع', () => {
  for (const k of ['warfarin', 'methotrexate', 'perindopril', 'valsartan', 'olmesartan', 'simvastatin', 'atorvastatin', 'rosuvastatin', 'ibuprofen', 'diclofenac', 'ketoprofen', 'fluconazole', 'aspirin', 'spironolactone', 'clarithromycin', 'carbamazepine', 'empagliflozin', 'amiodarone']) assert.ok(W('p').includes(k), k);
  for (const k of ['methotrexate', 'amiodarone', 'ciprofloxacin', 'levofloxacin', 'pregabalin', 'simvastatin', 'ezetimibe']) assert.ok(W('l').includes(k), k);
  for (const k of ['levofloxacin', 'quetiapine', 'paracetamol']) assert.ok(!W('p').includes(k), k); // جملة عن الفيران مش تحذير للحامل
});
test('الاستثناء والمدة جنب التحذير، والجملة ليها أولها', () => {
  assert.match(D.items.warfarin.p.q, /except in pregnant women with mechanical heart valves/); assert.match(D.items.ibuprofen.p.q, /20 and 30 weeks/);
  for (const x of Object.values(D.items)) for (const k of ['p', 'l']) if (x[k]) assert.doesNotMatch(x[k].q, /^(because of these|therefore|alternatively)/i);
});
test('مفيش حرف فئة ولا عنوان ولا خانة غلط', () => {
  for (const [n, x] of Object.entries(D.items)) { assert.match(x.d, /^20\d{6}$/); for (const k of ['p', 'l']) if (x[k]) { assert.doesNotMatch(x[k].q + x[k].more, /Pregnancy Category|Risk Summary|<\/?[a-z]+[ >]|background risk|Pediatric Use|Geriatric|infants less than/i, n); assert.match(x[k].q, k === 'p' ? /pregnan|f(o)?et(al|us)|teratogenic|birth defects|prenatal|delivery/i : /milk|breast|nursing|lactat/i, n + k); } }
});
test('النصيحة العملية ظاهرة على طول، مش تحت «باقي الكلام» (ميترونيدازول 29/12)', () => {
  assert.match(D.items.metronidazole.l.q, /pump and discard/i); assert.match(D.items.metronidazole.l.q, /48 hours/); assert.match(D.items.fluconazole.l.q, /Caution should be exercised/); assert.match(D.items.glimepiride.p.q, /two weeks before expected delivery/);
  for (const [n, x] of Object.entries(D.items)) for (const k of ['p', 'l']) if (x[k]?.more) assert.doesNotMatch(x[k].more, /\bcaution\b|not recommended|contraindicated|pump/i, n + k);
});
test('الروشتة: تحذير، وباقي، ومالقيناش، ومن غير تكرار', () => {
  const l = [{ name: 'A', ing: 'Warfarin Sodium' }, { name: 'B', ing: 'Paracetamol + Caffeine' }, { name: 'C', ing: 'Paracetamol' }, { name: 'D', ing: 'Etoricoxib' }, { name: 'E', ing: '' }], r = I.about(l, D, 'p');
  assert.deepEqual(r.warn.map((x) => x.key), ['warfarin']); assert.deepEqual(r.rest.map((x) => x.key), ['paracetamol']); assert.deepEqual(r.out, ['caffeine', 'etoricoxib', 'E']);
});
test('الاختيار مابيتحفظش، والزراير موجودة', async () => { assert.doesNotMatch(read('public/medawix-interactions.js'), /localStorage|sessionStorage|track\(|location\.|cookie/); assert.match(await (await import('../app/medawix/calculator/route.js')).GET().text(), /mw-who/); });
test('الـ 100 الجداد: التحذير الصريح باين، والسكوت مش تحذير (29/12)', () => {
  assert.ok(Object.keys(D.items).length >= 144);
  for (const k of ['ramipril', 'captopril', 'enalapril', 'lisinopril', 'losartan', 'candesartan', 'irbesartan', 'telmisartan', 'valproate', 'topiramate', 'phenytoin', 'isotretinoin', 'lithium', 'doxycycline', 'azathioprine', 'atenolol', 'paroxetine', 'apixaban', 'meloxicam', 'celecoxib', 'piroxicam', 'alendronate', 'ethinyl estradiol']) assert.ok(W('p').includes(k), k);
  for (const k of ['isotretinoin', 'lithium', 'allopurinol', 'ramipril', 'lisinopril', 'enalapril', 'dapagliflozin', 'apixaban', 'tramadol', 'tinidazole', 'alprazolam', 'cilostazol', 'doxycycline', 'ethinyl estradiol']) assert.ok(W('l').includes(k), k);
  for (const k of ['digoxin', 'rivaroxaban', 'duloxetine', 'cephalexin', 'levothyroxine', 'ursodeoxycholic acid', 'famotidine']) assert.ok(!W('p').includes(k), k);
  for (const k of ['cyclosporine', 'levothyroxine', 'cephalexin', 'famotidine']) assert.ok(!W('l').includes(k), k);
  for (const k of ['valproate', 'aspirin', 'diphenhydramine']) assert.ok(D.items[k].l, k); assert.match(D.items.valproate.l.q, /excreted in human milk/);
  for (const [k, re] of [['warfarin', /bruising or bleeding/], ['valproate', /liver damage including jaundice/], ['glimepiride', /signs of hypoglycemia/], ['escitalopram', /should be monitored/], ['tinidazole', /pump and discard/], ['lamotrigine', /closely monitored/]]) assert.match(D.items[k].l.q, re, k);
  assert.match(D.items.isotretinoin.p.q, /contraindicated during pregnancy/); assert.match(D.items.apixaban.p.q, /Not recommended/); assert.match(D.items.valproate.p.q, /contraindicated/); assert.doesNotMatch(D.items.dexamethasone.p.q, /myeloma/i);
});
