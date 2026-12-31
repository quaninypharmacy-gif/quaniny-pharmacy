// 31/12/2026 روابط صفحات السوق، والبائع بفرعيه، وسطر التأمين
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { items, getItem } from '../lib/catalog/data.mjs';
import { extras, getExtra, siblings } from '../lib/catalog/extra.mjs';
import { extraPage } from '../lib/catalog/extra-page.mjs';
import { sameIngredient, sameBrand, marketSameIngredient } from '../lib/catalog/market-links.mjs';
import { ingredientParts } from '../lib/catalog/alternatives.mjs';
import { branches } from '../lib/catalog/branches.mjs';
import { GET as product } from '../app/products/[slug]/route.js';

const fam = (s) => (ingredientParts(s) || []).join('+');
const find = (slug) => getItem(slug) || getExtra(slug);

test('same-ingredient links: same ingredient set only, never an alternative already shown, never a controlled drug', () => {
  let linked = 0;
  for (const it of extras) {
    const list = sameIngredient(it); if (list.length) linked++;
    assert.ok(list.length <= 8 && new Set(list.map((x) => x.slug)).size === list.length);
    const shown = new Set([it, ...it.ours, ...siblings(it)].map((x) => x.slug));
    for (const l of list) { const x = find(l.slug);
      assert.ok(x && !shown.has(l.slug) && !x.controlled && !x.odd && !x.old, l.slug);
      assert.equal(fam(x.active_ingredient || x.ingredient), fam(it.ingredient)); }
  }
  assert.ok(linked > 3500, String(linked));
});

test('same-name links stay on care items, and never touch medicines or infant food', () => {
  for (const it of extras) { const { brand, list } = sameBrand(it);
    if (!it.care) assert.equal(list.length, 0);
    for (const l of list) { const x = find(l.slug);
      assert.ok(x !== it && x.type !== 'drug' && !x.rx && (x.name_en || x.name).toLowerCase().startsWith(brand.toLowerCase()), l.slug);
      assert.doesNotMatch(`${x.name_ar} ${x.name_en || x.name}`, /infant|formula|milk|cereal|لبن|حليب/i); } }
});

test('our prescription items get no market links', () => { for (const it of items) if (it.rx) assert.equal(marketSameIngredient(it).length, 0); });

test('market pages: no Product/Offer schema, and an old price is never written', () => {
  for (const it of extras) { const h = extraPage(it); assert.doesNotMatch(h, /"@type":"(Product|Offer)"/); assert.doesNotMatch(h, /undefined|NaN/);
    if (it.old) assert.doesNotMatch(h, /السعر التقريبي للعبوة/); }
});

test('product schema names the pharmacy and both branches from branches.html, with no promised delivery time', async () => {
  assert.equal(branches.length, 2);
  const h = await (await product(null, { params: Promise.resolve({ slug: 'abimol-500mg-20-tab' }) })).text();
  const ld = JSON.parse(h.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
  assert.deepEqual(ld.offers.seller.department.map((b) => b['@type']), ['Pharmacy', 'Pharmacy']);
  assert.ok(ld.offers.seller.department.every((b) => b.openingHoursSpecification[0].opens === '12:00' && b.address.streetAddress));
  assert.equal(ld.offers.availability, undefined); assert.equal(ld.offers.shippingDetails, undefined);
});
