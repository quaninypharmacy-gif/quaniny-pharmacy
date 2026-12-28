// 28/12/2026 Medawix من غير نت: البصمة، وتخزين الأسعار كمجموعة واحدة، والإيقاف.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash, webcrypto } from 'node:crypto';
import vm from 'node:vm';
import { versionOf } from '../lib/medawix/offline.mjs';
import { FONTS_URL } from '../lib/catalog/fonts.mjs';
import { mwPaths } from '../lib/medawix/html.mjs';
const code = readFileSync('public/medawix-sw.js', 'utf8'), D = '/medawix/data.json', M = '/medawix/market.json';
const sha = (x) => createHash('sha256').update(x).digest('hex');
test('Worker files stay neutral', () => { for (const f of ['medawix-sw', 'medawix-offline']) assert.doesNotMatch(readFileSync(`public/${f}.js`, 'utf8'), /quaniny|كواني[نى]/i); });
test('Version card covers every page, script and price file, with the real hashes', async () => {
  const get = async (p) => (await (await import(`../app/medawix/${p}/route.js`)).GET()).text(), ver = JSON.parse(await get('version.json'));
  assert.deepEqual([...ver.pages].sort(), [...new Set([...mwPaths, '/favorites'])].sort());
  for (const f of ['data', 'market', 'market-more', 'compare', 'watch']) assert.equal(ver.files[`/medawix/${f}.json`], sha(await get(f + '.json')));
  for (const f of ['/drug-guide.js', '/medawix-search.js', '/medawix-notebook.js', '/medawix-share.js', '/medawix.css', '/assets/medawix/hero-640.webp']) assert.equal(ver.files[f], sha(readFileSync('public' + f)));
  assert.ok(code.includes(`'${FONTS_URL}'`)); assert.match(await get('calculator'), /\/medawix-offline\.js/);
});
test('Version changes with a price, a page or a script; data id changes with prices only', () => {
  const of = (o) => versionOf({ pages: { '/': '<script src="/a.js">' }, data: { [D]: '1' }, read: () => 'x', date: 'd', ...o }), a = of({});
  assert.equal(of({}).v, a.v);
  const p = of({ data: { [D]: '2' } }), s = of({ read: () => 'y' }), h = of({ pages: { '/': '<b><script src="/a.js">' } });
  assert.notEqual(p.data, a.data); assert.notEqual(p.v, a.v);
  for (const x of [s, h]) { assert.equal(x.data, a.data); assert.notEqual(x.v, a.v); }
});
// متصفح صغير: مخازن + شبكة نتحكم فيها
function browser() {
  const stores = new Map(), on = {}, net = { up: true, site: {}, ver: null, log: [], lie: null }, posts = []; let gone = false;
  const key = (k) => typeof k === 'string' ? k : k.url;
  const open = async (n) => { if (!stores.has(n)) stores.set(n, new Map()); const s = stores.get(n); return { match: async (k) => s.get(key(k))?.clone(), put: async (k, r) => { s.set(key(k), r); } }; };
  const caches = { open, has: async (n) => stores.has(n), keys: async () => [...stores.keys()], delete: async (n) => stores.delete(n), match: async (k, o) => stores.get(o.cacheName)?.get(k)?.clone() };
  const fetch = async (r) => {
    const u = key(r), p = u.replace('https://medawix.com', ''); net.log.push(p); if (!net.up) throw Error('down');
    if (p === '/medawix/version.json') return new Response(JSON.stringify(net.ver));
    return p in net.site ? new Response(net.lie === p ? 'broken' : net.site[p]) : new Response('', { status: 404 });
  };
  const self = { addEventListener: (k, f) => { on[k] = f; }, navigator: { onLine: true }, clients: { matchAll: async () => [{ postMessage: (m) => posts.push(m) }], claim: async () => {} }, skipWaiting: async () => {}, registration: { unregister: async () => { gone = true; } } };
  vm.runInNewContext(code, { self, caches, fetch, Response, URL, AbortController, setTimeout, clearTimeout, crypto: webcrypto, Uint8Array, location: { origin: 'https://medawix.com' } });
  const publish = (price) => { net.site = { '/': 'home', [D]: 'data' + price, [M]: 'market' + price, '/a.js': 'js' }; net.ver = { v: sha('v' + price).slice(0, 16), data: 'd' + price, date: '2026-12-28', pages: ['/'], files: { '/a.js': sha('js'), [D]: sha('data' + price), [M]: sha('market' + price) } }; };
  const sync = async () => { let w; on.message({ data: { op: 'mw-sync' }, waitUntil: (p) => { w = p; } }); await w; };
  const get = async (p, mode = 'cors') => { let r; const w = []; on.fetch({ request: { method: 'GET', url: 'https://medawix.com' + p, mode }, respondWith: (x) => { r = x; }, waitUntil: (x) => w.push(x) }); const out = r && await r; await Promise.all(w); return out; };
  return { net, self, posts, publish, sync, get, stores, gone: () => gone };
}
const offline = (b) => { b.net.up = false; b.self.navigator.onLine = false; }, online = (b) => { b.net.up = true; b.self.navigator.onLine = true; };
test('Offline serves pages and prices from one complete set; back online brings the new price', async () => {
  const b = browser(); b.publish(1); await b.sync(); offline(b);
  assert.equal(await (await b.get('/', 'navigate')).text(), 'home');
  const r = await b.get(D), set = r.headers.get('x-mw-set'); assert.equal(await r.text(), 'data1'); assert.equal(r.headers.get('x-mw-data'), 'd1');
  assert.equal(b.posts.at(-1).live, false);
  online(b); b.publish(2); b.net.log.length = 0; const n = await b.get(D); assert.equal(await n.text(), 'data2'); assert.ok(!b.net.log.includes('/a.js'), 'unchanged file is not downloaded again');
  // صفحة مفتوحة من قبل التحديث بتكمّل من نفس مجموعتها
  assert.equal(await (await b.get(M + '?set=' + set)).text(), 'market1'); assert.equal(await (await b.get(M + '?set=' + n.headers.get('x-mw-set'))).text(), 'market2');
  assert.equal(await b.get(M), undefined); // من غير مجموعة = الشبكة العادية
});
test('A broken, mixed or interrupted download never replaces the good set', async () => {
  const b = browser(); b.publish(1); await b.sync(); b.publish(2); b.net.lie = M; await b.sync();
  assert.equal(await (await b.get(D)).text(), 'data1'); assert.equal(b.posts.at(-1).data, 'd1');
  b.net.lie = null; assert.equal(await (await b.get(D)).text(), 'data2');
  assert.equal((await b.get(M + '?set=0123456789abcdef')).status, 503);
});
test('Nothing saved yet = plain network, push and private calls untouched; switch off removes all', async () => {
  const b = browser(); b.publish(1); b.net.up = true; b.net.ver = null; assert.equal(await (await b.get(D)).text(), 'data1');
  assert.equal(await b.get('/medawix/push'), undefined); assert.equal(await b.get('/api/medawix-report'), undefined); assert.equal(await b.get('/medawix/version.json'), undefined);
  b.publish(1); await b.sync(); assert.ok(b.stores.size > 1); b.net.ver = { off: true }; await b.sync(); assert.equal([...b.stores.keys()].length, 0); assert.ok(b.gone());
});
