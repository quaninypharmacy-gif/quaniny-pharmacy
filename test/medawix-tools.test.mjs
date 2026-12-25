import {test} from 'node:test';
import assert from 'node:assert/strict';
import {getItem,identOf,sorted,alternativesOf} from '../lib/catalog/data.mjs';
import {identify} from '../lib/catalog/alternatives.mjs';
import {profile,comparisons} from '../lib/medawix/compare.mjs';
import {bulletin} from '../lib/medawix/watch.mjs';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const sandbox={module:{exports:{}}};
runInNewContext(readFileSync('public/drug-guide.js','utf8'),sandbox);
const {quote}=sandbox.module.exports;
const x=getItem('dapablix-met-xr-10-1000mg-30-tab');
test('Compare preserves ingredient-strength pairs, route, release and reliable counts',()=>{
  assert.equal(profile(x,identOf(x)),'dapagliflozin 10 mg + metformin 1000 mg · XR');
  for(const patch of [{active_ingredient:'Metformin + Dapagliflozin'},{active_ingredient:'Metformin'},{strength:'1000/10 mg'},
    {strength:'1010mg'},{strength:'10/1000 mg/5mL'},{price:0},{price:null},{release:'MR'},{route:'IV'},
    {device:'pen'},{form:'Capsule'},{name_en:x.name_en.replace('XR','SR')},{name_en:x.name_en.replace('XR ','')},
    {rx:true},{name_en:x.name_en.replace('30 tab','tab')}]) {
    const y={...x,...patch};
    assert.equal(profile(y,identify(y)),null,JSON.stringify(patch));
  }
  assert.equal(profile(x,{...identOf(x),sensitive:true}),null);
});
test('Compare preserves curated exclusions and never mixes IR and XR',()=>{
  const m=comparisons(sorted,identOf,alternativesOf);
  for(const d of sorted.filter(d=>m[d.id]))for(const id of m[d.id][1]){
    assert.ok(m[id][1].includes(d.id));assert.equal(m[id][0],m[d.id][0]);assert.ok(alternativesOf(d,Infinity).some(a=>a.id===id));
  }
  const a=getItem('glucophage-1000mg-30-tab'),b=getItem('glucophage-xr-1000mg-30-tab');
  assert.ok(m[a.id] && m[b.id]);assert.ok(!m[a.id][1].includes(b.id));
  assert.deepEqual(comparisons([a,b],identOf,()=>[]),{});
});
test('Compare rounds whole packs, not per-unit costs',()=>{
  const p={n:14,price:180},q={n:30,price:216};
  assert.equal(quote(p,30).total,54000);assert.equal(quote(p,30).spare,12);
  assert.equal(quote(q,14).total-quote(p,14).total,3600);
  assert.ok(quote(p,14).each>quote(q,14).each);
  for(const v of [0,1.2,NaN,10000])assert.equal(quote(p,v),null);
  for(const d of [{n:0},{price:0},{price:null},{market:true},{sensitive:true}])assert.equal(quote({...p,...d},10),null);
});
test('Watch only publishes dated movements from the same identity, no branch or supplier data',()=>{
  const before={source:'vendor',sku:'sku',form:'tab',strength:'10 mg',pack:'30 tab'};
  const change={slug:'test',group:'drug',previous:9,current:8,pack:'30 tab',before,after:before};
  const day='2026-12-25';
  const batch={method:'snapshots',source:'vendor',measure:'public_pack_price',unit:'EGP',period_start:'2026-12-22',period_end:day,verified_at:day,updated_at:day,
    changes:[change,change,{...change,slug:'m',previous:0},{...change,slug:'n',after:{...before,source:'other'}},{...change,slug:'p',after:{...before,pack:'14 tab'}}]};
  const row={slug:'one',since:'2026-12-21',checked:day,stock:12,branch:'private'};
  const data={updated_at:day,shortages:[row,row],arrivals:[{...row,arrived:day},{slug:'other',arrived:day}]};
  assert.deepEqual(bulletin([batch],data).events,[['test','down',day,9,8],['one','local',day],['one','short',row.since]]);
  assert.deepEqual(bulletin([],{updated_at:null}).events,[]);
});
