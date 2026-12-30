import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { shortages, arrivals } from '../lib/medawix/moves.mjs';
import { items } from '../lib/catalog/data.mjs';
import { marketId } from '../lib/catalog/market-clean.mjs';
const d = JSON.parse(readFileSync('data/medawix-market.json', 'utf8')), J = (f) => JSON.parse(readFileSync(f, 'utf8')).items,
  slugs = new Set([...items.map((x) => x.slug), ...J('data/market.json').map((r) => marketId(r[0])), ...J('data/market-more.json').map((r) => 's-' + r[0])]);  // 30/12: نواقص أصناف الدليل كمان
test('الملف العام: حقول مسموحة بس، وروابط شغالة، وتواريخ منطقية', () => {
  assert.deepEqual(Object.keys(d).sort(), ['arrivals', 'shortages', 'updated_at']);
  for (const [l, k, last] of [[d.shortages, 'checked,name_ar,name_en,since,slug', 'checked'], [d.arrivals, 'arrived,name_ar,name_en,since,slug', 'arrived']])
    for (const x of l) { assert.equal(Object.keys(x).sort().join(), k); assert.ok(slugs.has(x.slug), x.slug); assert.ok(x.since <= x[last] && x[last] <= d.updated_at, x.slug); }
  const s = new Set(d.shortages.map((x) => x.slug)); assert.ok(!d.arrivals.some((x) => s.has(x.slug)), 'صنف ناقص وواصل مع بعض');
});
test('الصفحتين محايدتين ومن غير بيانات داخلية', () => {
  for (const [f, n] of [[shortages, d.shortages.length], [arrivals, d.arrivals.length]]) {
    const h = f(d); assert.equal((h.match(/<th scope="row"/g) || []).length, n); assert.equal((h.match(/class="mi-tabs"/g) || []).length, 1);
    assert.doesNotMatch(h, /كوانيني|كوانينى|quaniny|ابن سينا|ibn ?sina|أوفرسيز|overseas|branch|supplier|drug_id|رصيد|undefined|NaN|Invalid/i);
    assert.doesNotMatch(f({ updated_at: '2026-12-25', shortages: [], arrivals: [] }), /<table/);
  }
});
