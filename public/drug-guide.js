/* دليل الأدوية /drug-guide: البحث + البدائل + حساب الروشتة.
   الروشتة فى ذاكرة الصفحة بس: مابتتبعتش ومابتتحفظش، وبتتمسح لما الصفحة تتقفل.
   الجرعة بيكتبها الزائر من روشتته — إحنا مابنقترحش جرعة ولا مدة. */
(function (root) {
  // ---- الحساب (صافي، متجرب فى test/drug-guide-calc.test.mjs) ----
  // l = {boxes, perDay, days} ؛ d = {price, n, alts:[{price,n}]}
  function unitsNeeded(l, d) { return l.perDay > 0 && l.days > 0 && d.n ? l.perDay * l.days : 0; }
  function boxesOf(l, d) { var u = unitsNeeded(l, d); return u ? Math.ceil(u / d.n - 1e-9) : l.boxes; }
  function best(l, d) { // أقل تكلفة لنفس الكمية (علب كاملة)، مش أقل سعر قرص بس
    var cost = boxesOf(l, d) * d.price, need = unitsNeeded(l, d) || l.boxes * d.n, b = null;
    if (!d.n || d.sensitive || d.market) return null; // سعر السوق قديم: مابنبنيش عليه «هتوفر»
    d.alts.forEach(function (a) {
      if (!a.n) return;
      var k = Math.ceil(need / a.n - 1e-9), c = k * a.price;
      if (c < cost - 0.005 && (!b || c < b.cost)) b = { alt: a, boxes: k, cost: c, save: cost - c };
    });
    return b;
  }
  var calc = { boxesOf: boxesOf, best: best };
  if (typeof module !== 'undefined' && module.exports) { module.exports = calc; return; }
  root.QuaninyGuideCalc = calc;
  if (!root.document) return;

  var $ = function (id) { return document.getElementById(id); };
  var q = $('dgq'), res = $('dgres'), panel = $('dgitem'), rx = $('dgrx');
  if (!q) return;
  var DB = null, loading = null, MK = null, mkDate = '', mkDate2 = '', cur = -1, lines = [], showAll = false, showMk = false, av = null;
  var ST = ['', 'غير متوفر فى السوق', 'لسه مانزلش السوق', 'ملغي', 'مستورد غير مسجل فى مصر']; // حالة صنف السوق، من الملف
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function money(n) { return Number(n).toLocaleString('en-US', { maximumFractionDigits: 2 }) + ' جنيه'; }
  function boxes(n) { return n === 1 ? 'علبة' : n === 2 ? 'علبتين' : n + (n <= 10 ? ' علب' : ' علبة'); }
  // نفس تطبيع البحث فى catalog.js
  function norm(s) { return String(s || '').toLowerCase().replace(/[ً-ْـ]/g, '').replace(/[أإآا]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي').replace(/[^a-z0-9ء-ي]+/g, ' ').trim(); }
  function loose(s) { return norm(s).replace(/(\S)ا(?=\S)/g, '$1').replace(/(.)\1+/g, '$1'); }

  function load() {
    return loading || (loading = fetch('/drug-guide/data.json').then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (j) {
      DB = j.rows.map(function (r, i) {
        var t = r[1] + ' ' + r[2] + ' ' + r[3];
        return { i: i, slug: r[0], ar: r[1] || r[2], en: r[2], ing: r[3], price: r[4], n: r[5], unit: r[6], sensitive: !!(r[7] & 1), rx: !!(r[7] & 2), care: !!(r[7] & 4), st: 0, cid: 'm' + r[10], img: r[11] || '', use: j.uses[r[8]] || '', ai: r[9], t: norm(t), l: loose(t), first: norm(r[1]) + '|' + norm(r[2]) };
      });
      DB.forEach(function (d) { d.alts = d.ai.map(function (k) { return DB[k]; }); d.mk = []; });
      loadMarket();
    }).catch(function (e) { loading = null; throw e; }));
  }
  // باقي السوق: بيوصل لوحده بعد أصنافنا على ملفين (Drug Eye ثم قايمة الموزع). لو واحد فشل الدليل بيفضل شغال باللي وصل
  var by = {};
  function dmy(s) { return s.split('-').reverse().map(Number).join('/'); }
  function loadMarket() {
    if (MK) return;
    MK = 'loading';
    addFile('market', function () { addFile('market-more', function () { MK = 'ready'; refresh(); }, function () { MK = 'ready'; refresh(); }); refresh(); }, function () { MK = null; });
  }
  function refresh() {
    if (q.value.trim().length > 1) search();
    if (cur >= 0) draw(); else openHash();
  }
  function addFile(name, done, fail) {
    fetch('/drug-guide/' + name + '.json').then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (j) {
      var base = DB.length, sup = name !== 'market', touched = {}, all = [];
      if (sup) mkDate2 = dmy(j.date); else mkDate = dmy(j.date);
      var one = function (r, k) {
        var t = r[0] + ' ' + r[1] + ' ' + r[2], id = sup ? 's-' + r[9] : 'x-' + r[0].toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''), d = { i: base + k, market: true, sup: sup, slug: id, cid: id, rx: !!(r[6] & 2), care: !!(r[6] & 4), st: sup ? 0 : r[9] || 0, old: !r[3], g: r[7], ar: r[0], en: sup ? r[1] : '', ing: r[2], price: r[3], n: r[4], unit: r[5], sensitive: !!(r[6] & 1), use: '', t: norm(t), l: loose(t), first: norm(r[1]) + '|' + norm(r[0]), alts: r[8].map(function (x) { return DB[x]; }), mk: [], img: !j.img || !r[10] ? '' : j.img[0] + (sup ? r[9] : r[10]) + j.img[1] };
        if (r[7] >= 0 && !d.st && !d.old) { (by[r[7]] = by[r[7]] || []).push(d); touched[r[7]] = 1; }
        all.push(d);
      };
      var step = function (k) {
        j.rows.slice(k, k + 1200).forEach(function (r, n) { one(r, k + n); });
        if (k + 1200 < j.rows.length) return setTimeout(step, 0, k + 1200);
        all.forEach(function (d) { DB.push(d); });
        Object.keys(touched).forEach(function (g) {
          by[g].sort(function (a, b) { return a.ar < b.ar ? -1 : 1; });
          by[g].forEach(function (d) { d.mk = by[g]; });
          by[g][0].alts.forEach(function (o) { o.mk = by[g]; });
        });
        all.forEach(function (d) { if ((d.st || d.old) && by[d.g]) d.mk = by[d.g]; }); // الملغي بيعرض البدايل، ومابيتعرضش كبديل
        done();
      };
      step(0);
    }).catch(fail);
  }
  function dateOf(d) { return d.sup ? mkDate2 : mkDate; }
  function ltr(d) { return d.market && !d.sup ? ' dir="ltr"' : ''; } // أصناف Drug Eye عنوانها إنجليزي
  function search() {
    var v = q.value.trim();
    if (v.length < 2) { res.innerHTML = ''; return; }
    load().then(function () {
      if (q.value.trim() !== v) return;
      var w = norm(v).split(' ').filter(Boolean), lw = loose(v).split(' ').filter(Boolean), nv = norm(v);
      if (!w.length) { res.innerHTML = ''; return; }
      var hit = DB.filter(function (x) { return w.every(function (k) { return x.t.indexOf(k) >= 0; }) || (lw.join('').length > 2 && lw.length === w.length && lw.every(function (k) { return x.l.indexOf(k) >= 0; })); }); // المطابقة المتساهلة من 3 حروف وطالع، وإلا «zzzz» بتطابق كل حاجة
      if (!hit.length && nv.replace(/ /g, '').length > 4) { var nj = nv.replace(/ /g, ''); hit = DB.filter(function (x) { return x.t.replace(/ /g, '').indexOf(nj) >= 0; }); } // «alphachymotrypsin» = «Alpha Chymotrypsin»
      var rank = function (x) { return (x.first.split('|').some(function (f) { return f.indexOf(nv) === 0; }) ? 0 : 2) + (x.st ? 1 : 0); }; // اللي بيبدأ بالكلمة الأول
      hit.sort(function (a, b) { return !!a.market - !!b.market || rank(a) - rank(b) || a.i - b.i; }); // أصناف كوانيني الأول
      var found = hit.length, mkt = hit.filter(function (x) { return x.market; }), own = hit.filter(function (x) { return !x.market; }).slice(0, Math.max(14, 40 - mkt.length)); hit = own.concat(mkt.slice(0, 40 - own.length));
      res.innerHTML = hit.length ? '<ul>' + hit.map(function (x) {
        return '<li><button type="button" data-pick="' + x.i + '"><b' + ltr(x) + '>' + esc(x.ar) + '</b>' + (x.market ? '<span>' + (x.st ? '<i class="dg-st">' + ST[x.st] + '</i>' : (x.care && !x.sup ? 'عناية وتجميل' : 'من باقي السوق') + (x.old ? '' : '، سعر تقريبي')) + '</span>' : '<span dir="ltr">' + esc(x.en) + '</span>') + '<em>' + (x.st === 4 || x.old ? '' : money(x.price)) + '</em></button></li>';
      }).join('') + '</ul>' + (found > hit.length ? '<p class="med-none">ظاهر ' + hit.length + ' من ' + found.toLocaleString('en-US') + ' نتيجة. اكتب الاسم أدق أو ضيف التركيز.</p>' : '') : MK === 'loading' ? '<p class="med-none">بندوّر فى باقي السوق…</p>' : '<p class="med-none">الصنف ده مش فى الدليل دلوقتي. جرّب الاسم بالإنجليزي أو المادة الفعالة، أو <a href="' + esc(waGuide('عايز أسأل عن ' + v + '، مالقيتوش فى دليل الأدوية', '')) + '" target="_blank" rel="noopener">اسأل الصيدلي على واتساب</a>.</p>';
    }).catch(function () { res.innerHTML = '<p class="med-none">البيانات ماوصلتش. اتأكد من النت واكتب تاني.</p>'; });
  }

  function per(d) { return d.n && d.n !== 1 ? money(d.price / d.n) + ' ' + 'لل' + d.unit : ''; }
  function altRow(d, a) {
    var tag = '';
    if (d.n && a.n && !d.market && !a.market) { // مقارنة الأسعار بين أسعار من نفس التاريخ بس
      var p = Math.round((1 - (a.price / a.n) / (d.price / d.n)) * 100);
      tag = p >= 2 ? '<span class="dg-less">أرخص ' + p + '%</span>' : p <= -2 ? '<span class="dg-more">أغلى ' + -p + '%</span>' : '<span class="dg-same">نفس السعر تقريبًا</span>';
    }
    return '<li><button type="button" class="dg-name" data-pick="' + a.i + '"><b' + ltr(a) + '>' + esc(a.ar) + '</b><span dir="ltr">' + esc(a.en) + '</span></button>' +
      '<div class="dg-cost"><strong>' + money(a.price) + '</strong><span>' + per(a) + '</span></div>' + '<div class="dg-tag">' + tag + '</div></li>';
  }
  function draw() {
    if (cur < 0) { panel.innerHTML = ''; return; }
    var d = DB[cur], alts = d.alts, shown = showAll ? alts : alts.slice(0, 6);
    panel.innerHTML = '<div class="dg-card">' + (d.img ? '<img class="dg-img" src="' + esc(d.img) + '" width="300" height="300" alt="' + esc(d.ar) + '" decoding="async">' : '') + '<h2 tabindex="-1" id="dgname"' + ltr(d) + '>' + esc(d.ar) + '</h2><p class="dg-en" dir="ltr">' + esc(d.en) + '</p>' +
      (d.st === 4 || d.old ? '' : '<div class="dg-price"><strong>' + money(d.price) + '</strong>' + (d.st ? '<span>آخر سعر فى الملف</span>' : per(d) ? '<span>' + per(d) + '</span>' : '') + '</div>') +
      (d.st ? '<p class="dg-info"><b>' + ST[d.st] + '</b> حسب بيانات ' + mkDate + '. الصفحة دي للمعرفة بس.' + (d.alts.length || d.mk.length ? ' تحت هتلاقي أسماء تانية بنفس المادة والتركيز.' : '') + '</p>' : d.market ? '<p class="dg-info">الصنف ده من باقي السوق، مش من كتالوج كوانيني. ' + (d.old ? 'السعر اللي عندنا ليه قديم فمش معروض' : 'السعر تقريبي بتاريخ ' + dateOf(d) + (d.sup ? ' من قايمة موزع، وممكن يكون سعر قديم' : '')) + '. اسأل الصيدلي يأكدلك السعر والتوفر.</p>' : '') +
      (d.ing ? '<p class="dg-ing">المادة الفعالة: <bdi>' + esc(d.ing) + '</bdi></p>' : '') + (d.use ? '<p>' + esc(d.use) + '</p>' : '') +
      '<div class="dg-act">' + buyHtml(d) + (d.st || d.old ? '' : '<button type="button" class="btn btn-outline" data-add="' + d.i + '">ضيف لحساب الروشتة</button>') + '</div>' + (d.img && d.market ? '<p class="dg-note dg-imgnote">الصورة للتوضيح، وشكل العلبة ممكن يختلف.</p>' : '') + '<p class="dg-jump">' + jump() + '</p></div>' +
      (alts.length ? '<h3 class="dg-h">' + (d.market ? 'أصناف كوانيني' : 'بدائل') + ' بنفس المادة والتركيز والشكل (' + alts.length + ')</h3>' +
        (d.sensitive ? '<p class="dg-warn">الدوا ده فرق بسيط فيه بيأثر على العلاج. ماتغيّرش النوع من غير الدكتور، حتى لو المادة واحدة.</p>' : '<p class="dg-note">مترتبة من الأرخص بسعر الوحدة. اسأل الصيدلي أو الدكتور قبل التبديل.</p>') +
        '<ul class="dg-alts">' + shown.map(function (a) { return altRow(d, a); }).join('') + '</ul>' +
        (alts.length > shown.length ? '<button type="button" class="btn btn-outline" data-more>اعرض الـ ' + alts.length + ' بديل</button>' : '')
        : d.care || d.mk.length ? '' : '<p class="dg-note">مفيش بديل مؤكد فى الدليل للصنف ده. <a href="https://wa.me/201036181518?text=' + encodeURIComponent('عايز أسأل عن بديل ' + (d.en || d.ar)) + '" target="_blank" rel="noopener">اسأل الصيدلي على واتساب</a>.</p>') + marketHtml(d);
  }
  // 🆕 23/12/2026 الدليل معلومات بس، من غير سلة ولا طلب (قرار الصيدلي): أصنافنا ← صفحة الصنف وفيها السلة، والسوق ← واتساب
  function buyHtml(d) {
    if (!d.market) return '<a class="btn btn-solid" href="/products/' + esc(d.slug) + '">صفحة الصنف</a>' + (av && avIsOut(av, d.cid) ? '<span class="dg-out">غير متوفر حاليًا</span>' : '');
    return d.st === 4 ? '' : '<a class="btn btn-solid" href="' + esc(waGuide('عايز أسأل عن ' + (d.st ? 'بديل ' : 'سعر وتوفر ') + d.ar, d.slug)) + '" target="_blank" rel="noopener">اسأل الصيدلي على واتساب</a>';
  }
  // رسالة الدليل: من غير «مكتوب إنه غير متوفر» بتاعة waAsk، لأن حالة صنف السوق مش معروفة
  function waGuide(m, slug) { return 'https://wa.me/201036181518?text=' + encodeURIComponent('السلام عليكم، ' + m + (slug ? '\nhttps://quaniny.com/drug-guide#' + slug : '')); }
  function marketHtml(d) {
    var m = d.mk.filter(function (x) { return x !== d; }), s = showMk ? m : m.slice(0, 5);
    return m.length ? '<h3 class="dg-h">أسماء تانية فى السوق لنفس الدوا (' + m.length + ')</h3><p class="dg-note">من باقي السوق، مش من كتالوج كوانيني. الأسعار تقريبية بتاريخ ' + (s.some(function (x) { return !x.sup; }) ? mkDate : mkDate2) + (s.some(function (x) { return x.sup; }) && s.some(function (x) { return !x.sup; }) ? ' و' + mkDate2 : '') + '.' + (d.sensitive && !d.alts.length ? ' الدوا ده فرق بسيط فيه بيأثر على العلاج، ماتغيّرش النوع من غير الدكتور.' : '') + '</p><ul class="dg-alts">' + s.map(function (a) { return altRow(d, a); }).join('') + '</ul>' + (m.length > s.length ? '<button type="button" class="btn btn-outline" data-mkmore>اعرض الـ ' + m.length + ' اسم</button>' : '') : '';
  }
  function jump() { return lines.length ? '<a href="#dgrx">شوف حساب الروشتة (' + lines.length + ')</a>' : ''; }
  function pick(i, quiet) { cur = i; if (window.track) track('guide_item', { source: DB[i].sup ? 'distributor' : DB[i].market ? 'market' : 'ours', photo: DB[i].img ? 1 : 0 }); // العدد والنوع بس، من غير اسم الصنف
     showAll = showMk = false; res.innerHTML = ''; q.value = ''; draw(); if (!quiet) { var h = $('dgname'); h.focus({ preventScroll: true }); h.scrollIntoView({ block: 'center' }); } }

  function lineHtml(l, k) {
    var d = DB[l.i], b = boxesOf(l, d), course = l.perDay > 0 && l.days > 0 && d.n, w = best(l, d), solid = d.n && !/^(مل|جم)$/.test(d.unit);
    return '<li data-k="' + k + '"><div class="dg-lt"><b>' + esc(d.ar) + '</b><button type="button" class="dg-x" data-del="' + k + '" aria-label="شيل ' + esc(d.ar) + '">شيل</button></div>' +
      '<div class="dg-lr"><div class="dg-step" role="group" aria-label="عدد العلب"><button type="button" data-step="-1" aria-label="علبة أقل"' + (course || b <= 1 ? ' disabled' : '') + '>−</button><output>' + boxes(b) + '</output><button type="button" data-step="1" aria-label="علبة زيادة"' + (course ? ' disabled' : '') + '>+</button></div><strong>' + money(b * d.price) + '</strong></div>' +
      (solid ? '<div class="dg-dose"><label>كام ' + esc(d.unit) + ' فى اليوم<input type="number" inputmode="decimal" min="0" max="50" step="0.5" data-f="perDay" value="' + (l.perDay || '') + '"></label><label>كام يوم<input type="number" inputmode="numeric" min="0" max="365" step="1" data-f="days" value="' + (l.days || '') + '"></label></div>' : '') +
      (d.market ? '<p class="dg-note">سعر السوق بتاريخ ' + dateOf(d) + '، للتقدير بس.</p>' : '') +
      (w ? '<p class="dg-save">' + esc(w.alt.ar) + (w.boxes > 1 ? ' (' + boxes(w.boxes) + ')' : '') + ' بـ ' + money(w.cost) + '، أوفر ' + money(w.save) + ' <button type="button" data-swap="' + k + '" data-to="' + w.alt.i + '">احسب بيه</button></p>' : '') + '</li>';
  }
  function drawRx() {
    var jp = panel.querySelector('.dg-jump'); if (jp) jp.innerHTML = jump();
    var total = 0, low = 0;
    lines.forEach(function (l) { var d = DB[l.i], c = boxesOf(l, d) * d.price, w = best(l, d); total += c; low += w ? w.cost : c; });
    rx.innerHTML = '<h2>حساب الروشتة</h2>' + (lines.length ? '<ul class="dg-lines">' + lines.map(lineHtml).join('') + '</ul>' +
      '<div class="dg-total"><span>الإجمالي</span><strong>' + money(total) + '</strong></div>' +
      (low < total - 0.005 ? '<div class="dg-low"><span>بأرخص البدائل</span><strong>' + money(low) + '</strong></div><p class="dg-note">التبديل بموافقة الصيدلي أو الدكتور.</p>' : '') +
      '<button type="button" class="btn btn-outline" data-clear>امسح الروشتة</button>'
      : '<p>ابحث عن الدوا واضغط «ضيف لحساب الروشتة».</p>') +
      '<p class="dg-note">الحساب بعلب كاملة وبيتم على جهازك بس. مابنحفظش الروشتة ولا بنشوفها.</p>';
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('button'); if (!b) return;
    var g = function (a) { return b.getAttribute(a); };
    if (g('data-pick') != null) pick(+g('data-pick'));
    else if (g('data-more') != null) { showAll = true; draw(); }
    else if (g('data-mkmore') != null) { showMk = true; draw(); }
    else if (g('data-add') != null) {
      var i = +g('data-add'), have = lines.filter(function (l) { return l.i === i; })[0];
      if (have) have.boxes++; else lines.push({ i: i, boxes: 1, perDay: 0, days: 0 });
      drawRx(); b.textContent = 'اتضاف ✓'; setTimeout(function () { b.textContent = 'ضيف لحساب الروشتة'; }, 1400);
    }
    else if (g('data-del') != null) { lines.splice(+g('data-del'), 1); drawRx(); }
    else if (g('data-swap') != null) {
      var l = lines[+g('data-swap')], w = best(l, DB[l.i]); if (!w) return;
      l.boxes = w.boxes; l.i = w.alt.i; drawRx();
    }
    else if (g('data-step') != null) { var s = lines[+b.closest('li').getAttribute('data-k')]; s.boxes = Math.max(1, Math.min(99, s.boxes + +g('data-step'))); drawRx(); }
    else if (g('data-clear') != null) { lines = []; drawRx(); }
  });
  rx.addEventListener('change', function (e) { // change مش input: عشان الخانة ماتتقفلش والزائر بيكتب
    var f = e.target.getAttribute('data-f'); if (!f) return;
    var k = +e.target.closest('li').getAttribute('data-k'), v = parseFloat(e.target.value), max = f === 'days' ? 365 : 50;
    lines[k][f] = v > 0 ? Math.min(max, v) : 0;
    setTimeout(function () { // بعد ما الـ focus يتنقل للخانة اللي بعدها، نرجّعه بعد إعادة الرسم
      var a = document.activeElement, af = a && a.getAttribute && a.getAttribute('data-f'), ak = af && a.closest('li').getAttribute('data-k');
      drawRx();
      var n = af && rx.querySelector('li[data-k="' + ak + '"] [data-f="' + af + '"]'); if (n) n.focus();
    }, 0);
  });
  panel.addEventListener('error', function (e) { // صورة ماوصلتش ← تختفي هي وجملتها
    if (e.target.className !== 'dg-img') return;
    var n = panel.querySelector('.dg-imgnote'); if (n) n.remove(); e.target.remove();
  }, true);
  var t; q.addEventListener('input', function () { clearTimeout(t); t = setTimeout(search, 150); });
  q.addEventListener('focus', function () { load().catch(function () {}); }, { once: true });
  drawRx();
  // /drug-guide#slug — لينك صنف (من عندنا أو x-… من السوق، والأخير بيتفتح لما ملف السوق يوصل)
  function openHash() {
    var h = ''; try { h = decodeURIComponent(location.hash.slice(1)); } catch (e) { return; }
    var d = h && DB && DB.filter(function (x) { return x.slug === h; })[0]; if (d) pick(d.i, true);
  }
  if (location.hash.length > 1) load().then(openHash).catch(function () {});
  window.addEventListener('hashchange', function () { if (location.hash.length > 1 && location.hash !== '#dgrx') load().then(openHash).catch(function () {}); });
  if (window.avGet) avGet(0).then(function (a) { av = avParse(a); if (av && cur >= 0) draw(); }).catch(function () {}); // مااتقراش ← مفيش منع
})(typeof window !== 'undefined' ? window : globalThis);
