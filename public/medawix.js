/* 🆕 24/12/2026 فورم البلاغ/الرسالة فى medawix.com ← /api/medawix-report ← تليجرام الصيدلي. من غير رقم ولا واتساب على الموقع (قراره). */
(function () {
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  // o = {kind, item, slug, label, hint, button}
  window.mwForm = function (o) {
    return '<form class="mw-form" data-report data-kind="' + esc(o.kind) + '" data-item="' + esc(o.item) + '" data-slug="' + esc(o.slug) + '">' +
      (o.slug ? '<label>نوع الخطأ<select name="category" required><option value="">اختار النوع</option><option value="name">الاسم</option><option value="image">الصورة</option><option value="price">السعر</option><option value="strength">التركيز</option><option value="form">الشكل</option><option value="pack">حجم العبوة</option><option value="ingredient">المادة الفعالة</option><option value="usage">الاستخدام</option><option value="other">معلومة تانية</option></select></label>' : '') +
      '<p class="dg-note">رسالة خاصة للمراجعة. ماتكتبش بيانات مريض أو تفاصيل روشتة أو أعراض.</p>' +
      '<label>' + esc(o.label) + '<textarea name="text" rows="3" maxlength="600" required placeholder="' + esc(o.hint) + '">' + esc(o.value) + '</textarea></label>' +
      '<label>إيميل أو رقم لو عايز رد (اختياري)<input name="reply" maxlength="80" autocomplete="off"></label>' +
      '<label class="mw-hp" aria-hidden="true">سيبها فاضية<input name="website" tabindex="-1" autocomplete="off"></label>' +
      '<button type="submit" class="btn btn-solid">' + esc(o.button || 'ابعت') + '</button><p class="mw-msg" role="status"></p></form>';
  };
  document.addEventListener('submit', function (e) {
    var f = e.target; if (!f.matches || !f.matches('form[data-report]')) return;
    e.preventDefault();
    var b = f.querySelector('button'), m = f.querySelector('.mw-msg'), g = function (n) { return f.elements[n].value.trim(); };
    if (g('text').length < 2) { m.textContent = 'اكتب الرسالة الأول.'; return; }
    if (b.disabled) return;
    var category = f.elements.category ? g('category') : '';
    b.disabled = true; m.textContent = 'بيتبعت…';
    fetch('/api/medawix-report', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ kind: category ? (category === 'price' ? 'price' : 'info') : f.dataset.kind, category:category, item: f.dataset.item, slug: f.dataset.slug, text: g('text'), reply: g('reply'), website: g('website') }) })
      .then(function (r) { if (!r.ok) throw r.status; f.innerHTML = '<p class="mw-msg" role="status">وصلت، شكرًا ليك. الصيدلي هيراجعها.</p>'; if (window.track) track('medawix_report', { kind: category ? 'info' : f.dataset.kind }); })
      .catch(function (s) { b.disabled = false; m.textContent = s === 429 ? 'بعت رسايل كتير فى وقت قصير. جرّب بعد 10 دقايق.' : 'ماوصلتش. اللي كتبته لسه موجود، جرّب تاني.'; });
  });
  var c = document.getElementById('mwcontact');
  if (c) c.innerHTML = window.mwForm({ kind: 'contact', label: 'رسالتك', hint: 'سعر غلط، صنف ناقص، أو اقتراح' });
})();
(function(){
  var age = document.querySelector('.mi-age');
  if (!age) return;
  function refreshAge(){
    var now = new Date();
    if(typeof Intl==='undefined' || !Intl.DateTimeFormat.prototype.formatToParts) return;
    var parts = new Intl.DateTimeFormat('en-US',{timeZone:'Africa/Cairo',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now);
    var d={}; parts.forEach(function(p){d[p.type]=p.value;});
    var days=(Date.parse(d.year+'-'+d.month+'-'+d.day)-Date.parse(age.dataset.updated))/86400000;
    age.hidden=days<=1;
    age.textContent=days>1?'بيانات سابقة من '+days+' يوم. راجع تاريخ الرصد قبل الاعتماد عليها.':'';
  }
  refreshAge(); window.addEventListener('pageshow',refreshAge);
})();
/* 26/12/2026 روشتتي على نفس الجهاز. الحفظ للعدد النهائي والوحدة فقط. */
(function () {
  var KEY='mwRx2', old='mwRx1';
  function count(n) { var el=document.getElementById('rx-count'); if(el){ el.textContent=n; el.className=n?'':'zero'; } }
  function clean(rows) {
    var seen=Object.create(null), out=[];
    if(Array.isArray(rows)) rows.forEach(function(r){
      if(!r || typeof r.slug!=='string' || !r.slug || r.slug.length>300 || seen[r.slug] ||
        !Number.isSafeInteger(r.boxes) || r.boxes<1 || r.boxes>18250) return;
      seen[r.slug]=true;
      var value={slug:r.slug,boxes:r.boxes};
      if(r.s===1) value.s=1;
      out.push(value);
    });
    return out;
  }
  function write(rows){
    var safe=clean(rows);
    count(safe.length);
    try {
      // Keep an empty marker so a second, older tab cannot resurrect a cleared list.
      localStorage.setItem(KEY,JSON.stringify(safe));
      try {sessionStorage.removeItem(old);} catch(e){}
      return true;
    } catch(e) {
      var el=document.getElementById('mw-fav-note');
      if(el){el.hidden=false;el.textContent='تعذّر حفظ روشتتي على الجهاز. راجع مساحة المتصفح وإذن التخزين قبل قفل الصفحة.';}
      return false;
    }
  }
  // التحويل من نسخة التبويب بيتأجل لحد معرفة عدد وحدات العبوة لو فيه مدة قديمة.
  function read(){
    try {
      var raw=localStorage.getItem(KEY), rows;
      if(raw===null){
        var before=sessionStorage.getItem(old);
        if(!before)return [];
        var legacy=JSON.parse(before);
        rows=clean(legacy);
        rows.forEach(function(r){
          var oldLine=legacy.find(function(x){return x && x.slug===r.slug;});
          if(oldLine.days>0 && Number.isInteger(oldLine.days) && oldLine.days<=365 &&
            oldLine.perDay>0 && oldLine.perDay<=50 && typeof oldLine.perDay==='number' && Number.isInteger(oldLine.perDay*2)){
            r.days=oldLine.days;r.perDay=oldLine.perDay;r.legacy=true;
          }
        });
        if(!rows.some(function(r){return r.legacy;}))write(rows);
      }else rows=clean(JSON.parse(raw));
      return rows.map(function(r){if(!r.legacy){r.days=0;r.perDay=0;}return r;});
    }catch(e){return [];}
  }
  window.mwRx={read:read,write:write};
  function sync(){count(read().length);}
  sync();
  window.addEventListener('storage',function(e){if(!e.key||e.key===KEY)sync();});
  window.addEventListener('pageshow',function(e){if(e.persisted)sync();});
})();
/* 26/12/2026 شريط الخدمات */
(function(){
  var nav=document.querySelector('.mw-head nav');
  if(!nav)return;
  var link=nav.querySelector('[aria-current]');
  function reveal(){
    if(!link)return;
    var a=link.getBoundingClientRect(), b=nav.getBoundingClientRect();
    if(a.left<b.left+2 || a.right>b.right-2)nav.scrollLeft+=(a.left+a.right-b.left-b.right)/2;
  }
  reveal();
  if(document.fonts)document.fonts.ready.then(reveal);
  if(window.ResizeObserver && link)new ResizeObserver(reveal).observe(link);
  window.addEventListener('resize',reveal);
})();
/* 25/12/2026 المفضلة: روابط الأصناف بس على المتصفح ده. مابتتبعتش لأي مكان، ومنفصلة عن حساب الروشتة. */
(function () {
  var cached, ids = [];
  var noticeTimer;
  function notify(text) {
    var msg = document.getElementById('mw-fav-note');
    if (msg) { clearTimeout(noticeTimer); msg.textContent=text; msg.hidden=!text;
      if(text) noticeTimer=setTimeout(function(){msg.hidden=true;},7000);
    }
  }
  function list() {
    try {
      var raw = localStorage.getItem('mwFav1') || '[]';
      if (raw !== cached) {
        var l=JSON.parse(raw);
        ids = Array.isArray(l) ? Array.from(new Set(l.filter(function(s){
          return typeof s==='string' && /^[a-z0-9][a-z0-9_-]{0,249}$/i.test(s);
        }))).slice(0,300) : [];
        cached=raw;
      }
      return ids.slice();
    } catch(e) { return []; }
  }
  function mark(l) { var a=document.getElementById('mw-favlink'); if(a) { a.classList.toggle('has',!!l.length); a.setAttribute('aria-label','المفضلة'+(l.length?' ('+l.length+')':'')); } }
  function save(l) {
    try {
      if(l.length) localStorage.setItem('mwFav1',JSON.stringify(l)); else localStorage.removeItem('mwFav1');
      notify(''); mark(list()); if(window.mwWatch) window.mwWatch.changed(); return true;
    } catch(e) { notify('المتصفح ماقدرش يحفظ التغيير. راجع المساحة أو إعدادات التخزين.'); return false; }
  }
  window.mwFav={list:list,has:function(s){return list().indexOf(s)>=0;},clear:function(){return save([]);},
    toggle:function(s){
      var l=list(), i=l.indexOf(s);
      if(i>=0) l.splice(i,1);
      else if(l.length>=300){notify('المفضلة وصلت لـ٣٠٠ صنف. احذف صنف الأول.');return false;}
      else l.unshift(s);
      return save(l) ? i<0 : i>=0;
    }};
  mark(list());
  window.addEventListener('storage',function(e){if(!e.key || e.key==='mwFav1')mark(list());});
  window.addEventListener('pageshow',function(e){if(e.persisted)mark(list());});
})();
