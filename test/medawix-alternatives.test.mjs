// 28/12/2026 صفحات البدايل: كل صنف نفس المجموعة، والسعر القديم مايترتبش ولا يتقال «أرخص».
import test from 'node:test';
import conf from '../data/medawix-alternatives.json' with { type: 'json' };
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
    const mid = per[per.length >> 1]; for (const r of [...g.old, ...g.disp]) assert.ok(r.per ? r.per >= 0.6 * mid || conf.ok.includes(r.id) : !r.price || r.id, r.en);
  }
});
test('120 pages, one ingredient each, no suspicious pack or unverified low price shown', () => {
  const key = (p) => identOf(items.find((x) => x.id === p.id)).key; assert.equal(altPages.length, 120);
  for (const f of [(p) => p.slug, (p) => p.id, (p) => key(p).split('|')[0]]) assert.equal(new Set(altPages.map(f)).size, 120);
  for (const re of [/<title>(.*?)<\/title>/, /<h1>(.*?)<\/h1>/, /name="description" content="(.*?)"/]) assert.equal(new Set(altPages.map((p) => altPage(p.slug).match(re)[1])).size, 120, String(re));
  for (const p of altPages) {
    const g = groupOf(p), all = [...g.now, ...g.old, ...g.disp], h = altPage(p.slug), per = g.now.map((r) => r.per), mid = per[per.length >> 1];
    assert.match(p.slug, /^[a-z0-9-]+$/); assert.ok(g.now.filter((r) => !r.same).length >= 2, p.slug); assert.ok(!identOf(g.item).sensitive, p.slug);
    assert.ok(!all.some((r) => conf.skip.includes(r.id)), p.slug);
    for (const r of g.now) assert.ok(r.base || conf.ok.includes(r.id) || r.per >= 0.5 * mid, p.slug + ' ' + r.en);
    for (const r of all) if (r.price && !g.now.includes(r)) assert.ok(r.date, r.en); // مفيش سعر من غير تاريخ
    assert.doesNotMatch(h, /undefined|\bNaN\b|\[object|[qQ]uaniny|كواني[نى]/, p.slug); assert.match(h, /اسأل الصيدلي أو الدكتور قبل التبديل/);
    JSON.parse(h.match(/ld\+json">(.*?)<\/script>/)[1]); assert.equal((h.match(/<h1>/g) || []).length, 1);
  }
});
test('Dissolving forms (named only in Arabic in our catalog) are never ranked with plain tablets', () => {
  const at = (slug) => groupOf(altPages.find((p) => p.slug === slug));
  for (const [slug, id] of [['xarelto-10-tab', 2363], ['vonaspire-20-tab', 2907], ['concor-5-tab', 1946], ['starkoprex-5-tab', 2611]]) { const g = at(slug); assert.ok(g.disp.some((r) => r.id === id), slug); assert.ok(!g.now.some((r) => r.id === id), slug); }
});
test('Page answers first, is safe to share, and says ask before switching', () => {
  const h = altPage('augmentin-1g-tab'); assert.match(h, /<title>بديل أوجمنتين 1 جم[^<]*Medawix<\/title>/); assert.equal((h.match(/<h1>/g) || []).length, 1);
  assert.match(h, /rel="canonical" href="https:\/\/medawix\.com\/alternatives\/augmentin-1g-tab"/); assert.match(h, /اسأل الصيدلي أو الدكتور قبل التبديل/);
  assert.doesNotMatch(h, /undefined|\bNaN\b|\[object|[qQ]uaniny|كواني[نى]/); assert.equal(altPage('nope'), null); JSON.parse(h.match(/ld\+json">(.*?)<\/script>/)[1]);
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
