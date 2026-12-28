/* 28/12/2026 جزء الصفحة من «Medawix من غير نت»: بيشغّل medawix-sw.js، بيقول للزائر إن الأسعار محفوظة وبتاريخ إيه، وبيجيب الجديد لوحده أول ما النت يرجع. */
(function () {
  if (!('serviceWorker' in navigator) || !window.isSecureContext || !window.caches) return;
  var sw = navigator.serviceWorker, bar = null, foot = null, st = null, last = 0, retry = null, touch = 0;
  ['pointerdown', 'keydown', 'wheel', 'touchmove'].forEach(function (k) { addEventListener(k, function () { touch = Date.now(); }, { passive: true }); });
  function app() { return (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true; }
  function day(t) { return new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Cairo', day: 'numeric', month: 'numeric', year: 'numeric' }).format(new Date(t)); }
  function send(op) { return sw.ready.then(function (r) { if (r.active) r.active.postMessage({ op: op }); return r; }); }
  function sync() { last = Date.now(); return send('mw-sync'); }
  // الزائر بيكتب أو كاتب حاجة؟ مانعيدش فتح الصفحة تحت إيده. روشتتي والكشكول محفوظين على الجهاز
  function busy() {
    if (!document.hidden && Date.now() - touch < 10000) return true; // بيتصفح دلوقتي، استنى لما يهدى
    var a = document.activeElement;
    if (a && a.matches && a.matches('input,textarea,select')) return true;
    return Array.prototype.some.call(document.querySelectorAll('#dgq,textarea,.mw-form input'), function (x) { return x.value.trim(); });
  }
  function show(text, button) {
    if (!text) { if (bar) bar.hidden = true; return; }
    if (!bar) {
      bar = document.createElement('div'); bar.className = 'mw-net'; bar.setAttribute('role', 'status');
      var h = document.querySelector('.mw-head'); if (!h) return; h.parentNode.insertBefore(bar, h.nextSibling);
    }
    bar.hidden = false; bar.textContent = text;
    if (button) { var b = document.createElement('button'); b.type = 'button'; b.textContent = button; b.addEventListener('click', function () { location.reload(); }); bar.appendChild(b); }
  }
  function paint() {
    if (!st) return;
    var off = st.ready && (navigator.onLine === false || st.live === false), fresh = window.mwData && st.data && st.data !== window.mwData;
    if (fresh) {
      if (!busy() && once()) { location.reload(); return; }
      show('وصلت أسعار أحدث.', 'اعرضها');
    } else if (off) show('مفيش نت. شغال بالأسعار المحفوظة على جهازك، آخر مراجعة ' + day(st.checked) + '.');
    else show('');
    if (st.ready) {
      if (!foot) { var f = document.querySelector('.mw-foot .wrap'); if (f) { foot = document.createElement('p'); foot.id = 'mw-net-foot'; f.appendChild(foot); } }
      if (foot) foot.textContent = 'شغال من غير نت على الجهاز ده · آخر مراجعة للأسعار ' + day(st.checked);
    }
    clearTimeout(retry); if (fresh) retry = setTimeout(paint, 5000);
    else if (off) retry = setTimeout(function () { if (navigator.onLine !== false && !document.hidden) sync(); else paint(); }, 15000); // واي فاي متصل بس من غير نت
  }
  // إعادة فتح واحدة لكل نسخة أسعار، عشان عمرها ما تلف
  function once() { try { if (sessionStorage.getItem('mwNet1') === st.data) return false; sessionStorage.setItem('mwNet1', st.data); return true; } catch (e) { return false; } }
  sw.addEventListener('message', function (e) { if (e.data && e.data.op === 'mw-state') { st = e.data; paint(); } });
  if (sw.startMessages) sw.startMessages();
  window.addEventListener('offline', function () {
    paint(); sw.ready.then(function (r) { if (r.sync) return r.sync.register('mw-sync'); }).catch(function () {});
  });
  window.addEventListener('online', function () { sync(); });
  document.addEventListener('visibilitychange', function () { if (!document.hidden && navigator.onLine !== false && Date.now() - last > 600000) sync(); });
  function start() {
    sw.register('/medawix-sw.js', { scope: '/', updateViaCache: 'none' }).then(function (r) {
      send('mw-state');
      var c = navigator.connection; // وضع توفير الباقة: مانحمّلش النسخة غير لو التطبيق متثبت أو فيه نسخة قبل كده
      if (navigator.onLine === false) { if (r.sync) r.sync.register('mw-sync').catch(function () {}); }
      else caches.match('/meta').then(function (had) { if (app() || had || !(c && c.saveData)) sync(); });
      if (app()) {
        if (navigator.storage && navigator.storage.persist && !/Firefox/.test(navigator.userAgent)) navigator.storage.persist().catch(function () {});
        if (r.periodicSync) r.periodicSync.register('mw-daily', { minInterval: 86400000 }).catch(function () {});
      }
    }).catch(function () {});
  }
  function idle() { if (window.requestIdleCallback) requestIdleCallback(start, { timeout: 4000 }); else setTimeout(start, 1500); }
  if (document.readyState === 'complete') idle(); else window.addEventListener('load', idle);
})();
