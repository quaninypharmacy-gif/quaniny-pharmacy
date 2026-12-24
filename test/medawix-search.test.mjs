// بحث Medawix: حروف متقطعة، عربي، فرانكو، وأسماء مكتوبة غلط. على بيانات الموقع الحقيقية كلها.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const m = { exports: {} }; new Function('module', readFileSync(new URL('../public/medawix-search.js', import.meta.url), 'utf8'))(m);
const get = async (n) => (await (await import(`../app/medawix/${n}.json/route.js`)).GET()).json();
const [a, b, c] = await Promise.all(['data', 'market', 'market-more'].map(get));
const E = m.exports.create(); let i = 0; const db = [];
const add = (en, ar, ing, price, st) => { const x = { i: i++, en, ar, ing, price, st }; E.add(x); db.push(x); };
a.rows.forEach((r) => add(r[2], r[1] || r[2], r[3], r[4], 0)); b.rows.forEach((r) => add(r[0], r[1], r[2], r[3], r[9] || 0)); c.rows.forEach((r) => add(r[1], r[0], r[2], r[3], 0));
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
test('عربي وفرانكو وغلط فى الكتابة', () => first([['اوجمنتن ٤٥٧', 'augmentin'], ['ogmentin 457', 'augmentin'], ['kataflam', 'cataflam'], ['7ibiotic', 'hibiotic'], ['بندول', 'panadol'], ['كونكر', 'concor'], ['جلوكفاج', 'glucophage'], ['زارلتو', 'xarelto'], ['نيكسيوم', 'nexium'], ['galfus', 'galvus']]));
test('المكتوب صح بيطلع زي ما هو من غير جملة «أقرب أسماء»', () => { for (const q of ['Augmentin 457', 'panadol extra', 'أوجمنتين', 'paracetamol', 'alphachymotrypsin', 'amoxicillin']) { const r = E.search(q); assert.ok(r.hits.length, q); assert.equal(r.near, false, q); } });
test('«1 جم» = 1000، والرقم الغلط مابيجيبش تركيز تاني', () => { assert.match(E.search('augmentin 1000').hits[0].x.en, /^Augmentin 1 g/); assert.match(E.search('augmentin 1 gm').hits[0].x.en, /^Augmentin 1 g/); assert.ok(E.search('augmentin 457').hits.every((h) => /457/.test(h.x.tx))); });
test('كلام مالوش معنى مابيطلعش أدوية', () => { for (const q of ['zzzz', 'q', '؟؟']) assert.equal(E.search(q).hits.length, 0, q); assert.equal(E.search('xqzwj').near, true); });
test('السرعة: أي بحث على كل الأصناف', () => { const T = ['a g m n', 'voltarin', 'هيبيوتك', 'pan', 'اوج تين', '4'].map((q) => { E.search(q); const t = performance.now(); E.search(q); return performance.now() - t; }); assert.ok(Math.max(...T) < 700, T.map(Math.round).join()); });
