// 29/12/2026 فحص التداخلات: اقتباس من النشرة بس، و«مالقيناش» عمرها ما تبقى «آمن».
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const m = { exports: {} }; new Function('module', read('public/medawix-interactions.js'))(m);
const I = m.exports, D = JSON.parse(read('data/medawix-interactions.json'));
const P = Object.fromEntries(Object.entries(D.pairs).map(([k, l]) => [k, l.map(([f, g, q, t]) => [f, g, D.texts[q], t < 0 ? '' : D.texts[t]])]));
const pair = (a, b) => I.check([{ name: 'A', ing: a }, { name: 'B', ing: b }], D);

test('المادة بتتعرف بالملح والاسم التاني والتركيبات، ومابتتلخبطش بمادة شبهها', () => {
  for (const [p, k] of [['metformin hydrochloride', 'metformin'], ['acetaminophen', 'paracetamol'], ['esomeprazole magnesium', 'esomeprazole'], ['acetylsalicylic acid', 'aspirin'], ['hydrochlorothiazide', 'hydrochlorothiazide'], ['chlorothiazide', ''], ['metforminx', ''], ['clavulanic acid', '']]) assert.equal(I.keyOf(p, D), k, p);
  assert.deepEqual(I.parts('Amoxicillin + Clavulanic Acid (as potassium)'), ['amoxicillin', 'clavulanic acid']);
});
test('أزواج معروفة ليها نص، والاتجاهين زي بعض', () => {
  for (const [a, b] of [['Warfarin Sodium', 'Ibuprofen'], ['Clopidogrel', 'Omeprazole'], ['Simvastatin', 'Clarithromycin'], ['Digoxin', 'Amiodarone'], ['Methotrexate', 'Ketoprofen'], ['Spironolactone', 'Perindopril'], ['Warfarin', 'Metronidazole'], ['Amlodipine', 'Simvastatin'], ['Glimepiride', 'Fluconazole'], ['Bisoprolol', 'Salbutamol']]) {
    assert.equal(pair(a, b).found.length, 1, a + b); assert.deepEqual(pair(b, a).found[0].say.length, pair(a, b).found[0].say.length);
  }
});
test('جمل اتراجعت بالعين وماينفعش ترجع', () => {
  for (const k of ['azithromycin|simvastatin', 'atorvastatin|azithromycin', 'levofloxacin|digoxin', 'ezetimibe|simvastatin', 'salbutamol|spironolactone', 'pantoprazole|clopidogrel', 'rosuvastatin|fluconazole', 'amlodipine|valsartan', 'amlodipine|digoxin', 'metformin|empagliflozin']) assert.equal(P[k], undefined, k);
});
test('اللي مالوش نص أو برة القايمة بيتقال صراحة', () => {
  const r = pair('Montelukast Sodium', 'Metformin + Unknownium'); assert.deepEqual(r.found, []); assert.deepEqual(r.none, ['montelukast + metformin']); assert.deepEqual(r.out, ['unknownium']);
  assert.deepEqual(pair('', 'Warfarin').out, ['A']);
});
test('نفس المادة فى صنفين', () => { assert.equal(pair('Paracetamol + Caffeine', 'Paracetamol + Pseudoephedrine').same[0].ing, 'paracetamol'); assert.equal(pair('Paracetamol', 'Ibuprofen').same.length, 0); });
test('كل اقتباس ليه نشرة بتاريخ، والنص طوله معقول ومفيهوش HTML', () => {
  for (const [k, l] of Object.entries(P)) { const [a, b] = k.split('|'); assert.ok(D.keys.includes(a) && D.keys.includes(b)); for (const [from, , t, title] of l) { assert.ok(from === a || from === b); assert.match(D.labels[from][0], /^20\d{6}$/); assert.ok((title + t).length > 25 && t.length < 345, k + t.length); assert.doesNotMatch(t, /<(?!\s?\d)|&#/); } }
});
test('عنوان الجدول بتاع نفس الصف، والغلط مايترجعش (29/12: «Antiretrovirals» كانت فوق جملة وارفارين)', () => {
  const t = (k, from) => P[k].find((x) => x[0] === from); assert.equal(t('warfarin|aspirin', 'warfarin')[3], 'Drugs that Can Increase the Risk of Bleeding');
  assert.equal(t('omeprazole|warfarin', 'omeprazole')[3], ''); assert.match(t('digoxin|amiodarone', 'digoxin')[3], /greater than 50%/); assert.match(t('atorvastatin|digoxin', 'digoxin')[3], /less than 50%/);
  for (const l of Object.values(P)) for (const x of l) { assert.doesNotMatch(x[3], /antiretroviral|contraceptive|gemfibrozil/i); assert.doesNotMatch(x[2], /Recommendations: \d+%/); }
});
test('الشاشة: مفيش كلمة «آمن»، والأسماء مابتتبعتش، و QUANINY_DDI=0 بيخفيها', async () => {
  const src = read('public/medawix-interactions.js').replace(/\/\*[\s\S]*?\*\//, ''); assert.doesNotMatch(src, /آمن|امن /); assert.match(src, /ده مش معناه إنهم مناسبين مع بعض/);
  assert.doesNotMatch(src, /track\(|localStorage|sendBeacon|innerHTML/); assert.equal((src.match(/fetch\(/g) || []).length, 1); assert.match(src, /fetch\('\/medawix\/' \+ name \+ '\.json'\)/);
  assert.doesNotMatch(read('public/medawix-interactions.js'), /quaniny|كواني/i);
  assert.match(await (await import('../app/medawix/calculator/route.js')).GET().text(), /id="mw-ddi"[\s\S]*medawix-interactions\.js/);
  process.env.QUANINY_DDI = '0'; const off = await (await import('../app/medawix/calculator/route.js?off')).GET().text(); delete process.env.QUANINY_DDI; assert.doesNotMatch(off, /mw-ddi|mw-who|medawix-interactions/);
});
// 29/12: من 50 لـ 150 مادة
const has = (a, b) => P[a + '|' + b] || P[b + '|' + a], from = (a, b) => (has(a, b) || []).find((x) => x[0] === a);
test('الـ 100 الجداد: أزواج مايصحش تضيع', () => {
  assert.equal(D.keys.length, 150);
  for (const [a, b] of [['linezolid', 'sertraline'], ['linezolid', 'pseudoephedrine'], ['linezolid', 'tramadol'], ['allopurinol', 'azathioprine'], ['febuxostat', 'azathioprine'], ['valproate', 'lamotrigine'], ['clarithromycin', 'colchicine'], ['verapamil', 'colchicine'], ['ramipril', 'losartan'], ['lithium', 'ibuprofen'], ['lithium', 'furosemide'], ['lithium', 'enalapril'], ['methotrexate', 'sulfamethoxazole'], ['spironolactone', 'trimethoprim'], ['warfarin', 'fluconazole'], ['warfarin', 'metronidazole'], ['warfarin', 'amiodarone'], ['warfarin', 'carbamazepine'], ['cyclosporine', 'simvastatin'], ['itraconazole', 'simvastatin'], ['isotretinoin', 'doxycycline'], ['ciprofloxacin', 'theophylline'], ['levothyroxine', 'omeprazole'], ['clopidogrel', 'repaglinide'], ['verapamil', 'propranolol'], ['rifampicin', 'ethinyl estradiol'], ['tramadol', 'alprazolam'], ['citalopram', 'moxifloxacin'], ['citalopram', 'omeprazole'], ['glibenclamide', 'prednisolone']]) assert.ok(has(a, b), a + ' + ' + b);
});
test('الأسماء التانية للجداد', () => { for (const [p, k] of [['Cefalexin', 'cephalexin'], ['Rifampin', 'rifampicin'], ['Sodium Valproate', 'valproate'], ['Glyburide', 'glibenclamide'], ['Ciclosporin', 'cyclosporine'], ['Aciclovir', 'acyclovir'], ['Ethinylestradiol', 'ethinyl estradiol'], ['Escitalopram Oxalate', 'escitalopram'], ['Levocetirizine Dihydrochloride', 'levocetirizine'], ['Desloratadine', 'desloratadine']]) assert.equal(I.keyOf(p.toLowerCase(), D), k, p); });
test('كلام عن دوا تاني مايتحطش على صنف من نفس المجموعة (مراجعة 29/12 بالعين)', () => {
  assert.doesNotMatch((from('itraconazole', 'amlodipine') || []).join(' '), /contraindicated/i); assert.equal(from('paroxetine', 'moxifloxacin'), undefined); // الممنوع: فيلوديبين، وركايز CYP2D6
  for (const b of ['alprazolam', 'olanzapine', 'pregabalin']) if (from('theophylline', b)) assert.equal(from('theophylline', b)[1], '', b);
  for (const [a, b] of [['colchicine', 'fluconazole'], ['duloxetine', 'levofloxacin'], ['levocetirizine', 'theophylline'], ['vonoprazan', 'amoxicillin'], ['trimethoprim', 'sulfamethoxazole'], ['escitalopram', 'citalopram']]) assert.equal(from(a, b), undefined, a + '>' + b);
  for (const b of ['fluconazole', 'erythromycin']) assert.doesNotMatch((from('ivabradine', b) || []).join(' '), /contraindicated/i, b);
  assert.match(from('warfarin', 'pioglitazone')[2], /Inducers/); assert.doesNotMatch(from('warfarin', 'pioglitazone')[2], /Inhibitors/);
  for (const d of ['rivaroxaban', 'apixaban']) for (const [k, l] of Object.entries(P)) if (k.split('|').includes(d)) for (const x of l) if (x[0] !== d && x[1] === 'anticoagulants') assert.doesNotMatch(x[2], /\bINR\b|prothrombin|coumar/i, k);
});
