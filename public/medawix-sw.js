/* 28/12/2026 Medawix من غير نت (طلب الصيدلي). النت شغال: الصفحات بتيجي من الموقع زي ما هي. النت قاطع أو بطيء: من آخر نسخة كاملة على الجهاز.
   الأسعار 3 ملفات مربوطة ببعض برقم الصف: بتتحفظ مجموعة واحدة متأكد من بصمتها، وصفحة مفتوحة بتكمّل من نفس مجموعتها. نص مجموعة = بديل غلط.
   إيقاف: مفتاح OFFLINE فى lib/medawix/offline.mjs ← الملف ده بيمسح نسخته ويلغي نفسه. مالوش علاقة بـ medawix-alerts.js. */
'use strict';
var META = 'mw-meta', FONTS = 'mw-fonts', SET = 'mw-set-', DATA = '/medawix/data.json', WAIT = 4000;
var FONT_CSS = 'https://fonts.googleapis.com/css2?family=Cairo:wght@600;700;800&family=Tajawal:wght@400;500;700&display=swap';
var running = null, live = null, slowAt = 0;

self.addEventListener('install', function (e) { e.waitUntil(self.skipWaiting()); });
self.addEventListener('activate', function (e) { e.waitUntil(self.clients.claim()); });

async function meta() { var r = await caches.match('/meta', { cacheName: META }); return r ? r.json() : null; }
async function saveMeta(m) { await (await caches.open(META)).put('/meta', new Response(JSON.stringify(m))); }
function later(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }
async function get(url, ms, mode) {
  var c = new AbortController(), t = setTimeout(function () { c.abort(); }, ms);
  try {
    var r = await fetch(url, { cache: mode || 'no-cache', credentials: 'omit', signal: c.signal });
    if (!r.ok || r.redirected) throw Error(url + ' ' + r.status);
    var body = await r.arrayBuffer(); // جوه المهلة، عشان نت بيقطع فى النص مايعلّقش
    return new Response(body, { headers: { 'content-type': r.headers.get('content-type') || '' } });
  } finally { clearTimeout(t); }
}
async function hash(r) {
  var b = new Uint8Array(await crypto.subtle.digest('SHA-256', await r.arrayBuffer()));
  return Array.from(b, function (x) { return x.toString(16).padStart(2, '0'); }).join('');
}
async function state() {
  var m = await meta();
  return { op: 'mw-state', ready: !!m, live: live, checked: m ? m.checked : 0, date: m ? m.date : '', data: m ? m.data : '' };
}
async function tell() {
  var s = await state();
  (await self.clients.matchAll({ type: 'window', includeUncontrolled: true })).forEach(function (c) { c.postMessage(s); });
}
async function remove() {
  await Promise.all((await caches.keys()).filter(function (k) { return k.indexOf('mw-') === 0; }).map(function (k) { return caches.delete(k); }));
  await self.registration.unregister();
}
async function fonts() {
  var c = await caches.open(FONTS), css = await get(FONT_CSS, 20000), text = await css.clone().text(), urls = [], m, re = /\/\*\s*(?:arabic|latin)\s*\*\/[^}]*?url\((https:\/\/fonts\.gstatic\.com\/[^)]+)\)/g;
  while ((m = re.exec(text))) urls.push(m[1]);
  await Promise.all(urls.map(async function (u) { if (!(await c.match(u))) await c.put(u, await get(u, 30000, 'default')); }));
  await c.put(FONT_CSS, css);
}
// بينزّل اللي اتغير بس. لو قطع فى النص، اللي نزل واتأكد من بصمته بيفضل والمرة الجاية بتكمّل
async function update() {
  var ver = await get('/medawix/version.json', 8000, 'no-store').then(function (r) { return r.json(); });
  if (ver.off) { await remove(); return; }
  if (!/^[0-9a-f]{8,64}$/.test(ver.v) || !ver.files || !ver.files[DATA]) throw Error('version');
  var cur = await meta();
  if (!cur || cur.v !== ver.v) {
    var name = SET + ver.v, set = await caches.open(name), old = cur && await caches.open(SET + cur.v);
    var jobs = ver.pages.concat(Object.keys(ver.files));
    var work = async function () {
      for (var p; (p = jobs.shift());) {
        var want = ver.files[p];
        if (want && await set.match(p)) continue;
        var have = want && old && cur.files[p] === want && await old.match(p), r = have || await get(p, 90000);
        if (want && !have && await hash(r.clone()) !== want) throw Error('hash ' + p); // نشرة جديدة نزلت وإحنا بنحمّل
        await set.put(p, r);
      }
    };
    await Promise.all([work(), work(), work(), work()]);
    if ((await (await get('/medawix/version.json', 8000, 'no-store')).json()).v !== ver.v) throw Error('changed');
    await saveMeta({ v: ver.v, data: ver.data, date: ver.date, files: ver.files, checked: Date.now() });
    // المجموعة اللي قبلها بتفضل لصفحة مفتوحة عليها
    await Promise.all((await caches.keys()).filter(function (k) { return k.indexOf(SET) === 0 && k !== name && !(cur && k === SET + cur.v); }).map(function (k) { return caches.delete(k); }));
    await fonts().catch(function () {});
  } else { cur.checked = Date.now(); await saveMeta(cur); }
}
function sync() {
  return running || (running = update().then(function () { live = true; }, function (e) { live = false; throw e; }).finally(function () { running = null; return tell(); }));
}
function quiet(p) { return p.catch(function () {}); }

