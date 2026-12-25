import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import handler, { resetLimits } from '../lib/api/medawix-report.mjs';
const call = async (body, o = {}) => { const r = { code: 0, h: {}, setHeader(k, v) { this.h[k] = v; }, status(c) { this.code = c; return this; }, json(j) { this.j = j; return this; } };
  await handler({ method: o.method || 'POST', headers: { origin: 'https://medawix.com', 'x-forwarded-for': '1.1.1.1', ...o.headers }, body }, r); return r; };
const sent = []; let ok = true;
process.env.TG_BOT_TOKEN = 'T'; process.env.TG_CHAT_ID = 'C';
globalThis.fetch = async (u, x) => { sent.push(JSON.parse(x.body)); return { status: ok ? 200 : 400, json: async () => ({ ok }) }; };
test.beforeEach(() => { sent.length = 0; ok = true; resetLimits(); });
test('البلاغ بيوصل تليجرام باسم الصنف، والـ HTML بيتنضف', async () => {
  const r = await call({ kind: 'price', item: 'Panadol <b>', slug: 'panadol-1x', text: 'السعر <i>120</i> & كده', reply: 'a@b.c' });
  assert.equal(r.code, 200); assert.equal(sent.length, 1); assert.equal(sent[0].chat_id, 'C');
  assert.match(sent[0].text, /سعر غلط[^]*Panadol &lt;b&gt;[^]*&lt;i&gt;120&lt;\/i&gt; &amp;[^]*a@b\.c[^]*medawix\.com\/#panadol-1x\n/);
});
test('المرفوض مابيتبعتش: موقع تاني، GET، فاضي، بوت، وأكتر من 5 فى 10 دقايق', async () => {
  assert.equal((await call({ text: 'hi there' }, { headers: { origin: 'https://evil.com' } })).code, 403); assert.equal((await call({ text: 'hi there' }, { headers: { origin: 'https://medawix.com.evil.com' } })).code, 403);
  assert.equal((await call({}, { method: 'GET' })).code, 405); assert.equal((await call({ text: ' ' })).code, 400); assert.equal((await call('zz')).code, 400);
  assert.equal((await call({ text: 'spam', website: 'x' })).code, 200); assert.equal(sent.length, 0);
  for (let i = 0; i < 5; i++) assert.equal((await call({ text: 'ok ' + i })).code, 200);
  assert.equal((await call({ text: 'ok 6' })).code, 429); assert.equal((await call({ text: 'ok' }, { headers: { 'x-forwarded-for': '2.2.2.2' } })).code, 200);
});
test('تليجرام وقع ← الزائر بيعرف إنها ماوصلتش', async () => { ok = false; assert.equal((await call({ text: 'سعر غلط' })).code, 502); });
test('مفيش رقم ولا واتساب للصيدلية فى سكربتات Medawix', () => { for (const f of ['drug-guide.js', 'medawix.js']) assert.doesNotMatch(readFileSync(new URL('../public/' + f, import.meta.url), 'utf8'), /wa\.me|201036181518|waGuide/); });
test('منع التكرار المتزامن والتحقق من حقول البلاغ قبل الإرسال',async()=>{
 const r={kind:'info',category:'pack',slug:'product-1',text:'حجم العبوة غير واضح',item:'Product 1'};
 for(const x of [{slug:'panadol-1"><x'},{category:'other-invalid'},{text:{}},{kind:'unknown'},{item:''},{text:'x'.repeat(601)}])
   assert.equal((await call({...r,...x})).code,400);
 assert.equal((await call(r,{headers:{'content-type':'text/plain'}})).code,415);
 assert.equal(sent.length,0);
 const both=await Promise.all([call(r),call(r)]);
 assert.ok(both.every(x=>x.code===200));assert.equal(sent.length,1);
 assert.match(sent[0].text,/حجم العبوة/);
 ok=false;const retry={...r,text:'تصحيح من العبوة'};
 assert.equal((await call(retry)).code,502);ok=true;
 assert.equal((await call(retry)).code,200);assert.equal(sent.length,3);
});
