import { test } from 'node:test';
import assert from 'node:assert/strict';
// 23/12/2026: الدليل اتفتح بموافقة الصيدلي. الصفحة لجوجل، وملفات البيانات noindex
const get = async (f) => (await import(f)).GET();
test('نص الأسئلة والبيانات المنظمة واحد ومحرك البحث قبل الدليل', async () => {
  const html = await (await get('../app/medawix/route.js')).text();
  assert.match(html, /href="\/about#faq"/);
  assert.doesNotMatch(html, /FAQPage/);
  const about = await (await get('../app/medawix/about/route.js')).text();
  const schema = JSON.parse(about.match(/<script type="application\/ld\+json">([^<]+)<\/script>/)[1]);
  const faq = schema.mainEntity;
  assert.equal(schema['@type'],'FAQPage'); assert.equal(faq.length,8);
  assert.deepEqual(faq.map(o => [o.name, o.acceptedAnswer.text]),
    [...about.matchAll(/<details><summary>([^<]+)<\/summary><p>([^<]+)<\/p><\/details>/g)].map(m => m.slice(1)));
  assert.match(html, /medawix-search\.js" defer.*drug-guide\.js" defer/);
});
test('الدليل مفتوح للناس وجوجل من غير شريط تجربة', async () => {
  const r = await get('../app/medawix/route.js'), h = await r.text();
  assert.equal(r.status, 200); assert.match(h, /name="robots" content="index,follow"/); assert.doesNotMatch(h, /نسخة تجربة|للمعلومة فقط/);
});
test('ملفات البيانات شغالة وnoindex، وكل صف عندنا فيه رقم السلة', async () => {
  for (const f of ['data', 'market']) { const r = await get(`../app/medawix/${f}.json/route.js`); assert.equal(r.status, 200); assert.equal(r.headers.get('x-robots-tag'), 'noindex');
    if (f === 'data') { const rows = (await r.json()).rows; for (const x of rows) assert.ok(x[10] > 0, x[2]); assert.ok(rows.some((x) => /Vatika/.test(x[2])) && rows.some((x) => /Dabur Amla/.test(x[2])), 'كوزمتكس كوانيني'); } }
});
test('الدليل من غير سلة: مفيش زرار إضافة ولا طلب روشتة', async () => {
  const js = (await import('node:fs')).readFileSync(new URL('../public/drug-guide.js', import.meta.url), 'utf8');
  assert.doesNotMatch(js, /data-med=|أضف للسلة|mode=rx/); assert.doesNotMatch(js, /waAsk\(/); // waAsk بتقول للصيدلي «غير متوفر»
});
const cfg = async () => (await import('../next.config.mjs')).default;
// نفس مطابقة Next للـ source والـ host، عشان نختبر القواعد من غير سيرفر
const hit = (rules, h, p) => rules.find((r) => (r.has || []).every((x) => new RegExp(`^${x.value}$`).test(h)) && !(r.missing || []).some((x) => new RegExp(`^${x.value}$`).test(h)) &&
  new RegExp('^' + r.source.replace(/\/:\w+\*/g, '(?:/.*)?').replace(/:\w+(?=\()/g, '') + '$').test(p));
test('medawix.com موقع لوحده: صفحاته بهويته ومن غير قايمة ولا سلة كوانيني', async () => {
  const { existsSync } = await import('node:fs'), { mwPaths } = await import('../lib/medawix/html.mjs');
  for (const p of mwPaths) { const h = await (await get(`../app/medawix${p === '/' ? '' : p}/route.js`)).text();
    assert.ok(h.includes(`rel="canonical" href="https://medawix.com${p}"`), p); assert.match(h, p==='/' ? /<title>أسعار الأدوية[^<]*Medawix/ : /<title>[^<]*Medawix/); assert.equal(h.match(/<h1/g).length, 1, p);
    assert.doesNotMatch(h, /chrome\(|\/cart|catalog\.js|href="\/(products|delivery|insurance)/, p);
    assert.doesNotMatch(h, /wa[.]me|01036181518|كوانين[يى]|quaniny[.]com|شبين القناطر/i, p);
    if (p === '/privacy') assert.match(h, /href="\/contact"/);
    if (p === '/' || p === '/about') assert.match(h, /كتالوج صيدلية محلية/);
    for (const [x] of h.matchAll(/\/assets\/medawix\/[\w.-]+/g)) assert.ok(existsSync(new URL('../public' + x, import.meta.url)), x); }
  const sm = await (await get('../app/medawix/sitemap.xml/route.js')).text(); assert.equal(sm.match(/<loc>https:\/\/medawix\.com\//g).length, mwPaths.length + (await import('../lib/medawix/alternatives.mjs')).altPaths.length + (await import('../lib/medawix/interaction-pages.mjs')).interPaths.length + (await import('../lib/medawix/packs.mjs')).packPaths.length + (await import('../lib/medawix/insights.mjs')).months(JSON.parse((await import('node:fs')).readFileSync('data/medawix-insights.json', 'utf8'))).length);
  assert.match(await (await get('../app/medawix/robots.txt/route.js')).text(), /Sitemap: https:\/\/medawix\.com\/sitemap\.xml/);
  assert.doesNotMatch(await (await get('../app/products-sitemap.xml/route.js')).text(), /medawix/);
});
test('تفاصيل الصنف من غير ترويج لصيدلية أو رابط متجر', async () => {
  const js = (await import('node:fs')).readFileSync(new URL('../public/drug-guide.js', import.meta.url), 'utf8');
  assert.doesNotMatch(js, /quaniny[.]com|صيدلية كوانين[يى]|href="\/products/i);
});
test('فصل الدومينين: كل دومين بيقدّم صفحاته بس', async () => {
  const c = await cfg(), rd = await c.redirects(), rw = (await c.rewrites()).beforeFiles, M = 'medawix.com', Q = 'quaniny.com';
  for (const p of ['/cart', '/products/x-1', '/delivery', '/api/order', '/insurance/dms']) { assert.equal(hit(rd, M, p)?.destination, '/', p); assert.equal(hit(rd, Q, p), undefined, p); }
  for (const p of ['/', '/about', '/contact', '/privacy', '/medawix/data.json', '/drug-guide.js', '/medawix-search.js', '/app.js', '/medawix.css', '/robots.txt', '/sitemap.xml', '/assets/medawix/og.jpg', '/api/medawix-report', '/medawix.js']) assert.equal(hit(rd, M, p), undefined, p);
  assert.equal(hit(rw, M, '/').destination, '/medawix'); assert.equal(hit(rw, M, '/privacy').destination, '/medawix/privacy');
  assert.equal(hit(rw, Q, '/').destination, '/index.html'); assert.equal(hit(rw, Q, '/privacy').destination, '/privacy.html');
  assert.equal(hit(rd, Q, '/medawix').destination, '/products'); assert.equal(hit(rd, M, '/medawix').destination, '/'); assert.equal(hit(rd, Q, '/medawix/data.json'), undefined);
  assert.equal(hit(rd, Q, '/drug-guide').destination, '/products'); assert.match(hit(rd, 'www.medawix.com', '/about').destination, /^https:\/\/medawix\.com/);
});
test('البدايل: السعر المحدّث الأول ثم التقريبي، وجوه كل قسم من الأرخص بسعر الوحدة', async () => {
  const m = { exports: {} }; new Function('module', (await import('node:fs')).readFileSync(new URL('../public/drug-guide.js', import.meta.url), 'utf8'))(m);
  const ours = { i: 1, price: 100, n: 10 }, mkt = { i: 2, price: 60, n: 10, market: true }, big = { i: 3, price: 90, n: 30, market: true }, unk = { i: 4, price: 5, n: 0, market: true }, d = { i: 0, price: 80, n: 10, alts: [ours], mk: [mkt, big, unk, ours] }; d.mk.push(d);
  assert.deepEqual(m.exports.altsOf(d).map((x) => x.i), [1, 3, 2, 4]);
});
