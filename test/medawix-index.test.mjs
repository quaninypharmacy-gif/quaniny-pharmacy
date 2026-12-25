import assert from 'node:assert/strict';
import test from 'node:test';
import {index,comparisonCount} from '../lib/medawix/comparison-index.mjs';
import {signature} from '../lib/medawix/signature.mjs';
import {identify} from '../lib/catalog/alternatives.mjs';
import {GET as local} from '../app/medawix/data.json/route.js';
import {GET as market} from '../app/medawix/market.json/route.js';
import {GET as more} from '../app/medawix/market-more.json/route.js';
import {marketId} from '../lib/catalog/market-clean.mjs';
import {MARKET} from '../lib/catalog/market.mjs';
test('comparison index across catalogues retains known identities and exact current pack/price data',async()=>{
  const registry=new Map(),seen=new Set();
  for(const r of (await local().json()).rows)registry.set(r[0],[r[4],r[5],r[6],r[7]]);
  if(MARKET)for(const file of [market,more]){
    const j=await file().json();
    for(const r of j.rows)registry.set(file===market?marketId(r[0]):'s-'+r[9],[r[3],r[4],r[5],r[6]]);
  }
  assert.ok(comparisonCount>16);
  for(const g of index){
    assert.ok(g.products.length>1);
    for(const p of g.products){
      assert.ok(!seen.has(p.id));seen.add(p.id);
      assert.deepEqual(registry.get(p.id),[p.price,p.n,p.unit,0],p.id);
      assert.ok(p.price>0 && p.n>=1 && p.unit===g.products[0].unit && p.origin && p.day);
    }
  }
  assert.equal(seen.size,comparisonCount);
  assert.ok(seen.has('glucophage-1000mg-30-tab') && seen.has('glucophage-xr-1000mg-30-tab'));
  assert.ok(!seen.has('augmentin-1g-14-tab'));
  if(MARKET)assert.ok([...seen].some(id=>id.startsWith('s-')) && [...seen].some(id=>id.startsWith('x-')));
});
test('same concentration alone never crosses forms, release or device; single ingredient and no brand lock',()=>{
  const sig=(name,more={})=>{
    const it={type:'drug',active_ingredient:'Testamine',name_en:name,price:20,...more};
    return signature(it,identify(it));
  };
  const syrup=sig('Demo 10 mg/5 ml syrup 100 ml');
  assert.ok(syrup);assert.deepEqual(syrup,sig('Other 2 mg/ml syrup 200 ml'));
  assert.notDeepEqual(syrup,sig('Other 2 mg/ml susp 200 ml'));
  assert.notDeepEqual(syrup,sig('Other 2 mg/5 ml syrup 200 ml'));
  assert.notDeepEqual(sig('A XR 50 mg 10 tab'),sig('B MR 50 mg 10 tab'));
  assert.ok(sig('A XR 50 mg 10 tab'));
  assert.equal(sig('B 50 mg 10 tab'),null);
  assert.equal(sig('Other XR 50mg 10 tab',{device:'device'}),null);
  assert.equal(sig('Other 50mg 1 vial'),null);
  assert.equal(sig('Other 50mg 1 vial',{active_ingredient:'Insulin'}),null);
});
