import assert from 'node:assert/strict';
import { test } from 'node:test';
import { GET } from '../app/products/[slug]/route.js';
import { alternativesOf, getIngredient, getItem, items } from '../lib/catalog/data.mjs';

const cases = [
  ['manovipercaine-plus-10-pct-15ml-spray', 1732, 'Lidocaine + Prilocaine', '15% + 5%', 56, '15 مل', /10%/, true],
  ['salicortiderm-0-02-pct-30g-oint', 2413, 'Flumethasone pivalate + Salicylic acid', '0.02% + 3%', 37, '30 جرام', /Betamethasone/i, false],
  ['tendonerve-30-cap', 2652, 'Alpha-lipoic acid + Vitamin B1 + Vitamin B6 + Vitamin B12 + Vitamin D3', '', 300, '30 كبسولة', /Ascorbic Acid|Collagen/i, false],
];
const render = async slug => {
  const response = await GET(null, { params: Promise.resolve({ slug }) });
  assert.equal(response.status, 200);
  return response.text();
};

test('all three corrected facts reach the visible page and schema without changing pack, price or canonical URL', async () => {
  for (const [slug,id,active,strength,price,pack,wrong,onlyTitle] of cases) {
    const it = getItem(slug);
    assert.equal(it.id, id);
    assert.equal(it.price, price);
    assert.equal(it.active_ingredient, active);
    assert.equal(it.strength, strength);
    const html = await render(slug);
    assert.ok(html.includes(active));
    const title = html.match(/<h1>([^<]+)<\/h1>/)[1];
    assert.ok(title.includes(pack));
    assert.doesNotMatch(onlyTitle ? title : html, wrong);
    if (strength) assert.ok(html.includes('<span dir="ltr">'+strength+'</span>'));
    const schema = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(m => JSON.parse(m[1]))[0];
    assert.equal(schema.activeIngredient, active);
    assert.equal(schema.offers.price, String(price));
    assert.equal(schema.url, 'https://quaniny.com/products/' + slug);
  }
});

test('Salicortiderm is no longer grouped or directly linked with betamethasone products', async () => {
  const [slug] = cases[1];
  const it = getItem(slug);
  assert.ok(!getIngredient('betamethasone-salicylic-acid')?.items.some(x => x.id === it.id));
  const html = await render(slug);
  for (const id of [294, 612, 881, 2412]) {
    const n = items.find(x => x.id === id);
    assert.ok(!alternativesOf(it).some(x => x.id === id));
    assert.ok(!alternativesOf(n).some(x => x.id === it.id));
    assert.ok(!html.includes(`href="/products/${n.slug}"`));
    assert.ok(!(await render(n.slug)).includes(`href="/products/${slug}"`));
  }
});
