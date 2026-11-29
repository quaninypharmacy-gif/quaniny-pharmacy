import assert from 'node:assert/strict';
import { test } from 'node:test';
import { GET } from '../app/products/[slug]/route.js';
import { alternativesOf, getIngredient, items } from '../lib/catalog/data.mjs';

const cases = [
  [978, 'Apixaban', '5MG', 'Letrozole'],
  [1020, 'Ampicillin', '500MG', 'Amoxicillin'],
  [1044, 'Cetirizine', '5MG/5ML', null],
  [1332, 'Betamethasone', '8MG/2ML', 'Dexamethasone'],
  [1383, 'Rebamipide', '100MG', 'Aceclofenac'],
  [1938, 'Azithromycin', '600MG', 'Linezolid'],
];
const byId = id => items.find(it => it.id === id);
const render = async it => (await GET(null, { params: Promise.resolve({ slug: it.slug }) })).text();

test('corrected ingredients and strengths reach product HTML and structured data', async () => {
  for (const [id, active, strength, old] of cases) {
    const it = byId(id);
    assert.equal(it.active_ingredient, active);
    assert.equal(it.strength, strength);
    assert.equal(it.usage, '');
    const html = await render(it);
    assert.ok(html.includes(`<span dir="ltr">${strength}</span>`), id);
    const schema = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]
      .map(m => JSON.parse(m[1])).find(s => Array.isArray(s['@type']) && s['@type'].includes('Drug'));
    assert.equal(schema.activeIngredient, active);
    assert.equal(schema.nonProprietaryName, active);
    assert.equal(schema.description, undefined);
    if (old) {
      assert.doesNotMatch(html, new RegExp(old, 'i'));
      const group = getIngredient(old.toLowerCase());
      assert.ok(!group?.items.some(x => x.id === id));
    }
    if (id === 1044) {
      assert.ok(html.includes('5 مجم/5 مل'));
      assert.ok(!html.includes('5 مجم/مل'));
      assert.match(schema.name, /5 mg\/5 mL/);
      assert.equal(it.slug, 'epirizine-5-mg-ml-syrup');
    }
  }
});

test('confirmed false-alternative links vanish in both directions', async () => {
  for (const [bad, oldNeighbors] of [[1938,[239,2861,3990]],[1332,[815,816,817,818]],[1383,[372,1100]]]) {
    const corrected = byId(bad);
    const correctedHtml = await render(corrected);
    for (const neighborId of oldNeighbors) {
      const neighbor = byId(neighborId);
      assert.ok(!alternativesOf(neighbor).some(x => x.id === bad));
      assert.ok(!alternativesOf(corrected).some(x => x.id === neighborId));
      assert.ok(!(await render(neighbor)).includes(`href="/products/${corrected.slug}"`));
      assert.ok(!correctedHtml.includes(`href="/products/${neighbor.slug}"`));
    }
  }
});
