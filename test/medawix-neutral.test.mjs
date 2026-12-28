// 25/12/2026 الموقع محايد: مفيش اسم الصيدلية فى أي حاجة المتصفح بيحمّلها من medawix.com (صفحات، سكربتات، بيانات، روابط صور).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const NAME = /quaniny|كواني[نى]/i;
const routes = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? routes(join(d, e.name)) : e.name === 'route.js' ? [join(d, e.name)] : []);
test('كل صفحات وملفات Medawix والسكربتات اللي بتحمّلها من غير اسم الصيدلية', async () => {
  const files = new Set(); let n = 0;
  for (const f of routes(join(root, 'app/medawix'))) {
    const m = await import('file:///' + f.replace(/\\/g, '/')); if (!m.GET) continue;
    const body = await (await m.GET(new Request('https://medawix.com/'), { params: m.generateStaticParams ? m.generateStaticParams()[0] : {} })).text(); n++;
    const hit = body.match(new RegExp('.{0,60}(?:' + NAME.source + ').{0,60}', 'i')); assert.equal(hit && hit[0], null, f);
    for (const x of body.matchAll(/(?:src|href)="\/([\w./-]+\.(?:js|css|svg))"/g)) files.add(x[1]);
  }
  assert.ok(n >= 8, 'صفحات: ' + n); assert.ok(files.has('medawix-track.js') && files.has('drug-guide.js') && !files.has('app.js'));
  for (const f of files) { assert.ok(existsSync(join(root, 'public', f)), f); assert.doesNotMatch(readFileSync(join(root, 'public', f), 'utf8'), NAME, f); }
});
test('العدّاد على medawix.com بس ومن غير اسم الدوا فى العنوان', async () => {
  const vm = await import('node:vm'), src = readFileSync(join(root, 'public/medawix-track.js'), 'utf8');
  const run = (href) => { const s = [], w = {}; const c = vm.createContext({ window: w, dataLayer: [], URL, location: new URL(href), document: { referrer: '', createElement: () => ({}), head: { appendChild: (x) => s.push(x.src) } } }); w.dataLayer = c.dataLayer; vm.runInContext(src, c); return { s, d: [...c.dataLayer].map((a) => [...a]) }; };
  assert.equal(run('http://medawix.localhost:8128/').s.length, 0);
  const r = run('https://medawix.com/?q=xanax&utm_source=a#x'); assert.equal(r.s.length, 1); assert.equal(r.d[1][2].page_location, 'https://medawix.com/?utm_source=a');
});
