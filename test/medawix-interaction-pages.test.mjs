// 29/12/2026 صفحات التداخلات (تجربة): الكلام اقتباس من النشرة، محايد، ومن غير نصيحة من عندنا. وأدلة كوانيني المقابلة مسودات.
import test from 'node:test';
import assert from 'node:assert/strict';
import conf from '../data/medawix-interaction-pages.json' with { type: 'json' };
import file from '../data/medawix-interaction-quotes.json' with { type: 'json' };
import D from '../data/medawix-interactions.json' with { type: 'json' };
import guides from '../data/guides.json' with { type: 'json' };
import { interIndex, interOf, interPage, interPages, interPaths } from '../lib/medawix/interaction-pages.mjs';
test('Every partner of the ingredient is shown exactly once, with a dated label quote', () => {
  const grouped = conf.groups.flatMap((g) => g[1].split(' ').map((k) => k.replace('_', ' '))); assert.deepEqual([...grouped].sort(), [...D.keys].sort());
  for (const p of interPages) {
    const g = interOf(p), shown = g.groups.flatMap((x) => x.cards.flatMap((c) => c.with)), pairs = Object.keys(D.pairs).filter((k) => k.split('|').includes(p.key)).map((k) => k.split('|').find((x) => x !== p.key));
    assert.deepEqual([...shown].sort(), pairs.sort(), p.slug); assert.equal(g.n, pairs.length);
    for (const q of file.quotes[p.key]) { assert.ok(q.q.length > 5 && D.labels[q.from], p.slug); assert.ok(q.from === p.key || q.with.includes(q.from)); }
  }
});
test('Pages are neutral, unique, and never say safe', () => {
  for (const re of [/<title>(.*?)<\/title>/, /<h1>(.*?)<\/h1>/, /name="description" content="(.*?)"/]) assert.equal(new Set(interPages.map((p) => interPage(p.slug).match(re)[1])).size, interPages.length);
  for (const h of [interIndex(), ...interPages.map((p) => interPage(p.slug))]) {
    assert.doesNotMatch(h, /undefined|\bNaN\b|\[object|[qQ]uaniny|كواني[نى]|01036181518|wa\.me|[أا]?آمن/); assert.equal((h.match(/<h1>/g) || []).length, 1);
    for (const m of h.matchAll(/ld\+json">(.*?)<\/script>/g)) JSON.parse(m[1]);
  }
  for (const p of interPages) { const h = interPage(p.slug); assert.match(h, /مش معناها إنها مناسبة/); for (const m of h.matchAll(/class="mi-toc"[\s\S]*?<\/nav>/g)) for (const a of m[0].matchAll(/href="#([\w]+)"/g)) assert.ok(h.includes(`id="${a[1]}"`)); }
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
