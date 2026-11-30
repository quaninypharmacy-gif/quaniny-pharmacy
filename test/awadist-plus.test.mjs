import assert from 'node:assert/strict';
import { test } from 'node:test';
import { GET } from '../app/products/[slug]/route.js';
import { alternativesOf, getIngredient, getItem, items } from '../lib/catalog/data.mjs';

const slug = 'awadist-plus-500-25mg-20-tab';
const correctedIngredient = 'Paracetamol + Diphenhydramine';
const oldIngredient = 'Metformin + Glibenclamide';
const render = async slug => {
  const result = await GET(null, { params: Promise.resolve({slug}) });
  assert.equal(result.status, 200);
  return result.text();
};
test('Awadist Plus public and structured facts match the HP Pharma carton', async () => {
  const item = getItem(slug);
  assert.equal(item.id, 244);
  assert.equal(item.active_ingredient, correctedIngredient);
  assert.equal(item.strength, '500MG/25MG');
  assert.equal(item.form, 'Film-coated tablets');
  assert.equal(item.price, 56);
  assert.equal(item.rx, false);
  const page = await render(slug);
  assert.match(page, /20 قرص مغلف/);
  assert.match(page, /باراسيتامول 500 مجم وديفينهيدرامين هيدروكلوريد 25 مجم/);
  assert.doesNotMatch(page, /metformin|glibenclamide|السكري|Antidiabetic/i);
  const schema = [...page.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]
    .map(match => JSON.parse(match[1]))[0];
  assert.equal(schema.activeIngredient, correctedIngredient);
  assert.equal(schema.offers.price, '56');
  assert.equal(schema.url, 'https://quaniny.com/products/' + slug);
});
test('Awadist Plus is not suggested in the metformin/glibenclamide group', async () => {
  const product = getItem(slug);
  const wrongGroup = items.filter(item => item.active_ingredient.toLowerCase() === oldIngredient.toLowerCase());
  assert.ok(wrongGroup.length > 0);
  assert.ok(!getIngredient('metformin-glibenclamide')?.items.some(item => item.id === 244));
  assert.ok(alternativesOf(product).every(item =>
    item.active_ingredient === correctedIngredient && item.strength.toUpperCase() === '500MG/25MG'));
  for (const item of wrongGroup) {
    assert.ok(!alternativesOf(item).some(alt => alt.id === 244));
    assert.ok(!(await render(item.slug)).includes('href="/products/' + slug + '"'));
  }
});
