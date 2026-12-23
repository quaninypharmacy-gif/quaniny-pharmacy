import assert from 'node:assert/strict';
import { test } from 'node:test';
import { GET } from '../app/products/[slug]/route.js';
import { alternativesOf, getIngredient, getItem } from '../lib/catalog/data.mjs';

const plus = 'cyanaro-plus-5ml-eye-drops';
const plain = 'cyanaro-1-pct-2-5ml-2-5ml-eye-drops';
const dola = 'dolabactin-400mg-5-tab';
const render = async slug => {
  const response = await GET(null, { params: Promise.resolve({ slug }) });
  assert.equal(response.status, 200);
  return response.text();
};

test('only Cyanaro Plus 5 mL uses the combination and label strengths; regular Cyanaro remains distinct', async () => {
  const html = await render(plus);
  const it = getItem(plus);
  assert.equal(it.id, 717);
  assert.equal(it.price, 74);
  assert.equal(it.active_ingredient, 'Azithromycin + Dexamethasone phosphate');
  assert.equal(it.strength, '1% + 0.1%');
  assert.match(html, /<h1>[^<]+5 مل[^<]+<\/h1>/);
  assert.match(html, /قطرة للعين/);
  assert.doesNotMatch(html, /Diclofenac|Tobramycin/i);
  const schema = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(m => JSON.parse(m[1]))[0];
  assert.equal(schema.activeIngredient, it.active_ingredient);
  assert.equal(schema.offers.price, '74');
  assert.equal(schema.url, 'https://quaniny.com/products/' + plus);
  assert.equal(getItem(plain).active_ingredient, 'Azithromycin');
  assert.doesNotMatch(await render(plain), /Dexamethasone phosphate/);
  assert.ok(!alternativesOf(it).some(x => x.slug === plain));
});

test('Dolabactin retains 400 mg tablets and links only with 400 mg Moxifloxacin tablets', async () => {
  const html = await render(dola);
  const it = getItem(dola);
  assert.equal(it.id, 893);
  assert.equal(it.price, 80);
  assert.equal(it.strength, '400MG');
  assert.equal(it.active_ingredient, 'Moxifloxacin');
  assert.match(html, /<h1>[^<]+5 قرص<\/h1>/);
  assert.doesNotMatch(html, /Pefloxacin/i);
  const schema = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(m => JSON.parse(m[1]))[0];
  assert.equal(schema.activeIngredient, 'Moxifloxacin');
  assert.equal(schema.offers.price, '80');
  assert.equal(schema.url, 'https://quaniny.com/products/' + dola);
  const alts = alternativesOf(it);
  assert.equal(alts.length, 8);
  assert.ok(alts.every(x => x.active_ingredient === 'Moxifloxacin' && x.strength.toUpperCase() === '400MG' && x.form.toLowerCase() === 'tab'));
  assert.ok(getIngredient('moxifloxacin').items.some(i => i.id === it.id));
});
