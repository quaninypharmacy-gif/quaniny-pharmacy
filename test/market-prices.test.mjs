// 25/12/2026 أسعار السوق الأحدث (data/market-prices.json): نفس السعر والتاريخ فى Medawix وكوانيني وحساب الطلب
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { marketItems, priceDate, freshDate } from '../lib/catalog/market.mjs';
import { extras } from '../lib/catalog/extra.mjs';
import { extraPage } from '../lib/catalog/extra-page.mjs';
import { catalogPrice } from '../lib/api/prices.mjs';
import { marketId } from '../lib/catalog/market-clean.mjs';
import { GET } from '../app/medawix/market.json/route.js';

const { prices, date } = JSON.parse(readFileSync(new URL('../data/market-prices.json', import.meta.url)));
const names = Object.keys(prices);
test('كل سعر جديد لصنف موجود، ومطبّق بتاريخه فى كل مكان', async () => {
  assert.ok(names.length >= 178); assert.ok(date > priceDate); assert.equal(freshDate, date);
  const by = new Map(marketItems.map((m) => [m.en, m])), j = await GET().json();
  for (const n of names) {
    const m = by.get(n); assert.ok(m, n); assert.ok(prices[n] > 0, n); assert.equal(m.price, prices[n], n); assert.equal(m.date, date, n);
    const c = catalogPrice(marketId(n)); if (c) assert.equal(c.price, prices[n], n);
  }
  assert.equal(marketItems.filter((m) => m.date === date).length, names.length);
  assert.equal(j.date, priceDate); assert.equal(j.fresh.date, date); assert.deepEqual(j.fresh.at.map((i) => j.rows[i][0]).sort(), [...names].sort());
  for (const i of j.fresh.at) assert.equal(j.rows[i][3], prices[j.rows[i][0]]);
});
test('صفحة الصنف على كوانيني بتكتب التاريخ الجديد للمتحدّث بس', () => {
  const on = extras.find((x) => x.date === date && !x.old), off = extras.find((x) => x.date === priceDate && !x.old);
  assert.match(extraPage(on), /سعر تقريبي بتاريخ 23\/12\/2026/); assert.doesNotMatch(extraPage(off), /23\/12\/2026/);
});
