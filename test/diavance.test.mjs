import assert from 'node:assert/strict';
import { test } from 'node:test';
import { GET } from '../app/products/[slug]/route.js';
import { alternativesOf, getIngredient, getItem, items } from '../lib/catalog/data.mjs';

const slug = 'diavance-500-mg-30-tab';
const ingredient = 'Glibenclamide + Metformin';

const render = async slug => {
  const response = await GET(null, { params: Promise.resolve({ slug }) });
  assert.equal(response.status, 200);
  return response.text();
};

test('Diavance 5/500 shows verified Sigma ingredients, form and pack without changing price or canonical URL', async () => {
  const d = getItem(slug);
  assert.equal(d.id, 845);
  assert.equal(d.price, 51);
  assert.equal(d.rx, false);
  assert.equal(d.active_ingredient, ingredient);
  assert.equal(d.strength, '5 mg + 500 mg');
  const page = await render(slug);
  assert.match(page, /<h1>ديافانس 5\/500 مجم 30 قرص<\/h1>/);
  assert.match(page, /Diavance 5 mg\/500 mg 30 film-coated tablets/);
  assert.match(page, /Glibenclamide \+ Metformin/);
  assert.match(page, /أقراص مغلّفة/);
  assert.match(page, /<span dir="ltr">5 mg \+ 500 mg<\/span>/);
  assert.doesNotMatch(page, /vildagliptin/i);
  const product = [...page.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(m => JSON.parse(m[1]))[0];
  assert.equal(product.url, 'https://quaniny.com/products/' + slug);
  assert.equal(product.activeIngredient, ingredient);
  assert.equal(product.offers.price, '51');
});

test('Diavance is no longer listed as an alternative to vildagliptin combinations or mismatched strengths', async () => {
  const d = getItem(slug);
  assert.ok(!getIngredient('vildagliptin-metformin').items.some(x => x.id === d.id));
  const page = await render(slug);
  for (const id of [1270, 1329, 1810, 2568, 2858]) {
    const n = items.find(x => x.id === id);
    assert.ok(!alternativesOf(n).some(x => x.id === d.id));
    assert.ok(!page.includes(`href="/products/${n.slug}"`));
    assert.ok(!(await render(n.slug)).includes(`href="/products/${slug}"`));
  }
  for (const n of alternativesOf(d)) {
    assert.equal(n.active_ingredient, d.active_ingredient);
    assert.equal(n.strength, d.strength);
  }
});