async function stored(path) {
  var m = await meta(); if (!m) return null;
  var c = await caches.open(SET + m.v);
  return (await c.match(path)) || (/^\/assets\/medawix\/hero-/.test(path) ? await c.match('/assets/medawix/hero-640.webp') : null) || null;
}
// صفحات وملفات واجهة: الموقع الأول، والنسخة المحفوظة لو قاطع أو واقع أو أبطأ من 4 ثواني
async function netFirst(req, path) {
  var net = fetch(req), slow = {};
  var got = await Promise.race([net.catch(function () { return null; }), later(self.navigator.onLine === false ? 0 : Date.now() - slowAt < 30000 ? 700 : WAIT).then(function () { return slow; })]);
  if (got === slow) slowAt = Date.now(); // باقي ملفات نفس الصفحة ماتستناش 4 ثواني تاني
  if (got && got !== slow && got.status < 500) return got;
  return (await stored(path)) || net;
}
async function prices(req) {
  var m = await meta(); if (!m) return fetch(req);
  if (self.navigator.onLine === false) { live = false; await tell(); }
  else await Promise.race([quiet(sync()), later(WAIT)]); // سعر جديد اتنشر؟ خده قبل ما تعرض
  m = await meta(); if (!m) return fetch(req);
  var r = await (await caches.open(SET + m.v)).match(DATA); if (!r) return fetch(req);
  return new Response(r.body, { headers: { 'content-type': 'application/json; charset=utf-8', 'x-mw-set': m.v, 'x-mw-data': m.data } });
}
async function sameSet(v, path) {
  return (/^[0-9a-f]{8,64}$/.test(v) && await caches.has(SET + v) && await (await caches.open(SET + v)).match(path)) || new Response('', { status: 503 });
}
async function font(req) {
  var r = await (await caches.open(FONTS)).match(req.url); return r || fetch(req);
}
self.addEventListener('fetch', function (e) {
  var req = e.request; if (req.method !== 'GET') return;
  var u = new URL(req.url);
  if (/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) return e.respondWith(font(req));
  if (u.origin !== location.origin) return;
  var path = u.pathname.replace(/(.)\/$/, '$1');
  if (path === DATA) { var p = prices(req); e.respondWith(p); e.waitUntil(quiet(p.then(function () { return running; }))); return; }
  if (path === '/medawix/market.json' || path === '/medawix/market-more.json') { var v = u.searchParams.get('set'); if (v) e.respondWith(sameSet(v, path)); return; }
  if (req.mode === 'navigate' || /^\/[\w-]+\.(js|css)$/.test(path) || /^\/assets\/medawix\//.test(path) || path === '/medawix/compare.json' || path === '/medawix/watch.json') e.respondWith(netFirst(req, path));
});
self.addEventListener('message', function (e) {
  if (!e.data) return;
  if (e.data.op === 'mw-sync') e.waitUntil(quiet(sync()));
  if (e.data.op === 'mw-state') e.waitUntil(tell());
});
self.addEventListener('sync', function (e) { if (e.tag === 'mw-sync') e.waitUntil(sync()); }); // النت رجع والتطبيق مقفول (Chrome)
self.addEventListener('periodicsync', function (e) { if (e.tag === 'mw-daily') e.waitUntil(sync()); });
