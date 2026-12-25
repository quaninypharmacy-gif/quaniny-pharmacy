import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { setImmediate as settle } from 'node:timers/promises';

const script = readFileSync(new URL('../public/catalog.js', import.meta.url), 'utf8');
const ok = rows => ({ ok: true, json: async () => rows });
const rows = [
  ['one', 'أوجمنتين 1 جرام', 'Augmentin 1 g'],
  ['four', 'أوجمنتين 457 مجم', 'Augmentin 457 mg'],
  ['fifty', 'بنادول 50', 'Panadol 50'],
  ['fivehundred', 'بانادول 500', 'Panadol 500'],
  ['decimal', 'كريم 0.025%', 'Cream 0.025%'],
  ['notdecimal', 'كريم 25', 'Cream 25'],
  ['other', '', 'Tablets 12'],
  ['vit', '', 'B12 10,000 IU'],
];

// شغّل الملف اللي بينزل للمتصفح نفسه، مع تحكم في ترتيب وصول الملفين.
function page(fetch) {
  const handlers = {};
  const events = { addEventListener(type, fn) { handlers[type] = fn; } };
  const q = { ...events, focus() {}, closest: () => events };
  const box = { ...events, innerHTML: '', insertAdjacentHTML() { this.lastElementChild = {}; } };
  const document = {
    addEventListener() {}, querySelectorAll() { return []; },
    getElementById(id) { return { medq: q, medres: box }[id]; },
  };
  runInNewContext(script, {
    window: { innerWidth: 1024, addEventListener() {} }, document, fetch, WA: 'test',
    clearTimeout() {}, setTimeout(fn) { fn(); },
  });
  return {
    box,
    async type(value) { q.value = value; handlers.input(); await settle(); },
    async retry() { handlers.click({ target: { matches: () => true } }); await settle(); },
  };
}

test('بحث الصيدلية يحافظ على الرقم الكامل والعشري والاسم الملتصق بالرقم', async () => {
  const p = page(async url => ok(url.endsWith('index.json') ? rows : []));
  for (const [query, slug] of [
    ['اوجمنتين٤٥٧', 'four'], ['Augmentin ۴۵۷', 'four'], ['بنادول ٥٠٠', 'fivehundred'],
    ['Panadol 50', 'fifty'], ['Cream ۰٫۰۲۵', 'decimal'], ['كريم ٢٥', 'notdecimal'],
    ['B12', 'vit'], ['B12 10000', 'vit'],
  ]) {
    await p.type(query);
    assert.deepEqual([...p.box.innerHTML.matchAll(/href="\/products\/([^"]+)"/g)].map(m => m[1]), [slug], query);
  }
});

test('وصول الفهرس بعد مسح الخانة مايرجعش نتايج قديمة', async () => {
  let release;
  const p = page(() => new Promise(resolve => { release = resolve; }));
  await p.type('panadol');
  await p.type('');
  release(ok(rows));
  await settle();
  assert.equal(p.box.innerHTML, '');
});

test('تعطّل ملف البحث قابل لإعادة المحاولة ومايتعرضش كصنف ناقص', async () => {
  let tries = 0;
  const p = page(async () => [ { ok: false }, ok(rows), { ok: false }, ok([['Extra 457', '', '', 0, 1]]) ][tries++]);
  await p.type('457');
  assert.match(p.box.innerHTML, /data-retry/);
  await p.retry();
  assert.match(p.box.innerHTML, /products\/four/);
  assert.match(p.box.lastElementChild.innerHTML, /data-retry/);
  await p.retry();
  assert.match(p.box.lastElementChild.innerHTML, /delivery\?mode=rx/);
  assert.equal(tries, 4);
});
