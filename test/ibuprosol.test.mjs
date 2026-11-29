import assert from 'node:assert/strict';
import { test } from 'node:test';
import { GET } from '../app/products/[slug]/route.js';
import { alternativesOf, getIngredient, getItem, items } from '../lib/catalog/data.mjs';

const slug = 'ibuprosol-100gm-gel';
const active = 'Ibuprofen + Levomenthol';
const strength = '50 mg/g + 30 mg/g';
const render = async slug => {
  const response = await GET(null, { params: Promise.resolve({ slug }) });
  assert.equal(response.status, 200);
  return response.text();
};

test('Ibuprosol keeps its 100 g pack and shows the AUG label composition', async () => {
  const it = getItem(slug);
  assert.equal(it.id, 3553);
  assert.equal(it.price, 61);
  assert.equal(it.active_ingredient, active);
  assert.equal(it.strength, strength);
  const html = await render(slug);
  assert.match(html, /<h1>[^<]*100 جم<\/h1>/);
  assert.match(html, /<dt>الشكل<\/dt><dd>جل<\/dd>/);
  assert.ok(html.includes(strength));
  assert.doesNotMatch(html, /Menthol \+ Camphor/i);
  const schema = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]
    .map(m => JSON.parse(m[1])).find(s => s['@type'].includes('Drug'));
  assert.equal(schema.activeIngredient, active);
  assert.equal(schema.dosageForm, 'Gel');
  assert.equal(schema.offers.price, '61');
  assert.equal(schema.url, 'https://quaniny.com/products/' + slug);
});

test('the old camphor ingredient group and six false links no longer include Ibuprosol', async () => {
  assert.ok(!getIngredient('menthol-camphor').items.some(x => x.id === 3553));
  const html = await render(slug);
  for (const id of [1239,1859,1900,2079,2229,2328]) {
    const neighbor = items.find(x => x.id === id);
    assert.ok(!alternativesOf(neighbor).some(x => x.id === 3553));
    assert.ok(!alternativesOf(getItem(slug)).some(x => x.id === id));
    assert.ok(!html.includes(`href="/products/${neighbor.slug}"`));
    assert.ok(!(await render(neighbor.slug)).includes(`href="/products/${slug}"`));
  }
});
