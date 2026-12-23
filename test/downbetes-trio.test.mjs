import assert from 'node:assert/strict';
import { test } from 'node:test';
import { GET } from '../app/products/[slug]/route.js';
import { alternativesOf, identOf, getIngredient, getItem } from '../lib/catalog/data.mjs';

const active = 'Empagliflozin + Linagliptin + Metformin';
const slug = count => `downbetes-trio-25-5-1000mg-${count}-tab`;
const group = 'empagliflozin-linagliptin-metformin';
const expected = [[20, 922, 326], [30, 3961, 489]];

test('both Downbetes Trio pack sizes retain their URL, count, and price with the Utopia composition', async () => {
  for (const [count, id, price] of expected) {
    const it = getItem(slug(count));
    assert.equal(it.id, id);
    assert.equal(it.price, price);
    assert.equal(it.active_ingredient, active);
    assert.equal(it.strength, '25MG/5MG/1000MG');
    const response = await GET(null, { params: Promise.resolve({ slug: slug(count) }) });
    assert.equal(response.status, 200);
    const html = await response.text();
    assert.match(html, new RegExp(`<h1>[^<]+${count} قرص</h1>`));
    assert.match(html, /أقراص مغلّفة ممتدة المفعول/);
    assert.doesNotMatch(html, /Dapagliflozin|Vildagliptin/i);
    const schema = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]
      .map(m => JSON.parse(m[1])).find(s => s['@type'].includes('Drug'));
    assert.equal(schema.activeIngredient, active);
    assert.equal(schema.nonProprietaryName, active);
    assert.equal(schema.offers.price, String(price));
    assert.equal(schema.url, 'https://quaniny.com/products/' + slug(count));
  }
});

test('Downbetes Trio appears in the exact composition group and links only to matching strength', async () => {
  const ingredient = getIngredient(group);
  for (const [count, id] of expected) {
    assert.ok(ingredient.items.some(i => i.id === id));
    const it = getItem(slug(count));
    const others = alternativesOf(it);
    assert.ok(others.some(i => i.slug === slug(count === 20 ? 30 : 20)));
    assert.ok(others.every(i => identOf(i).key === 'empagliflozin+linagliptin+metformin|tab-er|1000000mcg+25000mcg+5000mcg'));
    const html = await (await GET(null, { params: Promise.resolve({ slug: it.slug }) })).text();
    assert.ok(html.includes('/products/ingredient/' + group));
  }
});
