// 🆕 26/12/2026 حارس البدايل والمكرر (طلب الصيدلي: «ده كور التطبيق»). لو البدايل نقصت تاني الاختبار بيقع قبل النشر.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { identify, priceSpread } from '../lib/catalog/alternatives.mjs';
import { cleanName, cleanIngredient } from '../lib/catalog/market-clean.mjs';
import { marketItems } from '../lib/catalog/market.mjs';
import { printOf, samePack, sameItem } from '../lib/catalog/same-item.mjs';
import { GET as ours } from '../app/medawix/data.json/route.js';
import { GET as market } from '../app/medawix/market.json/route.js';
import { GET as more } from '../app/medawix/market-more.json/route.js';

const id = (en, ing, price = 100) => identify({ type: 'drug', name_en: cleanName(en), active_ingredient: cleanIngredient(ing), form: '', strength: '', usage: '', price });

// نفس كود الصفحة الحقيقي (addFile/altsOf من public/drug-guide.js)، مش نسخة تانية منه
async function guide() {
  const src = readFileSync(new URL('../public/drug-guide.js', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
  const cut = (from, to) => { const a = src.indexOf(from), b = src.indexOf(to, a); assert.ok(a >= 0 && b > a, from); return src.slice(a, b); };
  const root = {}; vm.runInNewContext(readFileSync(new URL('../public/medawix-search.js', import.meta.url), 'utf8'), { window: root, globalThis: root });
  const [d, m, x] = await Promise.all([ours().json(), market().json(), more().json()]);
  const box = { d, m, x, ENG: root.MwSearch.create(), setTimeout: (f, _t, k) => f(k), Object, out: {} };
  vm.runInNewContext(`var by = {}, received = {}, at = {}, mkDate, mkDate2;
    ${cut('  function altsOf(d, plain)', '  // 26/12/2026 الحساب بالقروش')} ${cut('  function dmy(s)', '  function loadMarket()')} ${cut('  function addFile(name, j, done)', '  function dateOf(d)')}
    var DB = d.rows.map(function (r, i) { return { i: i, slug: r[0], ar: r[1] || r[2], en: r[2], ing: r[3], price: r[4], n: r[5], sensitive: !!(r[7] & 1), care: !!(r[7] & 4), st: 0, img: r[11] || '', ai: r[9] }; });
    DB.forEach(function (o) { o.alts = o.ai.map(function (k) { return DB[k]; }); o.mk = []; ENG.add(o); at[o.slug] = o.i; });
    addFile('market', m, function () {}); addFile('market-more', x, function () {}); out.DB = DB; out.at = at; out.alts = altsOf;
    var res = { addEventListener() {} }, rx = true, MK = 'ready';
    ${cut('  var ST =', '  var ENG =')} ${cut('  function dateOf(d)', '  function rememberFocus(')}
    out.list = resultList;`, box, { timeout: 60000 });
  return { ...box.out, search: (v) => box.ENG.search(v).hits.map((h) => h.x), raw: (v) => box.ENG.search(v).hits };
}
const G = await guide(), find = (en) => G.DB.find((o) => !o.market && o.en === en);

test('أشهر الأدوية: عدد البدايل مايقلّش', () => {
  const min = { 'Adol 500 mg 24 caplet': 10, 'Lipitor 20 mg 28 tab': 15, 'Tavanic 500 mg 5 tab': 30, 'Viagra 100 mg 4 tab': 25, 'Cipralex 10 mg 28 tab': 18, 'Singulair 10 mg 14 tab': 16, 'Plavix 75 mg 28 tab': 18, 'Norvasc 5 mg 10 tab': 8, 'Augmentin 1 g 14 tab': 18, 'Nexium 40 mg 28 tab': 7, 'Cataflam 50 mg 20 tab': 6 };
  for (const [n, k] of Object.entries(min)) { const o = find(n); assert.ok(o, n); assert.ok(G.alts(o).length >= k, n + ' ' + G.alts(o).length); }
  // 28/12 الخامس كان Nerkardou فيلم ذائب. نحرس الأربع عبوات بالاسم بدل حد عددي يشمل شكل مختلف.
  const concor = G.alts(find('Concor 5 mg 30 tab')).map(a => a.en || a.ar);
  for (const name of ['Bistol 5 mg 20 tab', 'Bisolock 5 mg 30 tab', 'Bisocard 5 mg 30 tab', 'Egypro 5 mg 30 tab']) assert.ok(concor.includes(name), name);
  assert.doesNotMatch(concor.join(' '), /Nerkardou|Bisolock D/i);
  const names = G.alts(find('Adol 500 mg 24 caplet')).map((a) => a.en || a.ar).join(' | '); for (const w of ['Panadol Advance', 'Abimol', 'Cetal']) assert.match(names, new RegExp(w));
});
test('أول نتيجة لها معاينة بعد العبوات (tier 0): كلمة caplet شكل مش جزء من الاسم', () => {
  for (const q of ['adol 500', 'أدول 500', 'tavanic 500', 'lipitor 20', 'priligy 60']) { const h = G.raw(q)[0]; assert.equal(h.tier, 0, q); assert.ok(G.alts(h.x).length >= 10, q); }
});
test('السعر الشاذ مايتعرضش كبديل، ومايقفلش المجموعة، وهو نفسه بيعرض البدايل', () => {
  const s = priceSpread([1, 6, 6, 7, 8, 9, 60], 'a|tab|1'); assert.equal(s.block, false); assert.ok(s.odd(1)); assert.ok(!s.odd(60)); assert.ok(s.odd(200)); assert.ok(!s.odd(null));
  assert.equal(priceSpread([1, 10], 'a|tab|1').block, true, 'أقل من 4 أسعار'); assert.equal(priceSpread([1, 6, 7, 8, 90], 'a|inj-vial|1mg/1ml').block, true, 'حقن بالمل من غير حجم'); assert.equal(priceSpread([1, 7], 'a|tab|1').block, false);
  const odd = marketItems.filter((m) => m.odd); assert.ok(odd.length > 5 && odd.length < 80, String(odd.length));
  for (const o of G.DB) if (o.odd) assert.ok(G.alts(o).length, o.ar);
  for (const o of G.DB) if (o.mk && o.mk.length) assert.ok(!o.mk.some((a) => a.odd || a.st || a.old || a.twin), o.ar);
});
test('عدد العلبة: 20*10 = 200، والجرعات المفردة بحجمها كله', () => {
  assert.equal(id('ANALGEX OBLONG 500 MG 20X10 F.C. TABS.', 'DIPYRONE').pack.n, 200); assert.equal(id('RIBOVINAL 200 MG 21 STRIPS X 8 CAPS.', 'RIBAVIRIN').pack.n, 168); assert.equal(id('PREDILONE 5MG 10 TAB. (25 STRIPS PACK)', 'PREDNISOLONE').pack.n, 250);
  assert.equal(id('LACRICARMIN 2MG/0.4ML EYE DROPS 30 X 0.4 ML SDU', 'SODIUM CARBOXYMETHYLCELLULOSE').pack.n, 12); assert.equal(id('X 5 MG 30 F.C. TABS.', 'AMLODIPINE').pack.n, 30);
});
test('«100 000 I.U.» مش صفر، والكابليت قرص', () => {
  assert.equal(id('X 100 000 I.U./ML ORAL SUSP. 30 ML', 'NYSTATIN').key, 'nystatin|oral-liquid|100000iu/ml');
  assert.equal(id('FOR KIDS D3 400 I.U./DROP ORAL DROPS 15 ML', 'VITAMIN D3').key, 'cholecalciferol|oral-drops|400iu/drop', 'D3 400 مش 3400');
  assert.notEqual(id('ANGIKINASE 100 000 I.U. VIAL', 'STREPTOKINASE').key, id('ANGIKINASE 500 000 I.U. VIAL', 'STREPTOKINASE').key);
  for (const m of marketItems) if (m.key) assert.doesNotMatch(m.key, /[|+]0[a-z%]/, m.en);
  assert.equal(id('ADOL 500MG 24 CAPLETS', 'PARACETAMOL').key, 'paracetamol|tab|500000mcg');
});
test('المكرر المؤكد بيظهر مرة واحدة، والبحث بالاسمين والرابط القديم بيوصلوا لنفس الصنف', () => {
  const o = find('Ambezim G 5/5 mg 30 tab'); assert.equal(G.at['x-ambezim-g-30-f-c-tabs'], o.i);
  for (const q of ['ambezim', 'ambezim g 30', 'امبيزيم']) { const h = G.search(q); assert.equal(h.filter((x) => x === o).length, 1, q); assert.ok(!h.some((x) => x.twin), q); }
  assert.equal(G.search('adol 500').filter((x) => /^adol 500/i.test(x.en || x.ar)).length, 1);
  assert.ok(G.DB.filter((x) => x.twin).length > 80); for (const x of G.DB) assert.ok(!G.alts(x).some((a) => a.twin), x.ar);
});
test('أي شك = الاتنين يفضلوا: رقم فى الاسم، عبوة تانية، ممتد، أو سعر مختلف', () => {
  const same = (a, b) => samePack(printOf(a), printOf(b));
  assert.ok(same('AMBEZIM-G 30 F.C. TABS.', 'Ambezim G 5/5 mg 30 tab')); assert.ok(!same('REVI 2 CREAM 50 GM', 'Revi 50 g cream')); assert.ok(!same('BIOTIN PLUS 4 - 30 CAPS.', 'Biotin Plus 30 cap'));
  assert.ok(!same('DOLIPRANE 1 GM 20 TAB', 'Doliprane 1000 mg 15 tab')); assert.ok(!same('X SR 100 MG 30 TAB', 'X 100 mg 30 tab')); assert.ok(!same('X 5 MG 30 TAB', 'X 10 mg 30 tab')); assert.ok(!same('X 30 GM CREAM', 'X 30 g oint'));
  assert.equal(sameItem('AMBEZIM-G 30 F.C. TABS.', 150), null); assert.equal(sameItem('AMBEZIM-G 30 F.C. TABS.', 102, 3), null);
});

test('28/12 كل العبوات تسبق معاينة البدائل، والاسم الإنجليزي أوّل سطر', () => {
  for (const q of ['Prontogest', 'Augmentin', 'أوجمنتين']) {
    const hits = G.raw(q), html = G.list(hits, 1);
    assert.ok(hits.length > 1);
    const [rows, preview] = html.split('<li class="mw-preview">');
    assert.ok(preview && preview.includes(hits[0].x.en), q);
    assert.deepEqual([...rows.matchAll(/data-pick="(\d+)"/g)].map(m => +m[1]), Array.from(hits, h => h.x.i));
    assert.ok(rows.indexOf(hits[0].x.en) < rows.indexOf(hits[0].x.ar), q);
    assert.ok(preview.includes('mw-alts'));
  }
  assert.doesNotMatch(G.list(G.raw('A g m n 457'), 1), /mw-preview/);
  const many = G.list(G.raw('amoxicillin'), 1);
  assert.match(many, /data-next-results/);
  assert.doesNotMatch(many, /mw-preview/);
});
test('وصف الذوبان العربي يمنع دمج الصنف مع الأقراص العادية في الاتجاهين', () => {
  for (const brand of ['Rivabedax', 'Vonogastric', 'Nerkardou', 'Tadanerfi']) {
    const d = G.search(brand).find(x => !x.market && /ذوب|ذائب/.test(x.ar));
    assert.ok(d, brand);
    assert.equal(G.alts(d).length, 0, brand);
    assert.ok(!G.DB.some(x => G.alts(x).includes(d)), brand);
  }
});
