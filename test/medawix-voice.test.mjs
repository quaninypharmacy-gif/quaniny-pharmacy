// 29/12/2026 البحث بالصوت: اللي المتصفح بيرجّعه كتابةً (أرقام منطوقة وكلام زيادة) لازم يوصل لنفس الصنف والتركيز.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const load = (f) => { const m = { exports: {} }; new Function('module', readFileSync(new URL('../public/' + f, import.meta.url), 'utf8'))(m); return m.exports; };
const V = load('medawix-voice.js'), S = load('medawix-search.js');
const get = async (n) => (await (await import(`../app/medawix/${n}.json/route.js`)).GET()).json();
const [a, b, c] = await Promise.all(['data', 'market', 'market-more'].map(get));
const E = S.create(); let i = 0; const add = (en, ar, ing, st, aliasOnly = false) => E.add({ i: i++, en, ar, ing, st, aliasOnly });
a.rows.forEach((r) => add(r[2], r[1] || r[2], r[3], 0)); b.rows.forEach((r) => add(r[0], r[1], r[2], r[9] || 0, true)); c.rows.forEach((r) => add(r[1], r[0], r[2], 0));

test('الأرقام المنطوقة بتتكتب صح', () => {
  for (const [said, want] of [
    ['كونكور خمسة', 'كونكور 5'], ['أوجمنتين ربعمية سبعة وخمسين', 'أوجمنتين 457'], ['أوجمنتين أربعمائة سبعة و خمسين', 'أوجمنتين 457'],
    ['كونكور اتنين ونص', 'كونكور 2.5'], ['كونكور اتنين و نص', 'كونكور 2.5'], ['أوجمنتين ألف', 'أوجمنتين 1000'], ['أوجمنتين واحد جرام', 'أوجمنتين 1 جرام'],
    ['أوجمنتين جرام', 'أوجمنتين 1 جرام'], ['سيبروفار نص جرام', 'سيبروفار 500 مجم'], ['ليبيتور أربعين', 'ليبيتور 40'], ['ديوفان ميه وستين', 'ديوفان 160'],
    ['إكسفورج عشرة على مية وستين', 'إكسفورج 10/160'], ['زاريلتو خمستاشر', 'زاريلتو 15'], ['أوجمنتين 457', 'أوجمنتين 457'], ['أوجمنتين ٤٥٧', 'أوجمنتين ٤٥٧'],
    ['التروكسين ميه خمسه وعشرين', 'التروكسين 125'], ['بروفين ستميه', 'بروفين 600'], ['كيبرا ألف وخمسمية', 'كيبرا 1500'], ['كونكور 5 مللي جرام', 'كونكور 5 مجم'], ['Concor 5', 'Concor 5']
  ]) assert.equal(V.spoken(said), want, said);
});
test('كل رقم من 1 لـ 1999 بالعامية بيرجع نفس الرقم', () => {
  const U = ' واحد اتنين تلاتة أربعة خمسة ستة سبعة تمانية تسعة عشرة حداشر اتناشر تلتاشر أربعتاشر خمستاشر ستاشر سبعتاشر تمنتاشر تسعتاشر'.split(' '), T = '  عشرين تلاتين أربعين خمسين ستين سبعين تمانين تسعين'.split(' '), H = ' مية ميتين تلتمية ربعمية خمسمية ستمية سبعمية تمنمية تسعمية'.split(' ');
  const under = (n) => n < 20 ? U[n] : n % 10 ? U[n % 10] + ' و' + T[n / 10 | 0] : T[n / 10];
  const words = (n) => [n >= 1000 && 'ألف', H[(n % 1000) / 100 | 0], n % 100 && under(n % 100)].filter(Boolean).join(' و');
  for (let n = 1; n < 2000; n++) for (const w of [words(n), words(n).replace(/ و/g, ' و ')]) assert.equal(V.spoken('كذا ' + w), 'كذا ' + n, w);
});
test('ولا كلمة بتتشال من اللي اتسمع (الصيدلي 29/12: «كيورام جرام» كانت بتتكتب كيورام)', () => {
  for (const [said, want] of [['كيورام جرام', 'كيورام 1 جرام'], ['كيورام غرام', 'كيورام 1 جرام'], ['كيورام واحد غرام', 'كيورام 1 جرام'], ['كيورام 1 غ', 'كيورام 1 جرام'], ['كيورام ١ جرام', 'كيورام ١ جرام'], ['كيورام 625 ملغ', 'كيورام 625 مجم'], ['كونكور خمسة ملي', 'كونكور 5 ملي'], ['عايزك تسجل لي اوجمنتين 1 جرام', 'عايزك تسجل لي اوجمنتين 1 جرام'], ['كونكور خمسة بكام النهارده', 'كونكور 5 بكام النهارده'], ['بانادول', 'بانادول'], ['مية غريب', 'مية غريب'], ['', '']]) {
    assert.equal(V.spoken(said), want, said); if (said) assert.equal(V.resolve([said, said.split(' ')[0]], E).text, want, said);
  }
  for (const x of ['كيورام جرام', 'كيورام غرام']) assert.match(E.search(V.spoken(x)).hits[0].x.en, /^Curam 1 g/);
  assert.match(E.search('كونكور 5 ملي').hits[0]?.x.en || '-', /^Concor 5 mg/);
});
test('أجزاء الكلام بتتجمع من غير تكرار ولا نقص', () => {
  for (const [parts, want] of [[['كيورام', 'كيورام جرام'], 'كيورام جرام'], [['كيورام', ' جرام'], 'كيورام جرام'], [['كيورام جرام', 'كيورام'], 'كيورام جرام'], [['كيورام'], 'كيورام'], [['', ' '], '']]) assert.equal(V.join(parts), want);
});
test('رقمين ورا بعض من غير «و» مابيتجمعوش', () => { assert.equal(V.spoken('ديوفان خمسة عشرين'), 'ديوفان 5 20'); assert.equal(V.spoken('كذا عشرين خمسة'), 'كذا 20 5'); });
test('الاحتمال التاني اقتراح بس، مابيبدّلش اللي اتسمع', () => {
  assert.equal(V.resolve(['كنت كور خمسة', 'كونكور خمسة'], E).text, 'كنت كور 5');
  assert.equal(V.resolve(['كيورام جرام', 'كيورام'], E).text, 'كيورام 1 جرام'); assert.deepEqual(V.resolve([], E), { text: '', found: false, near: [] });
});
test('الكلام المنطوق بيوصل للصنف والتركيز الصح', () => {
  for (const [said, want] of [['كونكور خمسة', /^Concor 5 mg/], ['كونكور اتنين ونص', /^Concor Cor 2\.5/], ['أوجمنتين ربعمية سبعة وخمسين', /^Augmentin 457/], ['أوجمنتين واحد جرام', /^Augmentin 1 g/], ['بانادول إكسترا', /^Panadol Extra/i], ['كتافلام خمسين', /^Cataflam 50/], ['ليبيتور أربعين', /^Lipitor 40/], ['زاريلتو خمستاشر', /^Xarelto 15/i], ['فوناسبير عشرين', /^Vonaspire 20/]])
    assert.match(E.search(V.spoken(said)).hits[0]?.x.en || '-', want, said);
});
test('اسم اتسمع غلط: اقتراح بالنطق والتركيز، ومابيتختارش لوحده', () => {
  const r = V.resolve(['قلبظ 50 1000'], E); assert.equal(r.text, 'قلبظ 50 1000'); assert.equal(r.found, false); assert.deepEqual(r.near, [{ name: 'Galvus', q: 'galvus 50 1000' }]);
  assert.match(E.search(r.near[0].q).hits[0].x.en, /^Galvus Met 50\/1000/);
  const k = V.resolve(['كرام 1 جرام'], E); assert.equal(k.text, 'كرام 1 جرام'); assert.ok(E.search(k.text).hits.slice(0, 3).some((h) => /^Curam 1 g/.test(h.x.en)));
  assert.deepEqual(V.resolve(['كونكور خمسة'], E).near, []); // الاسم الصح مايطلعش جنبه اقتراحات
});
test('ج/ق وب/ف: المقارنة بالاسم العربي، والاسم القصير بالتركيز بس (29/12)', () => {
  const near = (q) => V.resolve([q], E).near.map((x) => x.name);
  for (const [said, want] of [['بورسيقا 10', 'Forxiga'], ['ميفو 0.25', 'Mebo'], ['موفيك 15', 'Mobic'], ['توقيو 300', 'Toujeo']]) { assert.ok(near(said).includes(want), said + ' ← ' + near(said)); }
  assert.ok(!near('ميفو').includes('Mebo')); // قصير من غير تركيز = كل الأسماء القصيرة
  assert.ok(!near('منادول اكسترا').some((n) => /White|Fiona|Fine/.test(n))); // «مناديل» نوع مش اسم
  for (const q of ['بورسيقا 10', 'موفيك 15', 'توقيو 300', 'قلبظ 50 1000', 'منادول اكسترا']) assert.ok(near(q).length <= 4);
});
test('كلام مالوش علاقة: ولا نتيجة ولا اقتراح', () => { const r = V.resolve(['الجو حر النهارده'], E); assert.deepEqual([r.found, r.near], [false, []]); assert.deepEqual(V.resolve(['عايزك تسجل لي اوجمنتين 1 جرام'], E).near, []); });
test('الزرار مخفي لحد ما المتصفح يدعمه، والخصوصية مكتوبة، والملف جوه نسخة الأوفلاين', async () => {
  const page = async (p) => (await import(`../app/medawix/${p}route.js`)).GET().text();
  for (const p of ['', 'calculator/', 'notebook/', 'favorites/']) { const h = await page(p); assert.match(h, /id="mw-mic"[^>]* hidden>/); assert.match(h, /id="mw-heard" role="status" hidden/); assert.match(h, /medawix-voice\.js/); }
  assert.doesNotMatch(await page('about/'), /medawix-voice/); assert.match(await page('privacy/'), /<h2>البحث بالصوت<\/h2>/);
  const src = readFileSync(new URL('../public/medawix-voice.js', import.meta.url), 'utf8');
  assert.match(src, /a\.onclick = function \(e\) \{ e\.stopPropagation\(\)/); // من غيرها الضغط على الاسم المقترح بيقفل النتايج
  assert.doesNotMatch(src, /fetch\(|track\(|localStorage|sendBeacon/); // لا الصوت ولا الكلام بيروحوا لأي مكان من عندنا
});
