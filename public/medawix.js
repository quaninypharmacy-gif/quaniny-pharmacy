/* 🆕 24/12/2026 فورم البلاغ/الرسالة فى medawix.com ← /api/medawix-report ← تليجرام الصيدلي. من غير رقم ولا واتساب على الموقع (قراره). */
(function () {
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  // o = {kind, item, slug, label, hint, button}
  window.mwForm = function (o) {
    return '<form class="mw-form" data-report data-kind="' + esc(o.kind) + '" data-item="' + esc(o.item) + '" data-slug="' + esc(o.slug) + '">' +
      '<label>' + esc(o.label) + '<textarea name="text" rows="3" maxlength="600" required placeholder="' + esc(o.hint) + '">' + esc(o.value) + '</textarea></label>' +
      '<label>إيميل أو رقم لو عايز رد (اختياري)<input name="reply" maxlength="80" autocomplete="off"></label>' +
      '<label class="mw-hp" aria-hidden="true">سيبها فاضية<input name="website" tabindex="-1" autocomplete="off"></label>' +
      '<button class="btn btn-solid">' + esc(o.button || 'ابعت') + '</button><p class="mw-msg" role="status"></p></form>';
  };
  document.addEventListener('submit', function (e) {
    var f = e.target; if (!f.matches || !f.matches('form[data-report]')) return;
    e.preventDefault();
    var b = f.querySelector('button'), m = f.querySelector('.mw-msg'), g = function (n) { return f.elements[n].value.trim(); };
    if (g('text').length < 2) { m.textContent = 'اكتب الرسالة الأول.'; return; }
    b.disabled = true; m.textContent = 'بيتبعت…';
    fetch('/api/medawix-report', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ kind: f.dataset.kind, item: f.dataset.item, slug: f.dataset.slug, text: g('text'), reply: g('reply'), website: g('website') }) })
      .then(function (r) { if (!r.ok) throw r.status; f.innerHTML = '<p class="mw-msg" role="status">وصلت، شكرًا ليك. الصيدلي هيراجعها.</p>'; if (window.track) track('medawix_report', { kind: f.dataset.kind }); })
      .catch(function (s) { b.disabled = false; m.textContent = s === 429 ? 'بعت رسايل كتير فى وقت قصير. جرّب بعد 10 دقايق.' : 'ماوصلتش. اللي كتبته لسه موجود، جرّب تاني.'; });
  });
  var c = document.getElementById('mwcontact');
  if (c) c.innerHTML = window.mwForm({ kind: 'contact', label: 'رسالتك', hint: 'سعر غلط، صنف ناقص، أو اقتراح' });
})();
/* 25/12/2026 معرّف العبوة والكميات في جلسة التبويب فقط، من غير أسعار مخزنة أو بيانات مريض. */
(function () {
  function count(n) { var el=document.getElementById('rx-count'); if(el){ el.textContent=n; el.className=n?'':'zero'; } }
  function read() {
    try {
      var rows=JSON.parse(sessionStorage.getItem('mwRx1') || '[]');
      return Array.isArray(rows) ? rows.filter(function(r) {
        return r && typeof r.slug==='string' && Number.isInteger(r.boxes) && r.boxes>0 && r.boxes<=99 &&
          Number.isFinite(r.days) && Number.isFinite(r.perDay);
      }) : [];
    } catch(e) { return []; }
  }
  window.mwRx={read:read,write:function(rows){
    count(rows.length);
    try {
      if (rows.length) sessionStorage.setItem('mwRx1',JSON.stringify(rows)); else sessionStorage.removeItem('mwRx1');
      return true;
    } catch(e) { return false; }
  }};
  count(read().length);
  window.addEventListener('pageshow',function(e){if(e.persisted)count(read().length);});
})();
/* 25/12/2026 المفضلة: روابط الأصناف بس على المتصفح ده. مابتتبعتش لأي مكان، ومنفصلة عن حساب الروشتة. */
(function () {
  function list() {
    try { var l=JSON.parse(localStorage.getItem('mwFav1') || '[]'); return Array.isArray(l) ? l.filter(function(s){return typeof s==='string' && s;}) : []; }
    catch(e) { return []; }
  }
  function mark(l) { var a=document.getElementById('mw-favlink'); if(a) { a.classList.toggle('has',!!l.length); a.setAttribute('aria-label','المفضلة'+(l.length?' ('+l.length+')':'')); } }
  function save(l) { try { if(l.length) localStorage.setItem('mwFav1',JSON.stringify(l)); else localStorage.removeItem('mwFav1'); } catch(e) {} mark(list()); }
  window.mwFav={list:list,has:function(s){return list().indexOf(s)>=0;},clear:function(){save([]);},
    toggle:function(s){ var l=list(), i=l.indexOf(s); if(i>=0) l.splice(i,1); else l.unshift(s); save(l.slice(0,300)); return list().indexOf(s)>=0; }};
  mark(list());
  window.addEventListener('pageshow',function(e){if(e.persisted)mark(list());});
})();
