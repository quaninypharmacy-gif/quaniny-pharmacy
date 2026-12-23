import { test } from 'node:test';
import assert from 'node:assert/strict';
// 23/12/2026: الدليل اتفتح بموافقة الصيدلي. الصفحة لجوجل، وملفات البيانات noindex
const get = async (f) => (await import(f)).GET();
test('الدليل مفتوح للناس وجوجل من غير شريط تجربة', async () => {
  const r = await get('../app/drug-guide/route.js'), h = await r.text();
  assert.equal(r.status, 200); assert.match(h, /name="robots" content="index,follow"/); assert.doesNotMatch(h, /نسخة تجربة|للمعلومة فقط/);
  assert.match(await (await get('../app/products-sitemap.xml/route.js')).text(), /quaniny\.com\/drug-guide</);
});
test('ملفات البيانات شغالة وnoindex، وكل صف عندنا فيه رقم السلة', async () => {
  for (const f of ['data', 'market']) { const r = await get(`../app/drug-guide/${f}.json/route.js`); assert.equal(r.status, 200); assert.equal(r.headers.get('x-robots-tag'), 'noindex');
    if (f === 'data') { const rows = (await r.json()).rows; for (const x of rows) assert.ok(x[10] > 0, x[2]); assert.ok(rows.some((x) => /Vatika/.test(x[2])) && rows.some((x) => /Dabur Amla/.test(x[2])), 'كوزمتكس كوانيني'); } }
});
test('الدليل من غير سلة: مفيش زرار إضافة ولا طلب روشتة', async () => {
  const js = (await import('node:fs')).readFileSync(new URL('../public/drug-guide.js', import.meta.url), 'utf8');
  assert.doesNotMatch(js, /data-med=|أضف للسلة|mode=rx/); assert.match(js, /صفحة الصنف/); assert.doesNotMatch(js, /waAsk\(/); // waAsk بتقول للصيدلي «غير متوفر»
});
