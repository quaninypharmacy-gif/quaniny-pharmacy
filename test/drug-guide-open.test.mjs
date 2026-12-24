import { test } from 'node:test';
import assert from 'node:assert/strict';
// 23/12/2026: الدليل اتفتح بموافقة الصيدلي. الصفحة لجوجل، وملفات البيانات noindex
const get = async (f) => (await import(f)).GET();
test('الدليل مفتوح للناس وجوجل من غير شريط تجربة', async () => {
  const r = await get('../app/medawix/route.js'), h = await r.text();
  assert.equal(r.status, 200); assert.match(h, /name="robots" content="index,follow"/); assert.doesNotMatch(h, /نسخة تجربة|للمعلومة فقط/);
  assert.match(await (await get('../app/products-sitemap.xml/route.js')).text(), /quaniny\.com\/medawix</);
});
test('ملفات البيانات شغالة وnoindex، وكل صف عندنا فيه رقم السلة', async () => {
  for (const f of ['data', 'market']) { const r = await get(`../app/medawix/${f}.json/route.js`); assert.equal(r.status, 200); assert.equal(r.headers.get('x-robots-tag'), 'noindex');
    if (f === 'data') { const rows = (await r.json()).rows; for (const x of rows) assert.ok(x[10] > 0, x[2]); assert.ok(rows.some((x) => /Vatika/.test(x[2])) && rows.some((x) => /Dabur Amla/.test(x[2])), 'كوزمتكس كوانيني'); } }
});
test('الدليل من غير سلة: مفيش زرار إضافة ولا طلب روشتة', async () => {
  const js = (await import('node:fs')).readFileSync(new URL('../public/drug-guide.js', import.meta.url), 'utf8');
  assert.doesNotMatch(js, /data-med=|أضف للسلة|mode=rx/); assert.match(js, /صفحة الصنف/); assert.doesNotMatch(js, /waAsk\(/); // waAsk بتقول للصيدلي «غير متوفر»
});
test('Medawix: الاسم فى الصفحة، والرابط القديم بيحوّل تحويل دائم', async () => {
  const h = await (await get('../app/medawix/route.js')).text();
  assert.match(h, /<title>[^<]*Medawix ميداويكس<\/title>/); assert.match(h, /rel="canonical" href="https:\/\/quaniny\.com\/medawix"/); assert.doesNotMatch(h, /\/drug-guide["#?/]/);
  const r = await (await import('../next.config.mjs')).default.redirects();
  for (const [a, b] of [['/drug-guide', '/medawix'], ['/drug-guide/:path*', '/medawix/:path*']]) assert.ok(r.some((x) => x.source === a && x.destination === b && x.permanent), a);
});
test('medawix.com وwww بيحوّلوا مؤقتًا على الصفحة، وquaniny.com مابيتأثرش', async () => {
  const r = (await (await import('../next.config.mjs')).default.redirects())[0], h = new RegExp(`^${r.has[0].value}$`);
  assert.equal(r.destination, 'https://quaniny.com/medawix'); assert.equal(r.permanent, false);
  for (const x of ['medawix.com', 'www.medawix.com']) assert.match(x, h);
  for (const x of ['quaniny.com', 'www.quaniny.com', 'medawixxcom', 'quaninypharmacy.vercel.app']) assert.doesNotMatch(x, h);
});
test('هوية Medawix على صفحتها بس، وصورها موجودة، وباقي الموقع بلوجو كوانيني', async () => {
  const { existsSync } = await import('node:fs'), h = await (await get('../app/medawix/route.js')).text(), { page } = await import('../lib/catalog/html.mjs');
  const f = [...h.matchAll(/\/assets\/medawix\/[\w.-]+/g)].map((x) => x[0]); assert.equal(new Set(f).size, 4);
  for (const x of f) assert.ok(existsSync(new URL('../public' + x, import.meta.url)), x);
  assert.match(h, /<h1[^>]*><img[^>]*alt="Medawix ميداويكس"/); assert.doesNotMatch(page({ path: '/x', title: 'x', description: 'x', body: '' }), /medawix/i);
});
