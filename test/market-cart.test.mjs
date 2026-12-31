import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
process.env.TG_BOT_TOKEN = 'x'; process.env.TG_CHAT_ID = '1';
delete process.env.SUPABASE_URL; delete process.env.SUPABASE_SERVICE_KEY;
let sent = [];
globalThis.fetch = async (url, opt) => { if (String(url).includes('api.telegram.org')) { sent.push(JSON.parse(opt.body).text); return { json: async () => ({ ok: true }) }; } return { ok: false, json: async () => ({}) }; };
const { default: handler } = await import('../lib/api/order.mjs');
const { catalogPrice } = await import('../lib/api/prices.mjs');
const { marketId, isControlled } = await import('../lib/catalog/market-clean.mjs');
const market = JSON.parse(readFileSync(new URL('../data/market.json', import.meta.url))).items;
const call = async (items) => { let code, out; const res = { setHeader() {}, status(c) { code = c; return this; }, json(o) { out = o; return this; } };
  await handler({ method: 'POST', body: { name: 'تجربة', phone: '01000000000', address: 'شارع التجربة 1', items } }, res); return { code, out }; };

test('رقم السلة لصنف السوق مابيتكررش، ونفس السطر فى المتصفح', () => {
  assert.equal(new Set(market.map((r) => marketId(r[0]))).size, market.length);
  assert.ok(readFileSync(new URL('../public/drug-guide.js', import.meta.url), 'utf8').includes("'x-' + r[0].toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')"));
});
test('طلب صنف سوق: السعر من الملف مش من المتصفح، والصيدلي بيتنبّه إنه تقريبي', async () => {
  sent = []; const m = market.find((r) => r[0] === 'MOXEN 15 MG 20 TABS.');
  const r = await call([{ id: marketId(m[0]), name: 'أي اسم', qty: 2, price: 1 }]);
  assert.equal(r.code, 202); assert.equal(r.out.manualReview, true); assert.equal(r.out.ok, false); assert.equal(r.out.total, m[4] * 2); assert.equal(r.out.estimated, true);
  assert.match(sent[0], /MOXEN 15 MG 20 TABS\. \(سوق: أكّد السعر والتوفر\)/); assert.match(sent[0], /فيه 1 صنف من باقي السوق/);
});
test('أدوية الجدول والمخدرات مابتتطلبش من السلة حتى بطلب مباشر', async () => {
  for (const s of ['MORPHINE', 'FENTANYL', 'TRAMADOL', 'ALPRAZOLAM', 'PREGABALIN', 'GABAPENTIN', 'DIAZEPAM', 'MISOPROSTOL']) {
    const r = market.find((x) => x[2].includes(s)); assert.ok(r && isControlled(r[2]), s); assert.equal(catalogPrice(marketId(r[0])), null, r[0]);
  }
  for (const s of ['ACETAZOLAMIDE', 'PSEUDOEPHEDRINE', 'PARACETAMOL(ACETAMINOPHEN)', 'CARBAMAZEPINE']) assert.equal(isControlled(s), false, s);
  assert.equal((await call([{ id: marketId(market.find((x) => x[2] === 'MORPHINE')[0]), qty: 1 }])).code, 409);
});
test('صنف من كتالوجنا: من غير علامة تقريبي', async () => {
  sent = []; const it = JSON.parse(readFileSync(new URL('../data/catalog.json', import.meta.url))).items.find((x) => x.price > 10);
  const r = await call([{ id: 'm' + it.id, qty: 1 }]); assert.equal(r.out.estimated, false); assert.doesNotMatch(sent[0], /سوق/);
});
