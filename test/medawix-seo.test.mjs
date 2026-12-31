// 31/12/2026 سيو Medawix: تواريخ sitemap حقيقية، وروابط داخلية شغالة، والصفحة الشخصية برة الفهرس.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { altPage, altPages, altPaths, groupOf, relatedOf } from '../lib/medawix/alternatives.mjs';
import { interPages } from '../lib/medawix/interaction-pages.mjs';
import { meta } from '../lib/catalog/data.mjs';
test('sitemap dates come from the data and are never invented', async () => {
  const s = await (await import('../app/medawix/sitemap.xml/route.js')).GET().text(), rows = [...s.matchAll(/<url><loc>https:\/\/medawix\.com(.*?)<\/loc>(?:<lastmod>(.*?)<\/lastmod>)?<\/url>/g)];
  assert.equal(rows.length, s.match(/<loc>/g).length);
  const at = Object.fromEntries(rows.map((r) => [r[1], r[2]]));
  for (const r of rows) if (r[2]) assert.match(r[2], /^\d{4}-\d\d-\d\d$/, r[1]);
  for (const p of altPaths) assert.equal(at[p], meta.price_updated_at);
  for (const p of ['/insights', '/shortages', '/arrivals']) assert.ok(at[p], p);
  for (const p of ['/', '/about', '/privacy']) assert.equal(at[p], undefined, p);
  assert.ok(!('/favorites' in at));
});
test('related links exist, never point to the page itself, and share an ingredient', () => {
  const alt = new Set(altPaths), inter = new Set(interPages.map((p) => '/interactions/' + p.slug)); let linked = 0;
  for (const p of altPages) {
    const h = altPage(p.slug), i = h.indexOf('<h2>صفحات ليها علاقة</h2>'), { alts, inters } = relatedOf(p);
    assert.equal(i > 0, alts.length + inters.length > 0, p.slug); if (i < 0) continue; linked++;
    const links = [...h.slice(i, h.indexOf('</ul>', i)).matchAll(/href="(.*?)"/g)].map((m) => m[1]);
    assert.equal(links.length, alts.length + inters.length);
    for (const l of links) assert.ok((alt.has(l) || inter.has(l)) && l !== '/alternatives/' + p.slug, l);
  }
  assert.ok(linked > 50, 'linked: ' + linked);
});
test('alternatives page states the pack price and dates its schema', () => {
  for (const p of altPages) {
    const h = altPage(p.slug), b = groupOf(p).base, g = JSON.parse(h.match(/ld\+json">(.*?)<\/script>/)[1])['@graph'];
    assert.ok(b.price > 0 && h.match(/<p class="ma-lead">(.*?)<\/p>/)[1].includes('(العلبة '), p.slug);
    assert.equal(g.find((x) => x['@type'] === 'MedicalWebPage').dateModified, meta.price_updated_at);
    assert.ok(h.match(/<title>(.*?)<\/title>/)[1].length <= 85, p.slug);
  }
});
test('favorites is noindex, home is indexable and its logo exists', async () => {
  const get = async (f) => (await (await import(f)).GET()).text();
  assert.match(await get('../app/medawix/favorites/route.js'), /name="robots" content="noindex,follow"/);
  const home = await get('../app/medawix/route.js'); assert.match(home, /name="robots" content="index,follow"/);
  assert.ok(existsSync('public' + home.match(/"logo":"https:\/\/medawix\.com(.*?)"/)[1]));
});
test('pack images are named and no fact is shown empty', () => {
  for (const p of altPages) { const h = altPage(p.slug); assert.doesNotMatch(h, /<dd[^>]*>\s*<\/dd>/, p.slug); assert.doesNotMatch(h, /<img[^>]+alt="(?:علبة )?"/, p.slug); }
});
