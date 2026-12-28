// 28/12/2026 صفحات البدايل: كل صنف نفس المجموعة، والسعر القديم مايترتبش ولا يتقال «أرخص».
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { altIndex, altPage, altPages, altPaths, groupOf } from '../lib/medawix/alternatives.mjs';
import { items, identOf, meta } from '../lib/catalog/data.mjs';
test('Ranked rows are current, same group, cheapest unit first; old prices stay apart', () => {
  for (const p of altPages) {
    const g = groupOf(p), key = identOf(items.find((x) => x.id === p.id)).key, per = g.now.map((r) => r.per);
    assert.ok(g.base.base); assert.deepEqual(per, [...per].sort((a, b) => a - b));
    for (const r of g.now) { assert.ok(r.date >= meta.price_updated_at && r.price > 0 && Math.abs(r.price / r.n - r.per) < 0.01, r.en); const own = items.find((x) => x.slug === r.slug); if (own) assert.equal(identOf(own).key, key); }
    const all = [...g.now, ...g.old, ...g.disp].map((r) => r.slug); assert.equal(new Set(all).size, all.length, 'no item twice');
    const mid = per[per.length >> 1]; for (const r of [...g.old, ...g.disp]) assert.ok(r.per ? r.per >= 0.6 * mid : !r.price, r.en);
  }
});
test('Page answers first, is safe to share, and says ask before switching', () => {
  const h = altPage('augmentin-1g-tab'); assert.match(h, /<title>بديل أوجمنتين 1 جم[^<]*Medawix<\/title>/); assert.equal((h.match(/<h1>/g) || []).length, 1);
  assert.match(h, /rel="canonical" href="https:\/\/medawix\.com\/alternatives\/augmentin-1g-tab"/); assert.match(h, /اسأل الصيدلي أو الدكتور قبل التبديل/);
  assert.doesNotMatch(h, /undefined|NaN|\[object|quaniny|كواني[نى]/i); assert.equal(altPage('nope'), null); JSON.parse(h.match(/ld\+json">(.*?)<\/script>/)[1]);
  for (const m of h.matchAll(/href="(\/[\w-]+\.css)"/g)) assert.ok(existsSync('public' + m[1]));
});
test('Pages live in their own tab; the home page stays search only', async () => {
  const home = await (await import('../app/medawix/route.js')).GET().text(), main = home.slice(home.indexOf('<main>'), home.indexOf('</main>')), idx = altIndex();
  assert.doesNotMatch(main, /\/alternatives/); assert.match(main, /id="dgq"/);
  for (const p of altPaths) assert.ok(idx.includes(`href="${p}"`));
  assert.match(altPage('augmentin-1g-tab'), /href="\/alternatives" aria-current="page"/);
});
test('Medawix routes the page, keeps the pharmacy pages out, and lists it in the sitemap', async () => {
  const c = (await import('../next.config.mjs')).default, w = await c.rewrites(), r = await c.redirects();
  assert.ok(w.beforeFiles.some((x) => x.source === '/alternatives/:slug' && x.destination === '/medawix/alternatives/:slug' && x.has));
  const out = new RegExp('^/' + r.find((x) => x.source.startsWith('/:path((?!')).source.slice('/:path('.length, -1) + '$');
  assert.ok(!out.test(altPaths[0])); for (const p of ['/cart', '/products/x', '/alternatives/a/b']) assert.ok(out.test(p), p);
  assert.ok(r.some((x) => x.source === '/medawix/alternatives/:slug' && x.destination === '/products' && new RegExp('^' + x.has[0].value + '$').test('quaniny.com')));
  const s = await (await import('../app/medawix/sitemap.xml/route.js')).GET().text(); for (const p of altPaths) assert.ok(s.includes(`https://medawix.com${p}<`));
});
