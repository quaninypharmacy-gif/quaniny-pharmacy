// 28/12/2026 «امسح المكرر»: السطر المكرر مايرجعش لما ملف السوق يتبني من جديد، وصنفنا اللي مكانه موجود
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { marketItems } from '../lib/catalog/market.mjs';
import { moreItems } from '../lib/catalog/market-more.mjs';
import { getItem } from '../lib/catalog/data.mjs';
import { marketId } from '../lib/catalog/market-clean.mjs';
import { catalogPrice } from '../lib/api/prices.mjs';
const { names, codes } = JSON.parse(readFileSync(new URL('../data/market-hidden.json', import.meta.url)));
test('المكرر مش باين ومابيتطلبش، وصنفنا موجود مكانه', () => {
  for (const n of Object.keys(names)) { assert.ok(!marketItems.some((m) => m.en === n), n); assert.equal(catalogPrice(marketId(n)), null); }
  for (const c of Object.keys(codes)) assert.ok(!moreItems.some((m) => m.code === c), c);
  for (const s of [...Object.values(names), ...Object.values(codes)]) assert.ok(getItem(s), s);
});
