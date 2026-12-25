import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { observations } from '../lib/medawix/price-history.mjs';
import { insights } from '../lib/medawix/insights.mjs';
import { GET } from '../app/medawix/insights/route.js';
import { GET as guide } from '../app/medawix/data.json/route.js';
import { GET as market } from '../app/medawix/market.json/route.js';
import { GET as more } from '../app/medawix/market-more.json/route.js';
const data = JSON.parse(readFileSync('data/medawix-insights.json', 'utf8'));
const iso = /^2026-\d\d-\d\d$|^20[2-9]\d-\d\d-\d\d$/;
test('كل دفعة ليها مصدر وفترة ووحدة، وكل صف سعرين مختلفين', () => {
  const seen = new Set();
  for (const b of data) {
    assert.ok(b.source && b.unit === 'EGP' && b.measure === 'public_pack_price');
    for (const k of ['period_start', 'period_end', 'verified_at', 'updated_at']) assert.match(b[k], iso);
    assert.ok(b.period_start < b.period_end);
    for (const x of b.changes) {
      assert.ok(x.previous > 0 && x.current > 0 && x.previous !== x.current, x.pack);
      assert.ok(['drug', 'care'].includes(x.group));
      if (x.effective_at) assert.ok(x.effective_at >= b.period_start.slice(0, 8) + '01' && x.effective_at <= b.period_end, x.pack);
      if (b.method === 'dated') assert.match(x.effective_at, iso);
      assert.ok(!seen.has(x.pack), 'متكرر ' + x.pack); seen.add(x.pack);
    }
  }
});
test('السعر الجديد فى المؤشرات هو نفس سعر الدليل المنشور', async () => {
  const price = new Map((await guide().json()).rows.map((r) => [r[0], r[4]]));
  for (const r of (await market().json()).rows) price.set('x-' + r[0].toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''), r[3]);
  for (const r of (await more().json()).rows) price.set('s-' + r[9], r[3]);
  for (const x of data.flatMap((b) => b.changes)) if (x.slug) {
    assert.ok(price.has(x.slug), 'رابط مش فى الدليل ' + x.slug);
    assert.ok(Math.abs(price.get(x.slug) - x.current) < 1, `${x.pack}: الدليل ${price.get(x.slug)} والمؤشرات ${x.current}`);
  }
});
test('الصفحة من غير بيانات داخلية ولا أقسام فاضية', async () => {
  const html = await GET().text();
  assert.doesNotMatch(html, /branch_id|supplier|\.db|stock|كوانيني|quaniny|ابن سينا|ibn ?sina|pharma ?overseas|فارما أوفرسيز|\/cart/i);
  assert.match(html, /https:\/\/medawix\.com\/insights/);
  assert.doesNotMatch(html, /undefined|NaN|<details/);
  assert.equal((html.match(/<tr data-kind/g) || []).length, data.filter(b=>b.method==='snapshots').flatMap(b=>b.changes).filter(c=>c.slug).length);
  assert.doesNotMatch(insights([]), /<table/);
});
test('المقارنة مربوطة بنفس المصدر والكود والتركيز والشكل والعبوة ومفيش تكرار',()=>{
 const before={source:'A',sku:'1',strength:'500 mg',form:'tab',pack:'10 tablets'};
 const price={previous:20,current:15,slug:'demo-10',group:'drug',pack:'Example 500 mg 10 tablets',before,after:{...before}};
 const batch={...data[0],period_start:'2026-12-21',changes:[price]};
 const result=(p)=>observations([{...batch,changes:[p]}]);
 for(const key of Object.keys(before))assert.equal(result({...price,after:{...before,[key]:'changed'}}).length,0);
 for(const previous of [0,null,undefined,-1,15])assert.equal(result({...price,previous}).length,0);
 assert.equal(result({...price,after:null}).length,0);
 assert.equal(observations([batch,batch]).length,1);
 assert.equal(observations([{...batch,method:'dated'}]).length,0);
 const out=insights([batch]); assert.match(out,/data-kind="down"/); assert.match(out,/mi-direction/);
 assert.doesNotMatch(out,/undefined|NaN|Infinity|سعر رسمي/);
});
