import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { GET as calc } from '../app/medawix/calculator/route.js';
import { GET as home } from '../app/medawix/route.js';

test('الحاسبة صفحة لوحدها، ومفيش حساب روشتة فى الرئيسية', async () => {
  const c = await calc().text(), h = await home().text();
  assert.match(c, /id="dgrx"/); assert.match(c, /id="dgq"/); assert.match(c, /https:\/\/medawix\.com\/calculator/);
  assert.doesNotMatch(h, /id="dgrx"/);
  for (const page of [c, h]) assert.match(page, /href="\/calculator"/);
  assert.doesNotMatch(c + h, /mw-tools\.css|quaniny|كوانيني/i);
});

test('القايمة فى تخزين التبويب بس، من غير سعر ولا اسم مريض', () => {
  const src = readFileSync('public/medawix.js', 'utf8'), guide = readFileSync('public/drug-guide.js', 'utf8');
  assert.doesNotMatch(guide, /localStorage|sessionStorage/);
  assert.deepEqual([...src.matchAll(/localStorage\.setItem\('(\w+)'/g)].map((m) => m[1]), ['mwFav1']);
  const box = {}, el = { textContent: '', className: '' };
  const window = { addEventListener() {} };
  vm.runInNewContext(src.slice(src.indexOf('/* 25/12/2026 معرّف'), src.indexOf('/* 25/12/2026 المفضلة')), { window, document: { getElementById: () => el }, sessionStorage: { getItem: (k) => box[k] ?? null, setItem: (k, v) => { box[k] = v; }, removeItem: (k) => { delete box[k]; } }, JSON, Array, Number });
  window.mwRx.write([{ slug: 'a', boxes: 2, perDay: 0, days: 0 }]);
  assert.equal(el.textContent, 1); assert.equal(window.mwRx.read()[0].boxes, 2);
  assert.doesNotMatch(guide, /lines\.push\(\{[^}]*price/);
  box.mwRx1 = '[{"slug":"a","boxes":0},{"boxes":1},null]'; assert.equal(window.mwRx.read().length, 0);
  box.mwRx1 = '{خربان'; assert.equal(window.mwRx.read().length, 0);
  window.mwRx.write([]); assert.equal(box.mwRx1, undefined); assert.equal(el.className, 'zero');
});
