// بحث Medawix: حروف متقطعة، عربي، فرانكو، وأسماء مكتوبة غلط. على بيانات الموقع الحقيقية كلها.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const m = { exports: {} }; new Function('module', readFileSync(new URL('../public/medawix-search.js', import.meta.url), 'utf8'))(m);
const get = async (n) => (await (await import(`../app/medawix/${n}.json/route.js`)).GET()).json();
const [a, b, c] = await Promise.all(['data', 'market', 'market-more'].map(get));
const E = m.exports.create(); let i = 0; const db = [];
const add = (en, ar, ing, price, st, aliasOnly = false) => { const x = { i: i++, en, ar, ing, price, st, aliasOnly }; E.add(x); db.push(x); };
a.rows.forEach((r) => add(r[2], r[1] || r[2], r[3], r[4], 0)); b.rows.forEach((r) => add(r[0], r[1], r[2], r[3], r[9] || 0, true)); c.rows.forEach((r) => add(r[1], r[0], r[2], r[3], 0));
const names = (q) => [...new Set(E.search(q).hits.slice(0, 40).map((h) => h.x.head))];
test('الرقم العربي ملزوق بالاسم أو منفصل', () => {
  assert.deepEqual(names('٥٠٠'), names('500'));
  assert.ok(names('٥٠٠').length);
  for (const q of ['اوجمنتين٤٥٧', 'Augmentin457mg']) {
    assert.match(E.search(q).hits[0].x.en, /^Augmentin 457/);
  }
});
const first = (list) => { for (const [q, want] of list) assert.ok((names(q)[0] || '').startsWith(want), `${q} ← ${names(q).slice(0, 4)}`); };

test('مثال الصيدلي: A g m n 457 = أوجمنتين 457، ومعاه كيورام 457 فى البدايل', () => {
  const r = E.search('A g m n 457'); assert.match(r.hits[0].x.en, /^Augmentin 457/); assert.ok(r.near);
  const alts = a.rows[r.hits[0].x.i][9].map((k) => a.rows[k][2]); assert.ok(alts.some((n) => /^Curam 457/.test(n)), alts.join());
});
test('حروف متقطعة بالإنجليزي والعربي', () => first([['aug t n 1000', 'augmentin'], ['ا ج م ن', 'augmentin'], ['c t f l m', 'cataflam'], ['con r 5', 'concor'], ['c n g s t l', 'congestal'], ['z t r k n 500', 'zithrokan'], ['x r l t 15', 'xarelto'], ['l p t r 40', 'lipitor']]));
test('عربي وفرانكو وغلط فى الكتابة', () => first([['اوجمنتن ٤٥٧', 'augmentin'], ['ogmentin 457', 'augmentin'], ['kataflam', 'cataflam'], ['7ibiotic', 'hibiotic'], ['كونكر', 'concor'], ['جلوكفاج', 'glucophage'], ['زارلتو', 'xarelto'], ['نيكسيوم', 'nexium'], ['galfus', 'galvus']]));
test('المكتوب صح بيطلع زي ما هو من غير جملة «أقرب أسماء»', () => { for (const q of ['Augmentin 457', 'panadol extra', 'أوجمنتين', 'paracetamol', 'alphachymotrypsin', 'amoxicillin']) { const r = E.search(q); assert.ok(r.hits.length, q); assert.equal(r.near, false, q); } });
test('«1 جم» = 1000، والرقم الغلط مابيجيبش تركيز تاني', () => { assert.match(E.search('augmentin 1000').hits[0].x.en, /^Augmentin 1 g/); assert.match(E.search('augmentin 1 gm').hits[0].x.en, /^Augmentin 1 g/); assert.ok(E.search('augmentin 457').hits.every((h) => /457/.test(h.x.tx))); });
test('كلام مالوش معنى مابيطلعش أدوية', () => { for (const q of ['zzzz', 'q', '؟؟']) assert.equal(E.search(q).hits.length, 0, q); assert.equal(E.search('xqzwj').near, true); });
test('السرعة: أي بحث على كل الأصناف', () => { const T = ['a g m n', 'voltarin', 'هيبيوتك', 'pan', 'اوج تين', '4'].map((q) => { E.search(q); const t = performance.now(); E.search(q); return performance.now() - t; }); assert.ok(Math.max(...T) < 700, T.map(Math.round).join()); });
test('بندول بداية اسم بندولين فعلًا، وبانادول اقتراح منفصل',()=>{
 const hits=E.search('بندول').hits;
 assert.match(hits[0].x.ar,/^بندول/);
 assert.equal(hits.find(h=>h.suggestion).x.head,'panadol');
});
test('أول الاسم قبل تشابه النطق والتوفر، بدون ضياع مواد أو تهجئات',()=>{
 for(const q of ['aug','Augm','augmentin','أوجم','اوجم','gment','Augmntin']){
  const r=E.search(q);
  assert.ok(r.hits.length>=5,q);
  assert.ok(r.hits.slice(0,5).every(h=>/^aug/i.test(h.x.en)),q);
  assert.ok(r.hits.every((h,i,a)=>!i||h.tier>=a[i-1].tier));
  assert.equal(r.near,q==='Augmntin',q);
 }
 assert.ok(E.search('amoxicillin').hits.filter(h=>/amoxicillin/i.test(h.x.ing)).length>100);
 assert.equal(E.search('zzzzzzzz').hits.length,0);
 for(const q of ['Au','او'])assert.ok(E.search(q).hits.every(h=>h.tier<8));
});
test('التركيز والوحدة والشكل والعبوة بتتراجع قبل اختيار النتيجة',()=>{
 for(const q of ['Augmentin ۱ g','Augmentin 1000 mg','أوجمنتين ١ جم']) {
  const r=E.search(q).hits; assert.ok(r.length,q);assert.ok(r.every(h=>!h.x.tx.includes('625')));
 }
 assert.match(E.search('أوجمنتين ٤٥٧ mg').hits[0].x.en,/457/);
 assert.match(E.search('Augmentin 625').hits[0].x.en,/625/);
 const e=m.exports.create();
 ['Augmentin 1 g 14 tab','Augmentin 1 ml','Augmentin 1 mg 7 tab','Augmentin 625 mg 10 tab','Augmentin 1 g 7 cap','Augmentin 1 g 14 tab'].forEach((en,i)=>e.add({i,en,slug:i===5?'0':String(i)}));
 assert.deepEqual(e.search('Augmentin 1 g tab').hits.map(h=>h.x.i),[0]);
 assert.deepEqual(e.search('Augmentin 1 mg').hits.map(h=>h.x.i),[2]);
 assert.equal(e.search('Augmentin 62').hits.length,0);
});

test('28/12 Prontogest وAugmentin بكل العبوات قبل اقتراحات التهجئة', () => {
  for (const [q, brand] of [['prontogest', 'Prontogest'], ['برونتوجيست', 'Prontogest'], ['Augmentin', 'Augmentin'], ['أوجمنتين', 'Augmentin']]) {
    const hits = E.search(q).hits;
    assert.equal(hits[0].tier, 0, q);
    assert.ok(hits[0].x.en.startsWith(brand), q);
    assert.ok(hits.filter(h => !h.suggestion && h.x.en.startsWith(brand)).length >= 3, q);
    assert.ok(!hits.some((h, i) => i && hits[i-1].suggestion && !h.suggestion), q);
  }
});
