// 31/12/2026 صفحات العبوات: السعر المؤكد بس، من غير صفحات مكررة، وكل صفحة ليها لينك من صفحة ثابتة.
import test from 'node:test';
import assert from 'node:assert/strict';
import file from '../data/medawix-packs.json' with { type: 'json' };
import { altIndex, altPages, altPaths } from '../lib/medawix/alternatives.mjs';
import { ingredientLinks, ingredientPage, ingredientPages, packPage, packPaths, packs, unsure } from '../lib/medawix/packs.mjs';
import { getItem, identOf, meta } from '../lib/catalog/data.mjs';
const listed = file.batches.flatMap((b) => b.slugs), html = new Map(packs.map((it) => [it.slug, packPage(it.slug)])), ing = new Map(ingredientPages.map((p) => [p.slug, ingredientPage(p.slug)]));
const ld = (h) => JSON.parse(h.match(/ld\+json">(.*?)<\/script>/)[1])['@graph'];
test('no URL is listed twice or collides with another page', () => {
  assert.equal(new Set(listed).size, listed.length); const all = [...altPaths, ...packPaths]; assert.equal(new Set(all).size, all.length);
  for (const p of all) assert.match(p, /^\/alternatives\/[a-z0-9-]+$/);
  const base = new Set(altPages.map((p) => p.id)); for (const it of packs) assert.ok(!base.has(it.id), it.slug);
});
test('every pack page shows the catalog price, its date and one h1, and is unique', () => {
  for (const re of [/<title>(.*?)<\/title>/, /<h1>(.*?)<\/h1>/]) { const seen = new Map(); for (const [s, h] of html) { const t = h.match(re)[1]; assert.ok(!seen.has(t), `${s} = ${seen.get(t)}: ${t}`); seen.set(t, s); } }
  for (const [s, h] of html) { const it = getItem(s), o = ld(h).find((x) => x['@type'] === 'Product').offers;
    assert.equal(o.price, it.price); assert.equal(o.priceCurrency, 'EGP'); assert.equal(o.availability, undefined);
    assert.ok(h.includes(`rel="canonical" href="https://medawix.com/alternatives/${s}"`)); assert.match(h.match(/ma-lead">(.*?)<\/p>/)[1], /العلبة بـ/);
    assert.equal(h.match(/<h1>/g).length, 1); assert.match(h, /الدكتور/); assert.doesNotMatch(h, /undefined|\bNaN\b|\[object|Infinity|[qQ]uaniny|كواني[نى]|<dd[^>]*>\s*<\/dd>/, s); }
});
test('no sensitive medicine is ranked by price in a batch, and reviewed mismatches stay out', () => {
  for (const it of packs) { assert.ok(!identOf(it).sensitive, it.slug); assert.ok(!unsure.has(it.id), `سعر محتاج تأكيد: ${it.slug}`); for (const x of it.alternative_exclude_ids || []) { const o = getItem(it.slug), h = html.get(o.slug), other = [...packs].find((p) => p.id === x); if (other) assert.ok(!h.includes(`href="/alternatives/${other.slug}"`), it.slug); } }
});
test('each pack is linked from its ingredient page, and each ingredient page from the index', async () => {
  const all = [...ing.values()].join(''), index = altIndex(ingredientLinks()), sm = await (await import('../app/medawix/sitemap.xml/route.js')).GET().text();
  for (const it of packs) if (identOf(it).key) assert.ok(all.includes(`href="/alternatives/${it.slug}"`), it.slug);
  for (const [s, h] of ing) { assert.ok(index.includes(`/alternatives/${s}"`), s); assert.doesNotMatch(h, /undefined|\bNaN\b|Infinity|[qQ]uaniny|كواني[نى]/, s); }
  for (const p of packPaths) assert.ok(sm.includes(`https://medawix.com${p}</loc><lastmod>${meta.price_updated_at}<`), p);
});
test('an antibiotic page carries the antibiotic warning, and an unconfirmed price is not printed', () => {
  assert.match(packPage(packs.find((it) => it.active_ingredient === 'Azithromycin').slug), /مضاد حيوي/); assert.match(ing.get('azithromycin-prices'), /مضاد حيوي/);
  for (const p of ingredientPages) for (const it of p.items) if (unsure.has(it.id)) { const row = ing.get(p.slug).split('</li>').find((x) => x.includes(`dir="ltr">${it.name_en.replace('&', '&amp;')}</small>`)); if (row) assert.match(row, /محتاج تأكيد/, it.slug); }
});
test('the price is in the title, and is the same price shown on the page', () => {
  for (const [s, h] of html) { const it = getItem(s), t = h.match(/<title>(.*?)<\/title>/)[1], p = `${new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 }).format(it.price)} جنيه`; assert.ok(t.includes(`: ${p}`), t); assert.ok(h.match(/ma-lead">(.*?)<\/p>/)[1].includes(p), s); }
});
test('monthly archive: real increases of that month only, routed on medawix.com, linked and in the sitemap', async () => {
  const { archive, insights, months } = await import('../lib/medawix/insights.mjs'), { observations } = await import('../lib/medawix/price-history.mjs');
  const data = JSON.parse((await import('node:fs')).readFileSync('data/medawix-insights.json', 'utf8')), all = months(data), sm = await (await import('../app/medawix/sitemap.xml/route.js')).GET().text();
  assert.ok(all.includes('2026-12')); assert.equal(archive(data, '2026-11'), null);
  for (const m of all) { const h = archive(data, m), want = observations(data).filter((x) => x.day.startsWith(m) && x.current > x.previous);
    assert.equal((h.match(/<tr data-kind="up"/g) || []).length, want.length); assert.doesNotMatch(h, /data-kind="down"|undefined|NaN|[qQ]uaniny|كواني[نى]/); assert.equal(h.match(/<h1/g).length, 1);
    assert.ok(insights(data).includes(`href="/insights/${m}"`)); assert.ok(sm.includes(`https://medawix.com/insights/${m}</loc><lastmod>`)); }
  const c = (await import('../next.config.mjs')).default, r = await c.redirects(), w = (await c.rewrites()).beforeFiles;
  const out = r.find((x) => x.source.startsWith('/:path((?!')).source.match(/^\/:path\((.*)\)$/)[1], blocked = new RegExp(`^${out}$`);
  assert.ok(!blocked.test('insights/2026-12')); assert.ok(blocked.test('insights/x')); assert.ok(blocked.test('products')); assert.ok(w.some((x) => x.source === '/insights/:month'));
});
