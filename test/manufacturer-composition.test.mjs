import assert from 'node:assert/strict';
import { test } from 'node:test';
import { GET } from '../app/products/[slug]/route.js';
import { alternativesOf, getIngredient, getItem, items } from '../lib/catalog/data.mjs';

const chest = 'chestoleaf-120ml-syrup';
const joint = 'zswev-joint-20-tab';
const activeChest = 'Ivy Leaf Extract + Thyme + Licorice';
const activeJoint = 'جلوكوزامين + كوندرويتين + ميثيل سلفونيل ميثان + كولاجين متحلل + جنكة بيلوبا + نحاس + منجنيز + كولي كالسيفيرول + حمض الأسكوربيك';
const render = async slug => {
  const response = await GET(null, { params: Promise.resolve({ slug }) });
  assert.equal(response.status, 200);
  return response.text();
};

test('manufacturer composition appears in product facts and schema, while preserving URL, pack and price', async () => {
  for (const [slug, id, active, price, size] of [[chest,534,activeChest,65,'120 مل'],[joint,3462,activeJoint,380,'20 قرص']]) {
    const it = getItem(slug);
    assert.equal(it.id, id);
    assert.equal(it.price, price);
    assert.equal(it.active_ingredient, active);
    const html = await render(slug);
    assert.ok(html.includes(active));
    assert.match(html, new RegExp(`<h1>[^<]+${size}[^<]*</h1>`));
    const schema = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]
      .map(m => JSON.parse(m[1])).find(s => s['@type'].includes('Drug'));
    assert.equal(schema.activeIngredient, active);
    assert.equal(schema.offers.price, String(price));
    assert.equal(schema.url, 'https://quaniny.com/products/' + slug);
  }
});

test('Chestoleaf no longer appears among single-ingredient ivy products or their alternatives', async () => {
  assert.ok(!getIngredient('ivy-leaf-extract').items.some(x => x.id === 534));
  const html = await render(chest);
  for (const id of [100,1462,1492,2384,2837,2968]) {
    const neighbor = items.find(x => x.id === id);
    assert.ok(!alternativesOf(neighbor).some(x => x.id === 534));
    assert.ok(!alternativesOf(getItem(chest)).some(x => x.id === id));
    assert.ok(!html.includes(`href="/products/${neighbor.slug}"`));
    assert.ok(!(await render(neighbor.slug)).includes(`href="/products/${chest}"`));
  }
});
