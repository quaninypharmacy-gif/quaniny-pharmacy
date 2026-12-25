import test from 'node:test';
import assert from 'node:assert/strict';
import {compare} from '../lib/medawix/compare.mjs';
import {insights} from '../lib/medawix/insights.mjs';
import {GET} from '../app/medawix/insights/route.js';
import {GET as guide} from '../app/medawix/data.json/route.js';
test('لا مقارنة بين عبوتين أو مصدرين مختلفين',()=>{
  const x={slug:'test',type:'drug',name_en:'Example 50 mg 10 tablets',price:10,id:1};
  const a={date:'2026-12-01',source_url:'sample',items:[x]}, b={...a,date:'2026-12-02',items:[{...x,price:9}]};
  assert.equal(compare(a,b)[0].current,9);
  assert.throws(()=>compare(a,{...b,source_url:'other'}));
  for(const key of ['slug','name_en','strength','form','active_ingredient','id'])assert.equal(compare(a,{...b,items:[{...b.items[0],[key]:'changed'}]}).length,0);
});
test('روابط المؤشرات داخل الدليل وبدون بيانات خاصة',async()=>{
 const html=await GET().text(), slugs=new Set((await guide().json()).rows.map(x=>x[0]));
 assert.doesNotMatch(html,/branch_id|supplier|\.db|stock|قوانينى|quaniny|\/cart/i);
 assert.match(html,/https:\/\/medawix.com\/insights/);
 assert.match(html,/https:\/\/medawix.com\/medawix\/data.json/);
 assert.doesNotMatch(insights([]),/<table/);
 for(const [,s] of html.matchAll(/href="\/#([^"]+)"/g))assert.ok(slugs.has(s));
});
