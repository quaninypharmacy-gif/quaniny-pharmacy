/* 🆕 26/12/2026 كشكول النواقص (طلب الصيدلي): طلبية الصيدلية بالصنف وعدد العلب، نسخ أو واتساب.
   على المتصفح ده بس (localStorage mwNote1): [{slug,q}] صنف من الدليل، أو [{t,q}] اسم مكتوب بالإيد. مفيش إرسال من الصفحة غير لواتساب بضغطة الزائر.
   غير صفحة /shortages: دي نواقص السوق. والسعر من الدليل كل مرة، ومابيتبعتش فى الرسالة. */
(function (root) {
  var KEY = 'mwNote1', MAX = 300;
  function clean(raw) { // بيانات تالفة أو قديمة ماتوقعش الصفحة
    var l; try { l = JSON.parse(raw || '[]'); } catch (e) { return []; }
    var seen = {};
    return Array.isArray(l) ? l.filter(function (r) {
      var id = r && (typeof r.slug === 'string' && /^[a-z0-9][a-z0-9_-]{0,249}$/i.test(r.slug) ? r.slug : typeof r.t === 'string' && r.t.trim() ? 't:' + r.t.trim() : '');
      if (!id || seen[id] || !Number.isInteger(r.q) || r.q < 1 || r.q > 999) return false;
      return (seen[id] = true);
    }).slice(0, MAX).map(function (r) { return r.slug ? { slug: r.slug, q: r.q } : { t: r.t.trim().slice(0, 80), q: r.q }; }) : [];
  }
  function boxes(n) { return n === 1 ? 'علبة' : n === 2 ? 'علبتين' : n + (n <= 10 ? ' علب' : ' علبة'); }
  function dmy(d) { return d.getDate() + '/' + (d.getMonth() + 1) + '/' + d.getFullYear(); }
  // rows = [{name, q}]. الاسم الإنجليزي لو موجود: التركيز والعدد فيه أوضح للمخزن
  function text(rows, date) {
    return ['*طلبية نواقص* ' + dmy(date), ''].concat(rows.map(function (r, i) { return (i + 1) + '. ' + r.name + ' × ' + r.q; }), ['', 'عدد الأصناف: ' + rows.length, 'medawix.com/notebook']).join('\n');
  }
  var api = { clean: clean, text: text };
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; return; }

  var info = null, box = document.getElementById('dgnote'), empty = box ? box.innerHTML : '';
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function money(n) { return new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 }).format(n) + ' جنيه'; }
  function list() { try { return clean(localStorage.getItem(KEY)); } catch (e) { return []; } }
  function save(l) {
    try { if (l.length) localStorage.setItem(KEY, JSON.stringify(l)); else localStorage.removeItem(KEY); return true; } catch (e) { say('المتصفح ماقدرش يحفظ التغيير. راجع المساحة أو إعدادات التخزين.'); return false; }
  }
  function say(t) { var m = box && box.querySelector('[data-note-msg]') || document.getElementById('mw-fav-note'); if (m) { m.textContent = t; m.hidden = !t; } }
  function put(id, row) { // مرة واحدة لكل صنف: التكرار بيزود العدد
    var l = list(), have = l.filter(function (r) { return (r.slug || 't:' + r.t) === id; })[0];
    if (have) have.q = Math.min(999, have.q + 1); else if (l.length >= MAX) { say('الكشكول وصل لـ ' + MAX + ' صنف. ابعته وامسحه الأول.'); return false; } else l.push(row);
    return save(l);
  }
  function rowsForText() { return list().map(function (r) { var d = r.slug && info && info(r.slug); return { name: r.t || (d && d.en || d && d.ar) || r.slug.replace(/^[xs]-/, '').replace(/-/g, ' '), q: r.q }; }); }
  function line(r, k) {
    var d = r.slug ? info(r.slug) : null, ok = d && typeof d === 'object', label = r.t || (ok ? d.ar : r.slug.replace(/^[xs]-/, '').replace(/-/g, ' '));
    var sub = r.t ? 'مكتوب بإيدك' : !ok ? (d === 'gone' ? 'مابقاش فى الدليل' : d === 'failed' ? 'السعر ماحمّلش. <button type="button" data-retry>جرّب تاني</button>' : 'بنجهّز السعر…') : d.price ? money(d.price) + ' للعلبة' + (d.approx ? '، سعر تقريبي' : '') : 'من غير سعر';
    return '<li data-n="' + k + '"><div>' + (ok ? '<a href="/#' + encodeURIComponent(r.slug) + '"' + (d.ltr ? ' dir="ltr"' : '') + '>' + esc(label) + '</a>' + (d.en ? '<span dir="ltr">' + esc(d.en) + '</span>' : '') : '<b dir="auto">' + esc(label) + '</b>') + '<span>' + sub + '</span></div>' +
      '<div class="dg-step" role="group" aria-label="عدد العلب من ' + esc(label) + '"><button type="button" data-nq="-1" aria-label="علبة أقل"' + (r.q <= 1 ? ' disabled' : '') + '>−</button><input type="text" inputmode="numeric" maxlength="3" value="' + r.q + '" aria-label="عدد العلب"><button type="button" data-nq="1" aria-label="علبة زيادة"' + (r.q >= 999 ? ' disabled' : '') + '>+</button></div>' +
      '<button type="button" class="dg-x" data-nx aria-label="حذف ' + esc(label) + '">حذف</button></li>';
  }
  function total() {
    var l = list(), q = 0, sum = 0, out = 0, wait = 0;
    l.forEach(function (r) { var d = r.slug && info(r.slug); q += r.q; if (d && d.price) sum += r.q * d.price; else if (r.slug && !d) wait++; else out++; });
    return '<b>' + (l.length === 1 ? 'صنف واحد' : l.length === 2 ? 'صنفين' : l.length + (l.length <= 10 ? ' أصناف' : ' صنف')) + ' · ' + boxes(q) + '</b>' + (wait ? '<span>بنجهّز باقي الأسعار…</span>' : sum ? '<span>بسعر الجمهور حوالي ' + money(Math.round(sum * 100) / 100) + (out ? '، من غير ' + (out === 1 ? 'صنف مالوش سعر' : out === 2 ? 'صنفين مالهمش سعر' : out + (out <= 10 ? ' أصناف' : ' صنف') + ' مالهمش سعر') : '') + '</span>' : '');
  }
  api.list = list;
  api.add = function (slug) { return put(slug, { slug: slug, q: 1 }); };
  api.draw = function (get, focus) {
    if (get) info = get;
    if (!box || !info) return;
    var a = document.activeElement, li = a && box.contains(a) && a.closest('li'); // ملف الأسعار وصل والزائر بيكتب العدد: المؤشر مايطيرش
    var at = li ? li.getAttribute('data-n') : null, sel = a && a.tagName === 'INPUT' ? 'input' : a && a.hasAttribute && a.hasAttribute('data-nq') ? '[data-nq="' + a.getAttribute('data-nq') + '"]' : 'input';
    var l = list(), msg = box.querySelector('[data-note-msg]'), said = msg ? msg.textContent : '';
    if (!l.length) { box.innerHTML = empty; return; }
    box.innerHTML = '<ul class="mw-notes">' + l.map(line).join('') + '</ul><div class="mw-note-sum" aria-live="polite">' + total() + '</div>' +
      '<div class="mw-share"><button type="button" class="btn btn-solid" data-nshare="wa">ابعت على واتساب</button><button type="button" class="btn btn-outline" data-nshare="copy">انسخ الطلبية</button><p class="dg-note" role="status" data-note-msg>' + esc(said || 'الرسالة فيها الأسماء والأعداد بس، من غير أسعار.') + '</p></div>' +
      '<button type="button" class="btn btn-outline" data-nclear>امسح الكشكول</button>';
    var k = focus ? l.findIndex(function (r) { return r.slug === focus; }) : -1, target = k >= 0 ? box.querySelector('[data-n="' + k + '"] input') : at !== null ? box.querySelector('[data-n="' + at + '"] ' + sel) : null;
    if (target) { target.focus({ preventScroll: true }); if (k >= 0) { target.select(); target.closest('li').scrollIntoView({ block: 'center' }); } }
  };
  root.mwNote = api;
  if (!box) return;
  function digits(v) { return v.replace(/[٠-٩۰-۹]/g, function (c) { return c.charCodeAt(0) & 15; }).trim(); }
  function setQ(k, q) { var l = list(); if (!l[k]) return; l[k].q = q; save(l); var s = box.querySelector('.mw-note-sum'); if (s) s.innerHTML = total(); }
  box.addEventListener('input', function (e) {
    var li = e.target.closest('li'); if (!li || e.target.tagName !== 'INPUT') return;
    var v = digits(e.target.value), n = /^\d+$/.test(v) ? +v : 0; e.target.setAttribute('aria-invalid', String(!n));
    if (n) setQ(+li.getAttribute('data-n'), n); // خانة فاضية وهو بيكتب: آخر عدد صح محفوظ
  });
  box.addEventListener('change', function (e) { if (e.target.tagName === 'INPUT') api.draw(); });
  box.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    var li = b.closest('li'), k = li ? +li.getAttribute('data-n') : -1, l = list();
    if (b.hasAttribute('data-nq')) { setQ(k, Math.max(1, Math.min(999, l[k].q + +b.getAttribute('data-nq')))); api.draw(); }
    else if (b.hasAttribute('data-nx')) { if(!window.confirm('حذف الصنف من كشكول النواقص؟'))return; l.splice(k, 1); save(l); api.draw(); var n = box.querySelector('[data-n="' + Math.min(k, l.length - 1) + '"] [data-nx]') || document.getElementById('dgq'); if (n) n.focus({ preventScroll: true }); }
    else if (b.hasAttribute('data-nclear')) {
      if (!b.armed) { b.armed = true; b.textContent = 'اضغط تاني عشان تمسح الكل'; setTimeout(function () { b.armed = false; b.textContent = 'امسح الكشكول'; }, 4000); return; }
      save([]); api.draw(); document.getElementById('dgq').focus({ preventScroll: true });
    }
    else if (b.hasAttribute('data-nshare')) {
      var t = text(rowsForText(), new Date());
      if (b.getAttribute('data-nshare') === 'wa') { root.open('https://wa.me/?text=' + encodeURIComponent(t), '_blank', 'noopener,noreferrer'); return; }
      var done = function () { say('اتنسخت. الزقها في أي مكان.'); }, fail = function () { say('المتصفح مامسمحش بالنسخ. استعمل زرار واتساب.'); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(done, fail); else fail();
    }
  });
  var form = document.getElementById('mw-hand');
  if (form) form.addEventListener('submit', function (e) {
    e.preventDefault(); var i = form.querySelector('input'), v = i.value.replace(/\s+/g, ' ').trim().slice(0, 80); if (!v) { i.focus(); return; }
    if (put('t:' + v, { t: v, q: 1 })) { i.value = ''; api.draw(); } i.focus();
  });
})(typeof window === 'undefined' ? {} : window);
