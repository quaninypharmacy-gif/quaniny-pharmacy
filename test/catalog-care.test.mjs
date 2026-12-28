import test from 'node:test';
import assert from 'node:assert/strict';
import { GET } from '../app/medawix/market.json/route.js';
import { GET as base } from '../app/medawix/data.json/route.js';
import { items } from '../lib/catalog/data.mjs';
import { moreItems } from '../lib/catalog/market-more.mjs';
import { marketId } from '../lib/catalog/market-clean.mjs';
import { extras } from '../lib/catalog/extra.mjs';

test('manufacturer care references stay outside pharmacy inventory and medicine groups', async () => {
  const {rows, care} = await GET().json();
  const ids = new Set([...items, ...extras].map(x => x.slug).concat(rows.map(x => marketId(x[0])), moreItems.map(x => marketId(x.en))));
  const urls = new Set();
  for (const r of care) {
    assert.equal(ids.has(marketId(r.en)), false, r.en);
    assert.deepEqual(Object.keys(r).sort(), ['ar','en','observed','price','source']);
    assert.match(r.source, /^https:\/\/(www\.)?imtenan\.com\/product\//);
    assert.ok(!urls.has(r.source) && Number.isFinite(r.price) && r.price > 0);
    assert.match(r.observed, /^\d{4}-\d{2}-\d{2}$/);
    assert.deepEqual(r.ar.match(/\d+/g),r.en.match(/\d+/g));
    urls.add(r.source);
    ids.add(marketId(r.en));
  }
  assert.ok(care.length >= 5);
});

test('Euthyrox 25 mcg keeps both counts separate and has no dosing text', async () => {
  const {rows,uses} = await base().json();
  const r = rows.find(x => x[10] === 4285);
  assert.equal(r[2], 'Euthyrox 25 mcg 100 tab');
  assert.notEqual(r[0], rows.find(x => x[10] === 1083)[0]);
  assert.match(uses[r[8]], /الغدة الدرقية/);
  assert.doesNotMatch(uses[r[8]], /[0-9٠-٩]/);
});
