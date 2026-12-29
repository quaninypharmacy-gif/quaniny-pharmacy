// 29/12/2026 صفحات التداخلات (تجربة): الكلام اقتباس من النشرة، محايد، ومن غير نصيحة من عندنا. وأدلة كوانيني المقابلة مسودات.
import test from 'node:test';
import assert from 'node:assert/strict';
import conf from '../data/medawix-interaction-pages.json' with { type: 'json' };
import file from '../data/medawix-interaction-quotes.json' with { type: 'json' };
import D from '../data/medawix-interactions.json' with { type: 'json' };
import guides from '../data/guides.json' with { type: 'json' };
import { interIndex, interOf, interPage, interPages, interPaths, thin } from '../lib/medawix/interaction-pages.mjs';
test('Every partner of the ingredient is shown exactly once, with a dated label quote', () => {
  const grouped = conf.groups.flatMap((g) => g[1].split(' ').map((k) => k.replace('_', ' '))); assert.deepEqual([...grouped].sort(), [...D.keys].sort());
  for (const p of interPages) {
    const g = interOf(p), shown = g.groups.flatMap((x) => x.cards.flatMap((c) => c.with)), pairs = Object.keys(D.pairs).filter((k) => k.split('|').includes(p.key)).map((k) => k.split('|').find((x) => x !== p.key));
    assert.deepEqual([...shown].sort(), pairs.sort(), p.slug); assert.equal(g.n, pairs.length);
    // كل اقتباس لازم يكون من نفس النشرة ونفس الزوج المتراجعين، وجواه كلام روشتتي المتراجع كله
    const norm = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim(); let n = 0;
    for (const [from, t, , w] of file.quotes[p.key]) for (const o of w) { n++; const seen = (D.pairs[p.key + '|' + o] || D.pairs[o + '|' + p.key]).find((x) => x[0] === from); assert.ok(seen && D.labels[from], p.slug + o);
      const full = norm(file.texts[t]); for (const part of D.texts[seen[2]].split('…').map(norm).filter((x) => x.length > 8)) assert.ok(full.includes(part), `${from} ${o}`); }
    assert.equal(n, Object.entries(D.pairs).filter(([k]) => k.split('|').includes(p.key)).reduce((s, [, v]) => s + v.length, 0), p.slug);
  }
});
test('150 pages, one per ingredient; near-empty ones are kept out of Google', () => {
  assert.equal(interPages.length, 150); assert.deepEqual(interPages.map((p) => p.key).sort(), [...D.keys].sort()); for (const p of interPages) assert.match(p.slug, /^[a-z0-9-]+$/);
  for (const p of interPages) assert.equal(/content="noindex,follow"/.test(interPage(p.slug)), interOf(p).n < 3, p.slug); assert.equal(interPaths.length, interPages.filter((p) => !thin(p)).length);
  const slugs = new Set(interPages.map((p) => p.slug)); for (const p of interPages) for (const m of interPage(p.slug).matchAll(/href="\/interactions\/([^"]+)"/g)) assert.ok(slugs.has(m[1]), m[1]);
});
test('Pages are neutral, unique, and never say safe', () => {
  for (const re of [/<title>(.*?)<\/title>/, /<h1>(.*?)<\/h1>/, /name="description" content="(.*?)"/]) assert.equal(new Set(interPages.map((p) => interPage(p.slug).match(re)[1])).size, interPages.length);
  const idx = interIndex();
  for (const h of [idx, ...interPages.map((p) => interPage(p.slug))]) {
    assert.doesNotMatch(h, /undefined|\bNaN\b|\[object|[qQ]uaniny|كواني[نى]|01036181518|wa\.me|[أا]?آمن/); assert.equal((h.match(/<h1>/g) || []).length, 1);
    for (const m of h.matchAll(/ld\+json">(.*?)<\/script>/g)) JSON.parse(m[1]);
  }
  for (const p of interPages) { const h = interPage(p.slug); assert.match(h, /مش معناها إنها مناسبة/); assert.ok(idx.includes(`href="/interactions/${p.slug}"`)); for (const m of h.matchAll(/class="mi-toc"[\s\S]*?<\/nav>/g)) for (const a of m[0].matchAll(/href="#([\w]+)"/g)) assert.ok(h.includes(`id="${a[1]}"`)); }
  assert.equal(interPage('nope'), null);
});
test('Own tab, routed on medawix.com only, home stays search only', async () => {
  const c = (await import('../next.config.mjs')).default, w = await c.rewrites(), r = await c.redirects(), home = await (await import('../app/medawix/route.js')).GET().text();
  assert.doesNotMatch(home.slice(home.indexOf('<main>'), home.indexOf('</main>')), /\/interactions/);
  for (const s of ['/interactions', '/interactions/:slug']) assert.ok(w.beforeFiles.some((x) => x.source === s && x.destination === '/medawix' + s && x.has));
  const out = new RegExp('^/' + r.find((x) => x.source.startsWith('/:path((?!')).source.slice('/:path('.length, -1) + '$');
  for (const p of ['/interactions', ...interPaths]) assert.ok(!out.test(p), p); assert.ok(out.test('/interactions/a/b'));
  assert.ok(r.some((x) => x.source === '/medawix/interactions/:slug' && x.destination === '/products' && new RegExp('^' + x.has[0].value + '$').test('quaniny.com')));
  const s = await (await import('../app/medawix/sitemap.xml/route.js')).GET().text(); for (const p of interPaths) assert.ok(s.includes(`https://medawix.com${p}<`));
});
test('Matching pharmacy guides answer the patient in Arabic, sell nothing, and cite sources', () => {
  for (const slug of ['pain-relievers-pregnancy', 'blood-pressure-medicines-pregnancy', 'medicines-not-to-mix']) {
    const g = guides.guides.find((x) => x.slug === slug), t = JSON.stringify(g); assert.deepEqual(g.products, []); assert.equal(g.sections.at(-1).h2, 'المصادر');
    assert.doesNotMatch(t, /[mM]edawix|ميداويكس|آمن|\d+\s*(?:مجم|ملجم|mg)/); assert.ok(g.title.length <= 85 && g.description.length <= 190, slug);
    for (const s of g.related) assert.ok(guides.guides.some((x) => x.slug === s), s);
  }
});
