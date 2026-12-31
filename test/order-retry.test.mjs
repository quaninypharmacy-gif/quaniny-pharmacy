import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
process.env.TG_BOT_TOKEN='test'; process.env.TG_CHAT_ID='test';
process.env.SUPABASE_URL='https://db.invalid'; process.env.SUPABASE_SERVICE_KEY='test';
let storageDown=false;
const db = new Map();
let sends = 0, failure = false;
globalThis.fetch = async (url, options) => {
  const u = new URL(url);
  if (u.hostname === 'api.telegram.org') {
    sends++;
    return { json: async () => ({ ok: !failure }) };
  }
  if (u.hostname === 'db.invalid') {
    if (options.method !== 'POST') {
      const row = db.get(u.searchParams.get('order_no').slice(3));
      return { ok: true, json: async () => row ? [row] : [] };
    }
    if(storageDown)return {ok:false,status:503};
    const row = JSON.parse(options.body);
    if (db.has(row.order_no)) return { status: 409, ok: false };
    db.set(row.order_no, row);
    return { status: 201, ok: true };
  }
  assert.equal(u.hostname, 'quaniny-images.pages.dev');
  return { ok: true, json: async () => ({ v:2, checked_at:new Date().toISOString(), out:[] }) };
};
const { default: handler } = await import('../lib/api/order.mjs');
const payload = () => ({ name: 'اختبار', phone: '01000000000', address: 'عنوان اختبار', attempt: randomUUID().replaceAll('-',''), items: [{id:'m2',qty:1}] });
async function order(body) {
  const res = { setHeader(){}, status(code){ this.code=code; return this; }, json(data){ this.data=data; } };
  await handler({ method:'POST', body },res);
  return res;
}
test('حدود السلة لا يتم اختصارها عند الحفظ',async()=>{
  const body=payload();
  for(const qty of [0,100,1.5,-1]) {
    const res=await order({...body,items:[{id:'m2',qty}]});
    assert.equal(res.code,400);assert.equal(res.data.error,'cart_limits');
  }
  assert.equal((await order({...body,items:Array(41).fill(body.items[0])})).code,400);
  assert.equal(db.size,0);
  const limit=await order({...body,items:[{id:'m2',qty:99}]});
  assert.equal(db.get(limit.data.orderNo).items[0].qty,99);
});
test('نفس المحاولة مرتين بالتوازي تستخدم قيد الرقم الفريد وإيصال واحد',async()=>{
  const body=payload(), before=db.size, n=sends;
  const [a,b]=await Promise.all([order(body),order(body)]);
  assert.equal(a.code,200);assert.equal(b.code,200);
  assert.equal(a.data.orderNo,b.data.orderNo);assert.equal(a.data.total,b.data.total);
  assert.equal(db.size,before+1);assert.equal(sends,n+1);
  assert.notEqual((await order({...body,items:[{id:'m2',qty:2}]})).data.orderNo,a.data.orderNo);
  assert.notEqual((await order(payload())).data.orderNo,a.data.orderNo);
});
test('فشل إشعار طلب محفوظ يرجع إيصال مع طلب الاتصال ولا يضاعف الطلب',async()=>{
  const body=payload(), before=db.size;
  failure=true;
  const res=await order(body);
  failure=false;
  assert.equal(res.code,200);assert.ok(res.data.contactRequired);
  const replay=await order({...body,retry:true});
  assert.equal(replay.data.orderNo,res.data.orderNo);assert.ok(replay.data.replay);
  assert.equal(db.size,before+1);
});

test('Q01 manual review, then same receipt on recovery and replay',async()=>{
 const b=payload(),n=db.size;storageDown=true;
 const r=await order(b);storageDown=false;
 assert.equal(r.code,202);assert.equal(r.data.ok,false);assert(r.data.manualReview&&r.data.contactRequired);assert.equal(db.size,n);
 const saved=await order({...b,retry:true}), replay=await order({...b,retry:true});
 assert.equal(r.data.orderNo,saved.data.orderNo);assert.equal(saved.data.orderNo,replay.data.orderNo);
 assert(replay.data.replay);assert.equal(db.size,n+1);
});
test('Q01 both channels fail: do not display successful receipt',async()=>{
 const b=payload(),n=db.size;storageDown=true;failure=true;
 const r=await order(b);failure=storageDown=false;
 assert.equal(r.code,502);assert(!r.data.ok);assert(r.data.orderNo);assert.equal(db.size,n);
});
