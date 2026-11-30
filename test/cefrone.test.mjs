import assert from 'node:assert/strict';
import { test } from 'node:test';
import { GET } from '../app/products/[slug]/route.js';
import { alternativesOf, getIngredient, getItem } from '../lib/catalog/data.mjs';
const slug = 'cefrone-1g-vial';
const render = async slug => {
  const res = await GET(null, { params: Promise.resolve({slug}) });
  assert.equal(res.status,200);
  return res.text();
};
test('Cefrone 1 g is cefoperazone on the public page and in structured data', async () => {
  const it = getItem(slug);
  assert.equal(it.id,478);
  assert.equal(it.active_ingredient,'Cefoperazone');
  assert.equal(it.strength,'1G');
  assert.equal(it.form,'Vial');
  assert.equal(it.rx,false);
  assert.equal(it.price,37);
  const h = await render(slug);
  assert.match(h,/سيفرون 1 جرام فيال/);
  assert.match(h,/Cefoperazone/);
  assert.doesNotMatch(h,/ceftriaxone/i);
  const p = [...h.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(m=>JSON.parse(m[1]))[0];
  assert.equal(p.activeIngredient,'Cefoperazone');
  assert.equal(p.offers.price,'37');
  assert.equal(p.url,'https://quaniny.com/products/'+slug);
});
test('Cefrone is excluded from ceftriaxone alternatives in both directions', async () => {
  const it = getItem(slug);
  const bad = getIngredient('ceftriaxone').items;
  assert.ok(!bad.some(d=>d.id===478));
  const ours = alternativesOf(it);
  assert.deepEqual(ours.map(d=>d.id).sort((a,b)=>a-b),[468,474,477]);
  assert.ok(ours.every(d=>d.active_ingredient==='Cefoperazone'&&d.strength===it.strength&&d.form===it.form));
  for(const d of bad){
    assert.ok(!alternativesOf(d).some(n=>n.id===478));
    assert.ok(!(await render(d.slug)).includes('href="/products/'+slug+'"'));
  }
});
