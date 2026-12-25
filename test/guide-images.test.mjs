import assert from 'node:assert/strict';
import { test } from 'node:test';
import conf from '../data/guide-images.json' with { type: 'json' };
import { marketItems } from '../lib/catalog/market.mjs';
import { moreItems } from '../lib/catalog/market-more.mjs';

const get = async (n) => (await import(`../app/medawix/${n}.json/route.js`)).GET().json();
test('صور المراجعة الإضافية تخص نفس الاسم الكامل ولا تكرر كود صورة تانية', async () => {
  const { extra } = await get('market');
  const names = new Set(marketItems.map(m => m.en));
  const used = new Set([...Object.values(conf.market), ...conf.more].map(Number));
  assert.equal(extra.base, conf.base);
  for (const [name, code] of Object.entries(extra.reviewed)) {
    assert.ok(names.has(name) && !conf.market[name], name);
    assert.ok(Number.isSafeInteger(code) && code > 0 && !used.has(code), name);
    used.add(code);
  }
  assert.ok(!extra.reviewed['SIMILAC GOLD 1 MILK 400 GM']); // الصورة المرشحة رقم 2
});
test('صور الدليل: كل اسم وكود موجود فى الدليل، والأكواد أرقام بس', () => {
  const names = new Set(marketItems.map((m) => m.en)), codes = new Set(moreItems.map((m) => m.code));
  assert.ok(Object.keys(conf.market).length > 3500); assert.ok(conf.more.length > 3000);
  for (const [n, c] of Object.entries(conf.market)) { assert.ok(names.has(n), n); assert.ok(Number.isSafeInteger(c) && c > 0, n); }
  for (const c of conf.more) assert.ok(codes.has(String(c)), String(c));
  assert.equal(conf.ours, undefined); // أصنافنا بصورنا بس
});
test('صورة بتركيز أو دوا مختلف مابتظهرش (24/12/2026)', () => {
  const m = conf.market; // الصورة بالتركيز الصح، مش جارتها (31297 = 300 مجم، 23296 = 40/10، 21537 = 30 مجم، 5495 = Diabenor)
  assert.equal(m['DUPIXENT 200 MG 2 PREF. SYRINGE S.C.'], 31296); assert.equal(m['TRIBATENS 20/5/12.5MG 30 F.C. TABS.'], 23294); assert.equal(m['ADWIPRAZOLE 10MG 30 F.C. TAB.'], 21536); assert.equal(m['DIABETO 2 MG 20 TAB.'], undefined);
});
test('الصفوف: الحالة والصورة كل واحدة فى خانتها', async () => {
  const a = await get('market'), b = await get('market-more'), d = await get('data');
  assert.deepEqual(a.img, ['https://quaniny-images.pages.dev/w/', '.webp?v=' + conf.v]);
  a.rows.forEach((r, i) => { assert.equal(r[9] || 0, marketItems[i].status || 0); assert.equal(r[10] || 0, conf.market[marketItems[i].en] || 0); });
  assert.equal(b.rows.filter((r) => r[10]).length, conf.more.length + Object.keys(conf.alt).length);
  assert.ok(b.rows.every((r) => !r[10] || (r[10] === 1 ? /^\d+$/.test(r[9]) : conf.alt[r[9]] === r[10])));
  assert.ok(d.rows.filter((r) => r[11]).length > 3000); assert.ok(d.rows.every((r) => !r[11] || r[11] === `https://quaniny-images.pages.dev/w/o${r[10]}.webp?v=${conf.v}`));
});
test('25/12/2026: الموبايل القديم (من غير Object.hasOwn) بيحمّل السوق، وصورة Vardan الغلط اتشالت', async () => {
  const { readFileSync } = await import('node:fs');
  for (const f of ['drug-guide.js', 'medawix-search.js']) assert.ok(!/Object\.hasOwn\(/.test(readFileSync(new URL('../public/' + f, import.meta.url), 'utf8')), f);
  const { extra } = await get('market');
  assert.equal(extra.reviewed['VARDAN FEMININE WASH 250 ML'], undefined); assert.equal(conf.market['VARDAN FEMININE WASH 250 ML'], undefined);
  const codes = new Set(moreItems.map((m) => String(m.code)));
  for (const [c, n] of Object.entries(conf.alt)) assert.ok(codes.has(c) && Number.isSafeInteger(n) && !conf.more.map(String).includes(c), c);
});
