/* medawix.com (دليل الأدوية): البحث + البدائل + حساب الروشتة.
   26/12/2026 mwRx بيحفظ معرفات العبوات والكميات على نفس المتصفح، والأسعار بتتقري من الدليل.
   🆕 24/12/2026 مفيش أفضلية لأصناف معينة فى البحث، والبدايل بحداثة السعر ثم الأرخص. ومفيش سلة ولا طلب (قرار الصيدلي).
   الجرعة بيكتبها الزائر من روشتته — إحنا مابنقترحش جرعة ولا مدة. */
(function (root) {
  // ---- الحساب (صافي، متجرب فى test/drug-guide-calc.test.mjs) ----
  // l = {boxes, perDay, days} ؛ d = {price, n, alts:[{price,n}]}
  function unitsNeeded(l, d) { return l.perDay > 0 && l.days > 0 && d.n ? l.perDay * l.days : 0; }
  // 🆕 26/12/2026 سعر الشريط (طلب الصيدلي): l.s = الحساب بالشريط. بيشتغل بس لو عدد الشرايط مؤكد (d.strips من data/strips.json)
  function inStrips(l, d) { return !!(l.s && d.strips > 1 && d.n); }
  function packOf(l, d) { return inStrips(l, d) ? { n: d.n / d.strips, price: d.price / d.strips } : { n: d.n, price: d.price }; }
  function boxesOf(l, d) { var u = unitsNeeded(l, d); return u ? Math.ceil(u / packOf(l, d).n - 1e-9) : l.boxes; } // عدد العلب أو الشرايط
  function costOf(l, d) { return Math.round(boxesOf(l, d) * packOf(l, d).price * 100) / 100; }
  function best(l, d) { // أقل تكلفة لنفس الكمية (علب كاملة)، مش أقل سعر قرص بس
    var cost = costOf(l, d), need = unitsNeeded(l, d) || l.boxes * packOf(l, d).n, b = null;
    if (!d.n || d.sensitive || d.market) return null; // سعر السوق قديم: مابنبنيش عليه «هتوفر»
    d.alts.forEach(function (a) {
      if (!a.n || (inStrips(l, d) && !inStrips(l, a))) return; // شريط بشريط، أو علبة بعلبة
      var p = packOf(l, a), k = Math.ceil(need / p.n - 1e-9), c = Math.round(k * p.price * 100) / 100;
      if (c < cost - 0.005 && (!b || c < b.cost)) b = { alt: a, boxes: k, cost: c, save: cost - c };
    });
    return b;
  }
  // السعر المحدّث الأول ثم التقريبي، وجوه كل قسم من الأرخص بسعر الوحدة. اتجرب ترتيب واحد 24/12 واترفض:
  // 407 من 1773 صنف كان أول بديل ليهم سعر قديم أقل من نص أرخص سعر محدّث (Clavosigma بـ 36 قدام 130). الفاصل حداثة السعر، مش مين بيبيع
  function altsOf(d, plain) { // plain = للعدد بس، من غير ترتيب
    var seen = {}, u = function (x) { return x.n ? x.price / x.n : Infinity; };
    var l = d.alts.concat(d.mk).filter(function (x) { if (x === d || seen[x.i]) return false; seen[x.i] = 1; return true; });
    return plain ? l : l.sort(function (a, b) { var x = u(a), y = u(b); return !!a.market - !!b.market || (x === y ? a.price - b.price : x - y); });
  }
  // 26/12/2026 الحساب بالقروش من سعر العلبة، مابنضربش سعر قرص متقرّب.
  function quote(d, need) {
    if (!Number.isInteger(need) || need<1 || need>9999 || !Number.isInteger(d.n) || d.n<1 ||
        d.market || d.sensitive || !Number.isFinite(d.price) || d.price<=0) return null;
    var boxes=Math.ceil(need/d.n), cents=Math.round(d.price*100);
    if(!cents)return null;
    return {boxes:boxes, spare:boxes*d.n-need, total:boxes*cents, each:cents/d.n};
  }
  // 🆕 30/12/2026 نفس المادة بتركيز أو شكل تاني: مش بديل، فبيتعرض لوحده. نفس شكل الصنف المفتوح الأول
  var KIND = [/\b(eye|ophth\w*|ear|otic|nasal)\b/i, /\b(cream|oint\w*|gel|lotion|spray|patch\w*|topical|top)\b/i, /\b(supp\w*|ovules?|vag\w*)\b/i, /\b(amps?|ampoules?|vials?|inj\w*|syringes?|pen|cartridges?|inf|infusion)\b/i, /\b(syrup|syr|syp|susp\w*|drops?|dps|oral sol\w*)\b/i, /\b(sach\w*|eff\w*)\b/i, /(tab|cap|caplet|lozenge|softgel)/i];
  function kind(d) { var s = d.en || d.ar; for (var i = 0; i < KIND.length; i++) if (KIND[i].test(s)) return i; return -1; }
  function familyOf(d, list, alts) {
    var skip = {}, k = kind(d), name = function (x) { return String(x.en || x.ar).toLowerCase(); }; alts.forEach(function (a) { skip[a.i] = 1; });
    return (list || []).filter(function (x) { return x !== d && x !== d.twin && !skip[x.i] && !x.st && !x.old && !x.odd && !x.twin; })
      .sort(function (a, b) { return (kind(b) === k) - (kind(a) === k) || (name(a) < name(b) ? -1 : 1); });
  }
  var calc = { quote:quote, boxesOf: boxesOf, costOf: costOf, inStrips: inStrips, best: best, altsOf: altsOf, familyOf: familyOf };
  if (typeof module !== 'undefined' && module.exports) { module.exports = calc; return; }
  root.MedawixCalc = calc;
  if (!root.document) return;

  var $ = function (id) { return document.getElementById(id); };
  var q = $('dgq'), res = $('dgres'), panel = $('dgitem'), rx = $('dgrx'), fav = $('dgfav'), note = $('dgnote');
  if (!q) return;
  var DB = null, loading = null, MK = null, ourDate = '', mkDate = '', mkDate2 = '', cur = -1, lines = root.mwRx.read(), showAll = false, showFam = false, at = {};
  var ST = ['', 'غير متوفر فى السوق', 'لسه مانزلش السوق', 'ملغي', 'مستورد غير مسجل فى مصر']; // حالة صنف السوق، من الملف
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  var currency = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 });
  function money(n) { return currency.format(n) + ' جنيه'; }
  function item(l) { return DB && DB[at[l.slug]] || null; } // null = لسه بيتحمل أو مش فى الدليل
  function noPrice(d) { return !!(d.st || d.old); } // سعره مش معروض، فمابيدخلش فى الإجمالي
  function boxes(n) { return n === 1 ? 'علبة' : n === 2 ? 'علبتين' : n + (n <= 10 ? ' علب' : ' علبة'); }
  // 🆕 29/12/2026 الجزء اللي بيتباع من العلبة: شريط، أو أمبول/فيال لوحده (d.strips = d.n)
  function partOf(d) { return /^(أمبول|فيال)$/.test(d.unit) ? d.unit : 'شريط'; }
  function partsOf(d) { return partOf(d) === 'شريط' ? 'شرايط' : d.unit + 'ات'; }
  function sheets(n, d) { var p = partOf(d); return n === 1 ? p : n === 2 ? p + 'ين' : n + ' ' + (n <= 10 ? partsOf(d) : p); }
  function amount(l, d, n) { return inStrips(l, d) ? sheets(n, d) : boxes(n); }
  function strip(d) { return d.strips > 1 && !noPrice(d) ? d.price / d.strips : 0; } // 0 = مش مؤكد، فمابيتعرضش
  function pills(n, unit) { return n + ' ' + (n > 10 ? unit : unit === 'قرص' ? 'أقراص' : unit === 'كبسولة' ? 'كبسولات' : unit === 'لبوسة' ? 'لبوسات' : unit); }
  var ENG = root.MwSearch.create(); // البحث نفسه فى medawix-search.js

  function load() {
    return loading || (loading = fetch('/medawix/data.json').then(function (r) { if (!r.ok) throw 0; var h = r.headers; root.mwSet = h && h.get('x-mw-set') || ''; root.mwData = h && h.get('x-mw-data') || ''; return r.json(); }).then(function (j) {
      ourDate = dmy(j.date);
      var ours = j.rows.map(function (r, i) {
        return { i: i, slug: r[0], ar: r[1] || r[2], en: r[2], ing: r[3], price: r[4], n: r[5], unit: r[6], sensitive: !!(r[7] & 1), rx: !!(r[7] & 2), care: !!(r[7] & 4), st: 0, cid: 'm' + r[10], img: r[11] || '', strips: r[12] || 0, use: j.uses[r[8]] || '', ai: r[9], fam: j.fam ? j.fam[i] : -1 };
      });
      ours.forEach(function (d) { d.alts = d.ai.map(function (k) { return ours[k]; }); d.mk = []; });
      return new Promise(function (ok) { (function part(k) { // التجهيز على دفعات عشان الكتابة ماتهنجش
        ours.slice(k, k + 600).forEach(ENG.add); if (k + 600 < ours.length) return setTimeout(part, 0, k + 600);
        ours.forEach(function (d) { at[d.slug] = d.i; }); DB = ours; ok();
      })(0); });
    }).catch(function (e) { loading = null; throw e; }));
  }
  // باقي السوق: بيوصل لوحده بعد أصنافنا على ملفين (Drug Eye ثم قايمة الموزع). لو واحد فشل الدليل بيفضل شغال باللي وصل
  var by = {}, received = {}, dismissed = false;
  function dmy(s) { return s.split('-').reverse().map(Number).join('/'); }
  function loadMarket() {
    if (MK === 'loading' || MK === 'ready') return;
    if (q.closest('.dg-search').dataset.market === '0') { MK = 'ready'; return; }
    MK = 'loading';
    // 25/12: ننزّل الملفين مع بعض، ونضيف كل واحد لوحده عشان ما يتكررش رقم الصنف.
    var files = ['market', 'market-more'].filter(function (name) { return !received[name]; });
    var pending = files.map(function (name) {
      return fetch('/medawix/' + name + '.json' + (root.mwSet ? '?set=' + root.mwSet : '')).then( // 28/12 نفس مجموعة data.json، الصفوف مربوطة بالرقم
        function (r) {
        if (!r.ok) throw Error(name + ' HTTP ' + r.status);
        return r.json();
      }).catch(function (error) { console.warn(error); return null; });
    });
    function next(i) {
      if (i === files.length) {
        MK = received.market && received['market-more'] ? 'ready' : 'partial';
        refresh(); return;
      }
      pending[i].then(function (j) {
        if (!j) return next(i + 1);
        addFile(files[i], j, function () {
          received[files[i]] = true;
          if (i + 1 < files.length) refresh();
          next(i + 1);
        });
      });
    }
    next(0);
  }
  function refresh() {
    if (!dismissed && q.value.trim().length > 1) search();
    if (cur >= 0) drawAlternatives(); else if (!q.value.trim()) openHash();
    if (fav && favWaiting) drawFav();
    if (note) root.mwNote.draw(noteInfo);
    if (waiting) keepFocus(drawRx); // السعر وصل وفيه صنف مستنيه
  }
  function addFile(name, j, done) {
      var base = DB.length, sup = name !== 'market', touched = {}, all = [];
      if (sup) mkDate2 = dmy(j.date); else mkDate = dmy(j.date);
      // 26/12/2026 نفس العلبة موجودة فى الكتالوج الأول باسم تاني: بتظهر مرة واحدة، والبحث والمفضلة القديمة بيوصلوا لها
      var twin = {}, joins = {}; (j.same || []).forEach(function (p) { twin[p[0]] = p[1]; joins[p[0]] = p[2]; }); // p[2]: صنفنا مالوش مجموعة، فبياخد مجموعة توأمه
      var fresh = {}, freshDay = j.fresh ? dmy(j.fresh.date) : ''; // 25/12/2026 أصناف سعرها أحدث من تاريخ الملف
      if (j.fresh) j.fresh.at.forEach(function (n) { fresh[n] = 1; });
      var one = function (r, k) {
        var id = sup ? 's-' + r[9] : 'x-' + r[0].toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''), d = { i: base + k, market: true, sup: sup, slug: id, cid: id, rx: !!(r[6] & 2), care: !!(r[6] & 4), st: sup ? 0 : r[9] || 0, old: !r[3], g: r[7], ar: r[0], en: sup ? r[1] : '', ing: r[2], price: r[3], n: r[4], unit: r[5], sensitive: !!(r[6] & 1), use: '', find: sup ? '' : r[1], alts: r[8].map(function (x) { return DB[x]; }), mk: [], img: !j.img || !r[10] ? '' : j.img[0] + (sup && r[10] === 1 ? r[9] : r[10]) + j.img[1] };
        if (fresh[k]) d.day = freshDay;
        if (r[11]) { d.day = dmy(r[11].observed); d.companySource = r[11].source; }
        if (!d.img && j.extra && Object.prototype.hasOwnProperty.call(j.extra.reviewed, d.ar)) {
          d.img = j.extra.base + '/' + j.extra.reviewed[d.ar] + j.img[1];
          d.frame = true;
        }
        d.odd = !!(r[6] & 8); // 26/12/2026 سعره بعيد عن المجموعة: بيعرض البدايل ومابيتعرضش كبديل
        if (twin[k] != null) d.twin = DB[twin[k]];
        d.fam = j.fam && !r[11] ? j.fam[k] : -1;
        if (r[7] >= 0 && !d.st && !d.old && !d.odd) {
          if (d.twin) { if (joins[k]) { (by[r[7]] = by[r[7]] || []).push(d.twin); touched[r[7]] = 1; } all.push(d); return; }
          (by[r[7]] = by[r[7]] || []).push(d); touched[r[7]] = 1; }
        all.push(d);
      }, put = function (d) {
        if (d.twin) {
          at[d.slug] = d.twin.i; DB.push(d); // مكانه محجوز عشان أرقام الصفوف ماتتحركش
          if (!d.twin.img && d.img) { d.twin.img = d.img; d.twin.frame = d.frame; }
          ENG.alias(d.twin, d); return;
        }
        at[d.slug] = d.i; DB.push(d); var e = d.en, a = d.ar; if (!d.sup) { d.en = a; d.ar = d.find; d.aliasOnly = true; } ENG.add(d); d.en = e; d.ar = a; }; // صنف Drug Eye: عنوانه إنجليزي، والعربي للبحث بس
      var step = function (k) {
        j.rows.slice(k, k + 600).forEach(function (r, n) { one(r, k + n); });
        if (k + 600 < j.rows.length) return setTimeout(step, 0, k + 600);
        // 27/12/2026 مراجع العناية فقط، من غير مجموعات بدائل أو صور أو أكواد بيع.
        if (!sup && j.care) j.care.forEach(function (c) {
          if (c.price > 0 && /^https:\/\/(www\.)?imtenan\.com\/product\//.test(c.source)) {
            one([c.en, c.ar, '', c.price, 0, '', 4, -1, [], 0, 0, c], all.length);
          }
        });
        fill(0);
      };
      var fill = function (k) { // على دفعات صغيرة عشان الكتابة ماتهنجش على الموبايل
        all.slice(k, k + 600).forEach(put);
        if (k + 600 < all.length) return setTimeout(fill, 0, k + 600);
        Object.keys(touched).forEach(function (g) {
          by[g].sort(function (a, b) { return a.ar < b.ar ? -1 : 1; });
          by[g].forEach(function (d) { d.mk = by[g]; });
          by[g].forEach(function (d) { if (d.market) d.alts.forEach(function (o) { o.mk = by[g]; }); });
        });
        all.forEach(function (d) { if ((d.st || d.old || d.odd) && by[d.g]) d.mk = by[d.g]; }); // الملغي بيعرض البدايل، ومابيتعرضش كبديل
        done();
      };
      step(0);
  }
  function dateOf(d) { return d.day || (d.sup ? mkDate2 : d.market ? mkDate : ourDate); }
  function ltr(d) { return d.market && !d.sup ? ' dir="ltr"' : ''; } // أصناف Drug Eye عنوانها إنجليزي
  // الأمبول واللبوس: لو العلبة مابتتقسمش عندنا، سعر الواحدة للمعرفة بس
  function rowPrice(x) {
    if (x.st === 4 || x.old) return '';
    var s = strip(x), one = !s && !noPrice(x) && x.n > 1 && /^(أمبول|فيال|لبوسة)$/.test(x.unit);
    return money(x.price) + (s || one ? '<small>ال' + (s ? partOf(x) : x.unit) + ' ' + currency.format(s || x.price / x.n) + '</small>' : '');
  }
  function thumb(x) {
    return x.img ? '<img class="mw-thumb' + (x.frame ? ' mw-frame' : '') + '" loading="lazy" decoding="async" width="52" height="52" alt="" src="' + esc(x.img) + '">' : '';
  }
  // 28/12/2026 الإنجليزي بالتركيز والعبوة أولًا. سوق Drug Eye بيحط الإنجليزي في ar، والعربي للبحث بس.
  function primary(d) { return d.en || d.ar; }
  function nameHtml(d, main) {
    var name = primary(d), dir = /[a-z]/i.test(name) ? ' dir="ltr" lang="en"' : '';
    var ar = d.en && d.ar && d.ar !== name ? '<span class="mw-ar" dir="rtl">' + esc(d.ar) + '</span>' : '';
    return (main ? '<h2 tabindex="-1" id="dgname"' + dir + '>' + esc(name) + '</h2>' : '<b class="mw-drug"' + dir + '>' + esc(name) + '</b>') + ar;
  }
  res.addEventListener('error', function (e) { if (e.target.matches('.mw-thumb')) e.target.remove(); }, true);
  function resultRow(x, count) {
    var info = x.market ? (x.st ? '<i class="dg-st">' + ST[x.st] + '</i>' : (x.old ? 'من غير سعر' : 'سعر تقريبي') + (x.care && !x.sup ? '، عناية وتجميل' : '')) : '';
    var n = count ? '<i class="mw-n">' + (count === 2 ? 'بديلين' : count === 1 ? 'بديل واحد' : count + (count > 10 ? ' بديل' : ' بدايل')) + '</i>' : '';
    return '<li><button type="button" data-pick="' + x.i + '">' + thumb(x) + '<span class="mw-label">' + nameHtml(x) +
      '<span class="mw-meta"><em>' + rowPrice(x) + '</em>' + info + n + '</span></span></button>' + heart(x) + '</li>';
  }
  // 25/12/2026 قرار الصيدلي: قلب صغير بس جنب كل صنف (مفيش «+»). بيحفظ فى المفضلة على الجهاز، ومالوش علاقة بحساب الروشتة
  var HEART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5S3.5 15.4 3.5 9.3A4.8 4.8 0 0 1 12 6.4a4.8 4.8 0 0 1 8.5 2.9c0 6.1-8.5 11.2-8.5 11.2z"/></svg>';
  function heart(x) {
    if (rx || note) return '';
    var on = root.mwFav.has(x.slug);
    return '<button type="button" class="mw-heart' + (on ? ' on' : '') + '" data-fav="' + esc(x.slug) + '" data-label="' + esc(x.ar || x.en) + '" aria-pressed="' + on + '" aria-label="' + (on ? 'حذف من المفضلة' : 'احفظ فى المفضلة') + ' · ' + esc(x.ar || x.en) + '">' + HEART + '</button>';
  }
  function markHeart(b, on) { b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); b.setAttribute('aria-label', (on ? 'حذف من المفضلة' : 'احفظ فى المفضلة') + (b.dataset.label ? ' · ' + b.dataset.label : '')); }
  function word(h) { return /^[a-z]/.test(h) ? h[0].toUpperCase() + h.slice(1) : h; }
  // 28/12/2026 كل العبوات الأول، وبعدها قسم مستقل باسم العبوة الأولى. الاسم القريب مش بديل.
  function preview(x, alts) {
    if (!alts.length) return '';
    var few = alts.slice(0, Math.max(6, Math.min(12, alts.filter(function (a) { return !a.market; }).length)));
    return '<li class="mw-preview"><div class="mw-alt-h">بدايل <bdi>' + esc(primary(x)) + '</bdi><small>' +
      (x.sensitive ? 'الدوا ده مايتبدّلش من غير الدكتور' : 'بنفس المادة والتركيز والشكل') + '</small></div><ul class="mw-alts">' +
      few.map(function (a) { return resultRow(a, 0); }).join('') + '</ul>' +
      (alts.length > few.length ? '<button type="button" class="mw-all" data-pick="' + x.i + '">كل البدايل (' + alts.length + ')</button>' : '') + '</li>';
  }
  var resultLimit = 40;
  function resultList(hits, words) {
    var first = hits[0], shown = hits.slice(0, resultLimit);
    var rows = shown.map(function (h, k) {
      var label = k && h.suggestion && !hits[k - 1].suggestion ? '<li class="mw-suggest">اقتراحات لأسماء قريبة في الكتابة فقط. راجع الاسم والتركيز.</li>' : '';
      return label + resultRow(h.x, h.suggestion ? 0 : altsOf(h.x, true).length);
    }).join('');
    if (shown.length < hits.length) {
      rows += '<li><button type="button" class="mw-all" data-next-results>عرض نتائج أكتر (' + shown.length + ' من ' + hits.length + ')</button></li>';
    } else if (MK === 'ready' && words && first.tier === 0 && !first.suggestion) {
      var ids = new Set(hits.map(function (h) { return h.x.i; }));
      rows += preview(first.x, altsOf(first.x).filter(function (a) { return !ids.has(a.i); }));
    }
    return '<ul>' + rows + '</ul>';
  }
  // 25/12/2026: ترتيب النتايج بيتغيّر مع كل ملف. نرجع لنفس الصنف ونفس نوع الزر، مش رقم السطر.
  function rememberFocus(container, fallback) {
    var active = document.activeElement;
    if (!container.contains(active)) return function () {};
    var key = ['data-try', 'data-more', 'data-pick'].find(function (attr) { return active.hasAttribute(attr); });
    if (!key) return function () { fallback.focus({ preventScroll: true }); };
    var value = active.getAttribute(key);
    return function () {
      var match = Array.from(container.querySelectorAll('[' + key + ']')).find(function (el) {
        return el.getAttribute(key) === value && el.className === active.className;
      });
      if (match) match.focus();
      else fallback.focus({ preventScroll: true });
    };
  }
  function search(returnTo, next) {
    var v = q.value.trim();
    if (v.length < 2) { res.innerHTML = ''; return; }
    // 29/12/2026 أول نتيجة بتغيّر ارتفاع المقدمة على الكمبيوتر، فنضبط مكانها بعد الرسم.
    var firstResults = !res.firstElementChild && returnTo == null && next == null;
    if (!DB) res.innerHTML = '<p class="med-none">بنجهّز الدليل…</p>';
    load().then(function () {
      if (dismissed || q.value.trim() !== v) return;
      if (!MK) loadMarket();
      var r = ENG.search(v), hit = r.hits.map(function (h) { return h.x; }), names = [], P = root.MwSearch.parse(v);
      if (!P.words.length && !P.nums.length) { res.innerHTML = ''; return; }
      if (r.near) hit.some(function (x) { if (names.indexOf(x.head) < 0) names.push(x.head); return names.length > 5; });
      if (r.near && MK === 'loading') hit = []; // 25/12/2026 مانعرضش أسماء قريبة قبل ما باقي الدليل يوصل: ممكن الاسم الصح يكون فيه
      var restore = rememberFocus(res, q);
      res.innerHTML = hit.length ? (r.near ? '<div class="mw-near"><p>أقرب أسماء للي كتبته. راجعها على الروشتة قبل الصرف.</p>' + (names.length > 1 ? '<div class="mw-chips">' + names.map(function (n) { return '<button type="button" dir="ltr" data-try="' + esc((n + ' ' + P.nums.join(' ')).trim()) + '">' + esc(word(n)) + '</button>'; }).join('') + '</div>' : '') + '</div>' : '') +
        resultList(r.hits, P.words.length) : MK === 'loading' ? '<p class="med-none">بنكمّل البحث…</p>' : '<div class="mw-miss"><p class="med-none">الصنف ده مش فى الدليل دلوقتي. جرّب الاسم بالإنجليزي أو المادة الفعالة، أو ابعتلنا اسمه نضيفه.</p>' + mwForm({ kind: 'missing', label: 'اسم الصنف وتركيزه', hint: 'مثال: الاسم، 500 مجم، 20 قرص', value: v }) + '</div>';
      if (MK === 'partial') {
        if (!hit.length) res.innerHTML = '';
        res.insertAdjacentHTML('afterbegin','<div class="med-none">جزء من الدليل ماحمّلش. النتائج ناقصة. <button type="button" data-retry>جرّب تاني</button></div>');
      }
      if (firstResults) revealResultStart();
      if (next == null) restore();
      if (next != null) {
        var added = res.querySelectorAll('[data-pick]')[next]; if (added) added.focus();
      }
      if (returnTo != null) {
        var target = res.querySelector('[data-pick="' + returnTo + '"]');
        if (target) target.focus(); else q.focus();
      }
    }).catch(function (e) {
      console.warn('Medawix search', e);
      if (!dismissed && q.value.trim() === v) res.innerHTML = '<p class="med-none">البيانات ماوصلتش. <button type="button" data-retry>جرّب تاني</button></p>';
    });
  }

  function per(d) { return d.n && d.n !== 1 ? money(d.price / d.n) + ' لل' + (d.unit.charAt(0) === 'ل' ? d.unit.slice(1) : d.unit) : ''; } // «للبوسة» مش «لللبوسة»
  function piece(d) { return strip(d) > 0 && d.strips === d.n; } // سعر الأمبول مكتوب باسمه، فمايتكررش «للأمبول»
  function altRow(d, a) {
    var tag = '';
    if (d.n && a.n && !d.market && !a.market) { // مقارنة الأسعار بين أسعار من نفس التاريخ بس
      var p = Math.round((1 - (a.price / a.n) / (d.price / d.n)) * 100);
      tag = p >= 2 ? '<span class="dg-less">أرخص ' + p + '%</span>' : p <= -2 ? '<span class="dg-more">أغلى ' + -p + '%</span>' : '<span class="dg-same">نفس السعر تقريبًا</span>';
    }
    return '<li><button type="button" class="dg-name" data-pick="' + a.i + '">' + nameHtml(a) + '</button>' +
      '<div class="dg-cost"><strong>' + money(a.price) + '</strong><span>' + (piece(a) ? '' : per(a)) + '</span>' + (strip(a) ? '<span class="mw-su">ال' + partOf(a) + ' ' + money(strip(a)) + '</span>' : '') + '<span class="dg-when">سعر ' + dateOf(a) + '</span></div>' + '<div class="dg-tag">' + tag + '</div></li>';
  }
  var observations;
  function priceLog(d) {
    if (!observations) {
      var node = $('mw-observations');
      try { observations = node ? JSON.parse(node.textContent) : []; } catch(e) { observations=[]; }
    }
    var rows=observations.filter(function(r){return r[0]===d.slug;});
    if (!rows.length) return '';
    return '<details class="mw-rep" data-price-history><summary>سجل سعر العبوة عند الموزّع</summary>' +
      rows.map(function(r){return '<p>من ' + dmy(r[1]) + ' إلى ' + dmy(r[2]) + ' · السعر السابق ' + money(r[3]) + ' والجديد '+money(r[4])+'</p>';}).join('') +
      '<p class="dg-note">تاريخ الرصد في قائمة الموزّع، مش تاريخ سريان رسمي.</p></details>';
  }
  // 26/12/2026 فهرس عام واحد يتأخر لحد فتح المقارنة، من غير إرسال اسم الصنف أو الاختيار.
  var catalogPromise, groups=new Map(), entries=[], directory=$('mw-directory'), limit=24;
  function catalog(){
    if(!catalogPromise)catalogPromise=fetch('/medawix/compare.json',{credentials:'omit',referrerPolicy:'no-referrer'})
      .then(function(r){if(!r.ok)throw Error();return r.json();})
      .then(function(rows){
        entries=[];groups.clear();
        rows.forEach(function(g){
          g.products.forEach(function(x){
            groups.set(x.id,g);
            entries.push({x:x, text:cleanCompare([x.ar,x.en,g.label,g.form].join(' '))});
          });
        });
        entries.sort(function(a,b){return a.x.en.localeCompare(b.x.en);});
      }).catch(function(e){catalogPromise=null;throw e;});
    return catalogPromise;
  }
  function cleanCompare(t){
    return t.toLowerCase().replace(/[أإآ]/g,'ا').replace(/[٠-٩۰-۹]/g,function(c){return c.charCodeAt(0)&15;})
      .replace(/[^a-z0-9ء-ي.]+/g,' ').trim();
  }
  if(directory){
    var filter=$('mw-filter'), options=$('mw-options'), more=$('mw-next'), status=directory.querySelector('[role=status]');
    function listChoices(){
      var words=cleanCompare(filter.value).split(' ');
      var list=entries.filter(function(row){return words.every(function(w){return row.text.indexOf(w)>=0;});});
      status.textContent=list.length?'ظاهر '+Math.min(limit,list.length)+' من '+list.length+' عبوة':'مفيش عبوات مطابقة بشروط المقارنة.';
      options.innerHTML=list.slice(0,limit).map(function(row){
        var x=row.x;
        return '<a href="/#'+encodeURIComponent(x.id)+'"><bdi>'+esc(x.ar||x.en)+'</bdi>'+(x.ar && x.ar!==x.en?'<bdi dir="ltr">'+esc(x.en)+'</bdi>':'')+'</a>';
      }).join('');
      more.hidden=limit>=list.length;
    }
    directory.addEventListener('toggle',function(){
      if(!directory.open)return;
      status.textContent='بنجهّز العبوات…';
      catalog().then(listChoices).catch(function(){status.textContent='التحميل فشل. اقفل القائمة وافتحها للمحاولة تاني.';});
    });
    filter.oninput=function(){limit=24;if(entries.length)listChoices();};
    more.onclick=function(){var old=limit;limit+=24;listChoices();if(options.children[old])options.children[old].focus();};
  }
  function comparePanel(d) {
    if(d.care)return '';
    return '<details class="mw-tool mw-compare"><summary>قارن التكلفة <small dir="ltr">Medawix Compare</small></summary><div class="mw-results"></div></details>';
  }
  function setupComparison(d){
    var el=panel.querySelector('.mw-compare');
    if(!el)return;
    var area=el.querySelector('.mw-results');
    el.ontoggle=function(){
      if(!el.open||area.querySelector('input'))return;
      area.textContent='بنراجع شروط المقارنة…';
      catalog().then(function(){
        if(!panel.contains(el)||DB[cur]!==d)return;
        var group=groups.get(d.slug);
        var selected=group && group.products.find(function(x){return x.id===d.slug;});
        if(!selected){
          area.textContent='مفيش عبوات مستوفية كل الشروط للمقارنة حاليًا. بنحتاج بيانات المواد والتركيز والشكل وطريقة الاستخدام والتحرّر وحجم العبوة والسعر.';
          return;
        }
        if(selected.n!==d.n || selected.price!==d.price || d.unit!==selected.unit || d.st || d.old || d.sensitive || d.rx || dateOf(d)!==dmy(selected.day)){
          area.textContent='بيانات العبوة اختلفت. حدّث الصفحة قبل المقارنة.';return;
        }
        area.innerHTML='<p>'+esc(group.form)+'</p><bdi dir="ltr">'+esc(group.label)+'</bdi>'+
          '<label for="mw-units">الكمية المطلوبة ('+esc(selected.unit)+')</label><input id="mw-units" dir="ltr" inputmode="numeric" maxlength="5" value="'+d.n+'">'+
          '<p>الأسعار تقريبية. الترتيب بسعر الوحدة داخل كل فترة. بنحسب عبوات كاملة، والفرق عن الصنف المفتوح لنفس تاريخ الرصد فقط.</p>'+
          '<p>مقارنة أسعار فقط. مابتثبتش التكافؤ الحيوي. راجع الصيدلي والدكتور قبل أي تغيير.</p>'+
          '<div id="mw-costs" aria-live="polite"></div>';
        var input=area.querySelector('input');
        input.oninput=function(){
          var raw=input.value.trim().replace(/[٠-٩۰-۹]/g,function(c){return c.charCodeAt(0)&15;});
          area.querySelector('#mw-costs').innerHTML=costRows(group,selected,/^\d+$/.test(raw)?Number(raw):0);
        };
        input.oninput();
      }).catch(function(){area.textContent='التحميل فشل. اقفل المقارنة وافتحها للمحاولة تاني.';});
    };
  }
  function costRows(group,d,need) {
    var ref=quote(d,need);
    if(!ref)return '<p role="alert">اكتب عدد صحيح من 1 إلى 9999.</p>';
    return group.products.slice().sort(function(a,b){return b.day.localeCompare(a.day)||a.price/a.n-b.price/b.n;})
      .map(function(a){
        var c=quote(a,need),diff=ref.total-c.total;
        var old=Date.now()-Date.parse(a.day)>30*86400000;
        var label=a===d?'الصنف المفتوح':old || a.day!==d.day?'':diff===0?'نفس التكلفة':(diff>0?'توفير ':'زيادة ')+money(Math.abs(diff)/100);
        return '<article'+(a===d?' class="mw-ref"':'')+'><strong>'+esc(a.ar||a.en)+'</strong>'+(a.ar && a.en!==a.ar?'<bdi dir="ltr">'+esc(a.en)+'</bdi>':'')+
          '<p class="'+(old?'mw-historical':'dg-note')+'">'+(old?'سعر قديم · ':'')+esc(a.origin)+' · <bdi>'+esc(dmy(a.day))+'</bdi></p>'+
          '<p>العبوة '+money(a.price)+' · '+a.n+' '+esc(a.unit)+' · سعر الوحدة '+money(c.each/100)+'</p>'+
          '<b>'+c.boxes+' × عبوة = '+money(c.total/100)+'</b>'+(label?' · '+label:'')+
          (c.spare?'<p>زيادة عن الكمية المطلوبة '+c.spare+' '+esc(a.unit)+'</p>':'')+'</article>';
      }).join('');
  }
  function draw() {
    if (cur < 0) { panel.innerHTML = ''; return; }
    var d = DB[cur], alts = altsOf(d);
    panel.innerHTML = '<div class="dg-card mw-product">' + (d.img ? '<img class="dg-img' + (d.frame ? ' mw-frame' : '') + '" src="' + esc(d.img) + '" width="300" height="300" alt="' + esc(d.ar) + '" decoding="async">' : '') + nameHtml(d, true) + heart(d) +
      (d.st === 4 || d.old ? '' : '<div class="dg-price"><strong>' + money(d.price) + '</strong>' + (d.st ? '<span>آخر سعر فى الملف</span>' : per(d) && !piece(d) ? '<span>' + per(d) + '</span>' : '') + (strip(d) ? '<p class="mw-strip">ال' + partOf(d) + ' <b>' + money(strip(d)) + '</b> <span>' + (piece(d) ? 'و' : pills(d.n / d.strips, d.unit) + '، و') + 'العلبة ' + sheets(d.strips, d) + '</span></p>' : '') + '</div>') +
      (d.companySource ? '<p class="dg-info">سعر تقريبي قبل الخصم، رُصد في ' + esc(dateOf(d)) + ' على <a rel="noreferrer" href="' + esc(d.companySource) + '">موقع امتنان</a>.</p>' :
        d.st ? '<p class="dg-info"><b>' + ST[d.st] + '</b> حسب بيانات ' + mkDate + '. الصفحة دي للمعرفة بس.' + (alts.length ? ' تحت هتلاقي أسماء تانية بنفس المادة والتركيز.' : '') + '</p>' : d.market ? '<p class="dg-info">' + (d.old ? 'السعر اللي عندنا للصنف ده قديم فمش معروض' : 'السعر تقريبي بتاريخ ' + dateOf(d) + (d.sup ? ' من قايمة موزع، وممكن يكون سعر قديم' : '')) + '. السعر الأكيد هو المطبوع على العلبة.</p>' : '<p class="dg-note">سعر ' + ourDate + '.</p>') +
      (d.ing ? '<p class="dg-ing">المادة الفعالة: <bdi>' + esc(d.ing) + '</bdi></p>' : '') + (d.use ? '<p>' + esc(d.use) + '</p>' : '') +
      '</div><div id="dg-alternatives"></div><div class="dg-card mw-actions"><h3><bdi>' + esc(primary(d)) + '</bdi></h3>' +
      (d.st || d.old ? '' : '<div class="dg-act"><button type="button" class="btn btn-solid" data-add="' + d.i + '">ضيف لحساب الروشتة</button>' + (root.mwNote ? '<button type="button" class="btn btn-outline" data-note="' + esc(d.slug) + '">ضيف لكشكول النواقص</button>' : '') + '</div>') + priceLog(d) + '<details class="mw-rep"><summary>بلّغ عن سعر أو معلومة غلط</summary>' + mwForm({ kind: 'price', item: d.en && d.en !== d.ar ? d.ar + ' | ' + d.en : d.ar, slug: d.slug, label: 'إيه التصحيح ومصدره؟', hint: 'مثال: السعر على العلبة 120 جنيه' }) + '</details><p class="dg-note"><a href="https://www.edaegypt.gov.eg/en/about-us/home-page-services/home-page-services/reporting-side-effects/" target="_blank" rel="noopener noreferrer">بلّغ هيئة الدواء المصرية عن أثر جانبي</a></p>' + (d.img && d.market ? '<p class="dg-note dg-imgnote">الصورة للتوضيح، وشكل العلبة ممكن يختلف.</p>' : '') + '<p class="dg-jump">' + jump() + '</p></div>' +
      comparePanel(d);
    if (lastSearch) panel.insertAdjacentHTML('afterbegin', '<button class="mw-back" type="button" data-back>رجوع لنتايج البحث</button>');
    setupComparison(d);
    drawAlternatives(alts);
  }
  // 25/12/2026 وصول ملف السوق مايمسحش البلاغ المفتوح أو حالة إرساله.
  function drawAlternatives(alts) {
    var area = $('dg-alternatives'), d = DB[cur];
    var restore = rememberFocus(area, $('dgname'));
    alts = alts || altsOf(d);
    var fresh = alts.filter(function (a) { return !a.market; }), old = alts.slice(fresh.length);
    // 25/12/2026 بلاغ الصيدلي: كيورام مش باين كبديل لأوجمنتين 1 جم (رقم 9 ورا الزرار). المحدّث لحد 12، والتقريبي 5
    var cut = function (l) { return showAll ? l : l.slice(0, l === fresh ? 12 : 5); }, rows = function (l) { return '<ul class="dg-alts">' + cut(l).map(function (a) { return altRow(d, a); }).join('') + '</ul>'; }, hidden = alts.length - cut(fresh).length - cut(old).length;
    area.innerHTML = (MK === 'partial' && (!d.care || alts.length) ? '<p class="dg-note">جزء من الدليل ماحمّلش. ممكن يكون فيه بدايل تانية. <button type="button" data-retry>جرّب تاني</button></p>' : '') +
      (alts.length ? '<h3 class="dg-h">بدايل بنفس المادة والتركيز والشكل (' + alts.length + ')</h3>' +
        (d.sensitive ? '<p class="dg-warn">الدوا ده فرق بسيط فيه بيأثر على العلاج. ماتغيّرش النوع من غير الدكتور، حتى لو المادة واحدة.</p>' : '<p class="dg-note">من الأرخص للأغلى بسعر الوحدة. اسأل الصيدلي أو الدكتور قبل التبديل.</p>') +
        (fresh.length ? '<h4 class="dg-sub">أسعار محدّثة</h4>' + rows(fresh) : '') +
        (old.length ? '<h4 class="dg-sub">أسعار تقريبية</h4><p class="dg-note">السعر فى السوق دلوقتي ممكن يكون أعلى. اعتمد على المطبوع على العلبة.</p>' + rows(old) : '') +
        (hidden > 0 ? '<button type="button" class="btn btn-outline" data-more>اعرض الـ ' + alts.length + ' بديل</button>' : '')
        : d.care || MK === 'partial' ? '' : MK === 'loading' ? '<p class="dg-note">بنجهّز البدايل…</p>' : '<p class="dg-note">مفيش بديل مؤكد فى الدليل للصنف ده. اسأل الصيدلي أو الدكتور.</p>') +
      (d.care || !(d.fam >= 0) ? '' : family(d, familyOf(d, DB.filter(function (x) { return x.fam === d.fam; }), alts), !alts.length));
    restore();
  }
  function family(d, list, open) { // من غير «أرخص/أغلى»: تركيز مختلف مابيتقارنش بالسعر
    if (!list.length) return '';
    var cut = showFam ? list : list.slice(0, 10);
    return '<details class="mw-fam"' + (open || showFam ? ' open' : '') + '><summary>نفس المادة بتركيز أو شكل تاني (' + list.length + ')</summary>' +
      '<p class="dg-warn">دول مش بدايل مباشرة: التركيز أو الشكل مختلف، أو مش مكتوب فى بياناتنا. راجع العلبة والجرعة قبل أي تبديل.</p>' +
      '<ul class="dg-alts">' + cut.map(function (a) { return altRow({}, a); }).join('') + '</ul>' +
      (list.length > cut.length ? '<button type="button" class="btn btn-outline" data-fam>اعرض الـ ' + list.length + ' صنف</button>' : '') + '</details>';
  }
  function jump() { return lines.length ? '<a href="/calculator">افتح روشتتي (' + lines.length + ')</a>' : ''; }
  function pick(i, quiet) { cur = i; if (window.track) track('guide_item', { source: DB[i].sup ? 'distributor' : DB[i].market ? 'market' : 'ours', photo: DB[i].img ? 1 : 0 }); // العدد والنوع بس، من غير اسم الصنف
     showAll = showFam = false; res.innerHTML = ''; q.value = ''; draw(); if (!quiet) { var h = $('dgname'); h.focus({ preventScroll: true }); panel.scrollIntoView({ block: 'start' }); } }

  // 25/12/2026 حالة البحث في ذاكرة التبويب فقط. السجل بيحفظ رقم ترتيب محلي.
  var nav = [], currentStep = -1;
  function showResults(entry) {
    lastSearch = entry; cur = -1; panel.innerHTML = '';
    resultLimit = entry.limit; q.value = entry.text; dismissed = false; clearTimeout(t);
    q.scrollIntoView({ block: 'center' }); up(); search(entry.item);
  }
  function openResult(i) {
    lastSearch = { text: q.value, item: i, limit: resultLimit };
    if (window.history && history.pushState) {
      try {
        var start = nav.push({ query: lastSearch }) - 1;
        history.replaceState({ guideStep: start }, '', location.pathname + location.search);
        currentStep = nav.push({ item: i, query: lastSearch }) - 1;
        history.pushState({ guideStep: currentStep }, '');
      } catch (_) { currentStep = -1; }
    }
    pick(i);
  }
  window.addEventListener('popstate', function (e) {
    var entry = e.state && nav[e.state.guideStep];
    if (!entry || !DB) return;
    currentStep = e.state.guideStep;
    if (entry.item == null) showResults(entry.query);
    else { lastSearch = entry.query; pick(entry.item); }
  });

  function issue(l) {
    if (l.s && item(l) && !inStrips(l,item(l))) return 'تقسيم العلبة مبقاش مؤكد. احذف الصنف وضيفه بالعلبة لو مناسب.';
    if (l.bad || l.perDay < 0 || l.perDay > 50 || (l.perDay * 2) % 1) return 'راجع الكمية اليومية. الحد ٥٠ وبزيادات نصف وحدة.';
    if (l.days < 0 || l.days > 365 || l.days % 1) return 'اكتب عدد أيام صحيح من ١ إلى ٣٦٥.';
    if (!!l.days !== !!l.perDay) return 'كمّل الكمية اليومية وعدد الأيام، أو امسح الخانتين لحساب العلب يدويًا.';
    return '';
  }
  function lineHtml(l, k) {
    var d = item(l), del = function (n) { return '<button type="button" class="dg-x" data-del="' + k + '" aria-label="حذف ' + esc(n) + '">حذف</button>'; };
    if (!d) return '<li data-k="' + k + '"><div class="dg-lt"><b dir="ltr">' + esc(l.slug.replace(/^[xs]-/, '').replace(/-/g, ' ')) + '</b>' + del('الصنف') + '</div><p class="dg-note">' +
      (MK === 'ready' ? 'الصنف ده مابقاش فى الدليل، ومش محسوب فى الإجمالي.' : MK === 'partial' ? 'السعر ماحمّلش. <button type="button" data-retry>جرّب تاني</button>' : 'بنجهّز السعر…') + '</p></li>';
    var name = '<b><a href="/#' + encodeURIComponent(d.slug) + '"' + ltr(d) + '>' + esc(d.ar) + '</a></b>', en = d.en && d.en !== d.ar ? '<p class="dg-en" dir="ltr">' + esc(d.en) + '</p>' : '';
    if (noPrice(d)) return '<li data-k="' + k + '"><div class="dg-lt">' + name + del(d.ar) + '</div>' + en + '<p class="dg-note"><b>مش محسوب فى الإجمالي:</b> ' + (d.st ? ST[d.st] : 'السعر اللي عندنا قديم') + '. اسأل الصيدلي.</p></li>';
    var b = boxesOf(l, d), course = l.perDay > 0 && l.days > 0 && d.n, w = best(l, d), solid = d.n && !/^(مل|جم)$/.test(d.unit);
    return '<li data-k="' + k + '"><div class="dg-lt">' + name + del(d.ar) + '</div>' + en +
      '<p class="dg-warning" role="status"' + (issue(l) ? '' : ' hidden') + '>' + issue(l) + '</p>' +
      '<div class="dg-lr"' + (issue(l) ? ' hidden' : '') + '><div class="dg-step" role="group" aria-label="' + (inStrips(l, d) ? 'عدد ال' + partsOf(d) : 'عدد العلب') + '"><button type="button" data-step="-1" aria-label="' + (inStrips(l, d) ? partOf(d) : 'علبة') + ' أقل"' + (course || b <= 1 ? ' disabled' : '') + '>−</button><output>' + amount(l, d, b) + '</output><button type="button" data-step="1" aria-label="' + (inStrips(l, d) ? partOf(d) : 'علبة') + ' زيادة"' + (course || b >= 99 ? ' disabled' : '') + '>+</button></div>' + (strip(d) ? '<div class="mw-by" role="group" aria-label="الحساب بالعلبة أو ال' + partOf(d) + '"><button type="button" data-by="0" aria-pressed="' + !inStrips(l, d) + '">علبة</button><button type="button" data-by="1" aria-pressed="' + inStrips(l, d) + '">' + partOf(d) + '</button></div>' : '') + '<strong>' + money(costOf(l, d)) + '</strong></div>' +
      '<p class="dg-note">سعر العلبة ' + money(d.price) + (strip(d) ? ' وال' + partOf(d) + ' ' + money(strip(d)) : '') + ' بتاريخ ' + dateOf(d) + (d.market ? '، للتقدير بس' : '') + '.</p>' +
      (solid ? '<div class="dg-dose"><label>كام ' + esc(d.unit) + ' فى اليوم<input type="number" inputmode="decimal" min="0" max="50" step="0.5" data-f="perDay" value="' + (l.perDay || '') + '"></label><label>كام يوم<input type="number" inputmode="numeric" min="0" max="365" step="1" data-f="days" value="' + (l.days || '') + '"></label><button type="button" class="mw-month" data-month="' + k + '" aria-pressed="' + (l.days === 30) + '">شهر<small>30 يوم</small></button></div>' : '') +
      (!issue(l) && w ? '<p class="dg-save">' + esc(w.alt.ar) + (w.boxes > 1 || inStrips(l, d) ? ' (' + amount(l, d, w.boxes) + ')' : '') + ' بـ ' + money(w.cost) + '، أوفر ' + money(w.save) + ' <button type="button" data-swap="' + k + '" data-to="' + w.alt.i + '">احسب بيه</button></p>' : '') + '</li>';
  }
  // 25/12/2026 الحالة الفاضية بتترسم من السيرفر عشان الصفحة ماتنطش مع تحميل السكربت.
  var emptyRx = rx ? rx.innerHTML : '';
  function summary() {
    var known = lines.filter(function (l) { return item(l) && !noPrice(item(l)); }), out = lines.length - known.length, wait = MK !== 'ready' && lines.some(function (l) { return !item(l); });
    if (known.some(issue)) return '<p class="dg-warning">الإجمالي هيظهر بعد مراجعة الخانات.</p>';
    if (wait && MK !== 'partial') return '<p class="dg-note">بنحسب الإجمالي…</p>';
    var total = 0, low = 0;
    known.forEach(function (l) { var d = item(l), c = costOf(l, d), w = best(l, d); total += c; low += w ? w.cost : c; });
    var monthly = !out && known.length && known.every(function (l) { return unitsNeeded(l, item(l)) && l.days === 30; });
    return '<div class="dg-total"><span>' + (monthly ? 'تكلفة الشهر' : 'الإجمالي') + (out ? ' (' + known.length + ' من ' + lines.length + ')' : '') + '</span><strong>' + (known.length ? money(total) : 'مش معروف') + '</strong></div>' +
      (out ? '<p class="dg-note">' + (out === 1 ? 'صنف واحد' : out === 2 ? 'صنفين' : out + ' أصناف') + ' من غير سعر، ومش داخلين فى الإجمالي.</p>' : '') +
      (low < total - 0.005 ? '<div class="dg-low"><span>بأرخص البدايل</span><strong>' + money(low) + '</strong></div><p class="dg-note">من الأصناف اللي سعرها محدّث بس. التبديل بموافقة الصيدلي أو الدكتور.</p>' : '');
  }
  // 🆕 26/12/2026 المشاركة (medawix-share.js): نفس أرقام الإجمالي بالظبط، ومن غير الكمية اليومية. null = الحساب لسه مش كامل
  function rxData() {
    if (!root.mwShare || !DB || !lines.length) return null;
    if (MK !== 'ready' && lines.some(function (l) { return !item(l); })) return null;
    var known = lines.filter(function (l) { return item(l) && !noPrice(item(l)); }), total = 0, courses = 0;
    if (!known.length || known.some(issue)) return null;
    var rows = known.map(function (l) {
      var d = item(l), b = boxesOf(l, d), sum = costOf(l, d), days = unitsNeeded(l, d) ? l.days : 0;
      total += sum; if (days === 30) courses++;
      return { ar: d.ar, en: d.en || '', ltr: !!ltr(d), boxes: b, strip: inStrips(l, d), part: partOf(d), price: packOf(l, d).price, sum: sum, days: days, approx: !!d.market, date: dateOf(d).split('/').reverse().map(function (x) { return x.padStart(2, '0'); }).join('-') };
    });
    return { rows: rows, total: Math.round(total * 100) / 100, month: courses === known.length && known.length === lines.length,
      out: lines.filter(function (l) { return known.indexOf(l) < 0; }).map(function (l) { var d = item(l); return d ? d.ar : l.slug.replace(/^[xs]-/, '').replace(/-/g, ' '); }) };
  }
  function shareState() { var off = !rxData(); rx.querySelectorAll('[data-share]').forEach(function (b) { b.disabled = off; }); }
  function save() {
    return root.mwRx.write(lines.map(function(l){
      var d=item(l);
      return {slug:l.slug,s:l.s,boxes:d && !issue(l) ? boxesOf(l,d) : l.boxes};
    }));
  }
  var waiting = false;
  function keepFocus(fn) { // إعادة الرسم ماتطيرش المؤشر من خانة الجرعة
    var a = document.activeElement, f = rx.contains(a) && a.getAttribute('data-f'), k = f && a.closest('li').getAttribute('data-k');
    fn(); if (f) { var n = rx.querySelector('[data-k="' + k + '"] [data-f="' + f + '"]'); if (n) n.focus({ preventScroll: true }); }
  }
  // 🆕 29/12/2026 لفحص التداخلات (medawix-interactions.js): الاسم والمادة بس، والحدث عشان النتيجة القديمة تتمسح مع أي تغيير
  root.mwRxItems = function () { return lines.map(function (l) { var d = DB && item(l); return { name: d ? d.en || d.ar : l.slug, ing: d ? d.ing : '', ready: !!d || MK === 'ready' }; }); };
  var rxKey = null;
  function rxChanged() { var k = JSON.stringify(root.mwRxItems()); if (k !== rxKey) { rxKey = k; document.dispatchEvent(new Event('mw-rx')); } }
  function drawRx() { drawLines(); if (rx) rxChanged(); }
  function drawLines() {
    if (lines.some(function(l){return l.legacy;}) &&
        lines.every(function(l){return !l.legacy || item(l) || MK==='ready';})){
      lines.forEach(function(l){
        if(!l.legacy)return;
        var d=item(l);
        if(d && !issue(l))l.boxes=boxesOf(l,d);
        delete l.legacy; l.days=0; l.perDay=0;
      });
      save();
    }
    var jp = panel.querySelector('.dg-jump'); if (jp) jp.innerHTML = jump();
    if (!rx) return;
    waiting = lines.some(function (l) { return !item(l); });
    rx.classList.toggle('mw-empty', !lines.length);
    if (!lines.length) { rx.innerHTML = emptyRx; return; }
    rx.innerHTML = '<h2><svg class="mw-rx-icon" aria-hidden="true"><use href="/assets/icons.svg#clipboard"/></svg>روشتتي (' + lines.length + ')</h2><ul class="dg-lines">' + lines.map(lineHtml).join('') + '</ul>' +
      '<div class="dg-summary" aria-live="polite">' + summary() + '</div>' +
      (root.mwShare ? '<div class="mw-share"><button type="button" class="btn btn-solid" data-share="wa">ابعت على واتساب</button><button type="button" class="btn btn-outline" data-share="pdf">ملف PDF</button><p class="dg-note" role="status" data-share-note>فيها الأصناف والأسعار بس، من غير اسم المريض.</p></div>' : '') +
      '<button type="button" class="btn btn-outline" data-clear>امسح الروشتة</button>';
    if (root.mwShare) shareState();
  }
  // 🆕 25/12/2026 فى صفحة الحاسبة النتيجة بتدخل القايمة على طول؛ مرة واحدة لكل صنف، والعدد من الزرار
  function addToRx(d) {
    var k = lines.findIndex(function (l) { return l.slug === d.slug; });
    if (k < 0) k = lines.push({ slug: d.slug, boxes: 1, perDay: 0, days: 0 }) - 1;
    save(); closeResults(); q.value = ''; q.blur(); drawRx();
    var li = rx.querySelector('[data-k="' + k + '"]'), a = li && li.querySelector('a');
    if (a) { a.focus({ preventScroll: true }); li.scrollIntoView({ block: 'center' }); }
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('button'); if (!b) return;
    var g = function (a) { return b.getAttribute(a); };
    if (g('data-next-results') != null) {
      var next = resultLimit; resultLimit += 40; search(null, next);
    }
    else if (g('data-pick') != null) {
      if ((rx || note) && b.className === 'mw-all') location.href = '/#' + encodeURIComponent(DB[+g('data-pick')].slug);
      else if (fav && res.contains(b)) location.href = '/#' + encodeURIComponent(DB[+g('data-pick')].slug);
      else if (rx) addToRx(DB[+g('data-pick')]);
      else if (note) { closeResults(); q.value = ''; q.blur(); root.mwNote.add(DB[+g('data-pick')].slug); root.mwNote.draw(noteInfo, DB[+g('data-pick')].slug); }
      else if (res.contains(b)) openResult(+g('data-pick'));
      else pick(+g('data-pick'));
    }
    else if (g('data-fav') != null) {
      var on = root.mwFav.toggle(g('data-fav'));
      document.querySelectorAll('[data-fav]').forEach(function (h) { if (h.getAttribute('data-fav') === g('data-fav')) markHeart(h, on); });
      if (fav && (!fav.contains(b) || !on)) drawFav(); // 26/12/2026 إزالة الصنف توقف المراقبة كمان.
    }
    else if (g('data-favclear') != null) {
      if (!b.armed) { b.armed = true; b.textContent = 'اضغط تاني عشان تمسح الكل'; setTimeout(function () { b.armed = false; b.textContent = 'امسح المفضلة'; }, 4000); return; }
      root.mwFav.clear(); drawFav(); q.focus({ preventScroll: true });
    }
    else if (g('data-back') != null && lastSearch) {
      if (currentStep >= 0 && nav[currentStep].item != null && history.state && history.state.guideStep === currentStep) history.back();
      else showResults(lastSearch);
    }
    else if (g('data-try') != null) { resultLimit = 40; q.value = g('data-try'); runSearch(); }
    else if (g('data-retry') != null) {
      if (fav && fav.contains(b)) { startFav(); return; }
      if (note && note.contains(b)) { startNote(); return; }
      if (DB) loadMarket();
      if (rx && rx.contains(b)) startRx(); else if (panel.contains(b)) drawAlternatives(); else runSearch();
    }
    else if (g('data-find') != null || b.id === 'mw-find') runSearch();
    else if (g('data-fam') != null) {
      showFam = true; drawAlternatives();
      var extra = panel.querySelectorAll('.mw-fam .dg-name')[10]; if (extra) extra.focus();
    }
    else if (g('data-more') != null) {
      var visible = Array.from(panel.querySelectorAll('.dg-name')).map(function (el) { return el.dataset.pick; });
      showAll = true; drawAlternatives();
      var added = Array.from(panel.querySelectorAll('.dg-name')).find(function (el) { return visible.indexOf(el.dataset.pick) < 0; });
      if (added) added.focus();
    }
    else if (g('data-add') != null) {
      var i = +g('data-add'), have = lines.filter(function (l) { return l.slug === DB[i].slug; })[0];
      // 25/12/2026 لما الجرعة هي اللي بتحسب العلب، ما نزودش عداد مخفي يظهر لو الزائر مسح المدة.
      var message = 'اتضاف ✓';
      if (have && unitsNeeded(have, DB[i])) message = 'العدد محسوب بالجرعة والمدة';
      else if (have && have.boxes >= 99) message = 'وصلت للحد الأقصى (99 علبة)';
      else {
        if (have) have.boxes++; else lines.push({ slug: DB[i].slug, boxes: 1, perDay: 0, days: 0 });
        save(); drawRx();
      }
      b.textContent = message;
      clearTimeout(b.resetText);
      b.resetText = setTimeout(function () { b.textContent = 'ضيف لحساب الروشتة'; }, 2000);
    }
    else if (g('data-month') != null) { // 30 يوم للصنف ده، والكمية اليومية بيكتبها الزائر من روشتته
      var mk = +g('data-month'), ml = lines[mk]; ml.days = ml.days === 30 ? 0 : 30; if (!ml.days) ml.perDay = 0; ml.bad = false;
      save(); drawRx();
      var target = rx.querySelector('[data-k="' + mk + '"] ' + (ml.days && !ml.perDay ? '[data-f="perDay"]' : '[data-month]')); if (target) target.focus({ preventScroll: true });
    }
    else if (g('data-share') != null) {
      var sd = rxData(), sn = rx.querySelector('[data-share-note]'); if (!sd) return;
      if (window.track) track('rx_share', { method: g('data-share') }); // الطريقة بس، من غير أسماء ولا أسعار
      if (g('data-share') === 'wa') { root.mwShare.whatsapp(sd); return; }
      b.disabled = true; sn.textContent = 'بنجهّز الملف…';
      root.mwShare.sendPdf(sd).then(function (r) { sn.textContent = r === 'saved' ? 'الملف اتحفظ في التنزيلات. تقدر تبعته من هناك.' : r === 'shared' ? 'تمام، الملف اتشارك.' : 'مااتبعتش. تقدر تجرّب تاني.'; },
        function () { sn.textContent = 'الملف ماتعملش على المتصفح ده. استعمل زرار واتساب.'; }).then(shareState);
    }
    else if (g('data-note') != null) {
      b.textContent = root.mwNote.add(g('data-note')) ? 'اتضاف للكشكول ✓' : 'الكشكول مااتحفظش';
      clearTimeout(b.resetText); b.resetText = setTimeout(function () { b.textContent = 'ضيف لكشكول النواقص'; }, 2000);
    }
    else if (g('data-by') != null) { // الرقم زي ما هو، والوحدة بس اللي بتتغير
      var bk = b.closest('li').getAttribute('data-k'); if (g('data-by') === '1') lines[+bk].s = 1; else delete lines[+bk].s;
      save(); drawRx(); var bb = rx.querySelector('[data-k="' + bk + '"] [data-by="' + g('data-by') + '"]'); if (bb) bb.focus({ preventScroll: true });
    }
    else if (g('data-del') != null) { if (!window.confirm('حذف الصنف من روشتتي؟')) return; lines.splice(+g('data-del'), 1); save(); drawRx(); q.focus({ preventScroll: true }); }
    else if (g('data-swap') != null) {
      var l = lines[+g('data-swap')], w = best(l, item(l)); if (!w) return;
      if (lines.some(function (o) { return o !== l && o.slug === w.alt.slug; })) { b.textContent = 'البديل موجود فى القايمة'; return; }
      l.boxes = w.boxes; l.slug = w.alt.slug; save(); drawRx();
    }
    else if (g('data-step') != null) { var s = lines[+b.closest('li').getAttribute('data-k')], by1 = g('data-step'), row1 = b.closest('li').getAttribute('data-k'); s.boxes = Math.max(1, Math.min(Math.max(99,s.boxes), s.boxes + +by1)); save(); drawRx(); var again = rx.querySelector('[data-k="' + row1 + '"] [data-step="' + by1 + '"]'); if (again) again.focus({ preventScroll: true }); }
    else if (g('data-clear') != null) {
      if (!b.armed) { b.armed = true; b.textContent = 'اضغط تاني عشان تمسح الكل'; setTimeout(function () { b.armed = false; b.textContent = 'امسح الروشتة'; }, 4000); return; }
      lines = []; save(); drawRx(); q.focus({ preventScroll: true });
    }
  });
  function updateCourse(e) {
    var input = e.target, field = input.getAttribute('data-f');
    if (!field) return;
    var row = input.closest('li'), k = +row.getAttribute('data-k'), line = lines[k];
    line[field] = input.value === '' ? 0 : Number(input.value);
    line.bad = Array.from(row.querySelectorAll('input')).some(function (el) {
      var invalid = el.validity.badInput || (el.value !== '' && Number(el.value) <= 0);
      el.setAttribute('aria-invalid', String(invalid || !el.validity.valid));
      return invalid;
    });
    // حدّث الناتج فقط. ما نمسش خانة الكتابة أو مكان المؤشر أو كيبورد الموبايل.
    var wrap = document.createElement('ul');
    wrap.innerHTML = lineHtml(line, k);
    var warning = row.querySelector('.dg-warning');
    warning.textContent = issue(line); warning.hidden = !issue(line);
    row.querySelector('.dg-lr').replaceWith(wrap.querySelector('.dg-lr'));
    var old = row.querySelector('.dg-save'), saving = wrap.querySelector('.dg-save');
    if (old) old.remove();
    if (saving) row.appendChild(saving);
    rx.querySelector('.dg-summary').innerHTML = summary(); save();
    var month = row.querySelector('[data-month]'); if (month) month.setAttribute('aria-pressed', String(line.days === 30));
    if (root.mwShare) shareState();
  }
  if (rx) { rx.addEventListener('input', updateCourse); rx.addEventListener('change', updateCourse); }
  // قايمة محفوظة: أصناف السوق أسعارها فى ملفات لوحدها، فبتتحمّل على طول لو فى القايمة صنف منها
  function startRx() {
    if (!rx || !lines.length) return;
    drawRx();
    load().then(function () { if (lines.some(function (l) { return !item(l); }) && MK !== 'loading') loadMarket(); drawRx(); }).catch(function () {
      var n = rx.querySelector('.dg-summary'); if (n) n.innerHTML = '<p class="dg-warning">الأسعار ماوصلتش. <button type="button" data-retry>جرّب تاني</button></p>';
    });
  }
  // رجوع من صفحة تانية (المتصفح بيرجّع الصفحة زي ما كانت): القايمة الأحدث فى التخزين
  window.addEventListener('storage', function(e){
    if (!e.key || e.key==='mwRx2') { lines=root.mwRx.read(); if(rx){drawRx(); startRx();} }
  });
  window.addEventListener('pageshow', function (e) { if (e.persisted) { lines = root.mwRx.read(); if (rx) { drawRx(); startRx(); } else drawRx(); } });
  panel.addEventListener('error', function (e) { // صورة ماوصلتش ← تختفي هي وجملتها
    if (!e.target.classList.contains('dg-img')) return;
    var n = panel.querySelector('.dg-imgnote'); if (n) n.remove(); e.target.remove();
  }, true);
  // آخر بحث في ذاكرة الصفحة بس. مابيتحفظش في الرابط أو التخزين المحلي.
  var t, lastSearch = null, area = q.closest('.dg-search');
  function closeResults() { dismissed = true; clearTimeout(t); res.innerHTML = ''; }
  // 28/12/2026 أول تعديل للبحث من آخر القائمة يرجّع أول نتيجة تحت الخانة.
  // تحميل بقية السوق والرجوع من الصنف ما يغيّروش مكان الصيدلي.
  // 29/12/2026 نهاية العنوان هي مكان بداية الشريط. بنراقب العنوان الثابت في الصفحة
  // عشان خانة البحث ما تختفيش بعد اختيار صنف أو عند آخر سطر في الروشتة والكشكول.
  var searchSlot = q.closest('.mw-search-slot'), searchLabel = area.querySelector('label[for="dgq"]');
  if (searchSlot && searchLabel) {
    function pinSearch() {
      searchSlot.classList.toggle('mw-pinned', searchLabel.getBoundingClientRect().bottom < 0);
    }
    pinSearch();
    if (root.IntersectionObserver) new IntersectionObserver(pinSearch, { rootMargin: '0px 0px 100% 0px' }).observe(searchLabel);
    else root.addEventListener('scroll', pinSearch, { passive: true });
  }
  function revealResultStart() {
    if (!searchSlot) return;
    var delta = searchSlot.getBoundingClientRect().top;
    if (delta < -1) window.scrollBy({ top: delta, behavior: 'instant' });
  }
  var clearButton = $('mw-clear'), micButton = $('mw-mic');
  if (clearButton) {
    clearButton.hidden = false;
    clearButton.addEventListener('click', function () {
      q.value = '';
      q.dispatchEvent(new Event('input', { bubbles: true }));
      q.focus({ preventScroll: true });
    });
  }
  // بعد ظهور رسالة السماع عشان المتصفح ما يزقّهاش تحت الشريط وهو بيثبّت مكان الصفحة.
  if (micButton) micButton.addEventListener('click', function () { requestAnimationFrame(revealResultStart); });
  // 29/12/2026 البحث بالصوت (medawix-voice.js). بيستنى باقي السوق كمان: من غيره «ماقدرتش أحدد الاسم» هتطلع على أدوية موجودة
  root.mwEngine = function () {
    return load().then(function () {
      loadMarket(); var end = Date.now() + 8000;
      return new Promise(function (ok) { (function wait() { if (MK === 'loading' && Date.now() < end) return setTimeout(wait, 60); ok({ eng: ENG, full: MK === 'ready' }); })(); });
    });
  };
  function runSearch() {
    revealResultStart();
    dismissed = false; clearTimeout(t); q.focus();
    if (q.value.trim().length < 2) { res.innerHTML = '<p class="med-none">اكتب حرفين على الأقل عشان تبدأ البحث.</p>'; return; }
    up(); search();
  }
  q.addEventListener('input', function () {
    resultLimit = 40;
    if (res.firstElementChild) revealResultStart();
    if (q.value.trim().length < 2) { closeResults(); return; }
    // 28/12/2026 النتايج بقت جزء من الصفحة. مسحها مع كل حرف بيرجّع صورة الرئيسية ويحرّك الخانة.
    // نعطّل الصفوف القديمة لحد ما البحث يستبدلها عشان مفيش عبوة قديمة تتفتح أو تتضاف بالغلط.
    clearTimeout(t); dismissed = false;
    Array.from(res.children).forEach(function (el) { el.inert = true; });
    up(); t = setTimeout(search, 55);
  });
  document.addEventListener('click', function (e) {
    if (!area.contains(e.target) && !e.target.closest('[data-find],[data-next-results],[data-try],[data-retry],[data-pick],[data-back]')) closeResults();
  });
  area.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { revealResultStart(); closeResults(); q.focus(); return; }
    if (e.target === q && e.key === 'Enter') { e.preventDefault(); runSearch(); return; }
    if (!['ArrowDown','ArrowUp'].includes(e.key) || (e.target !== q && !e.target.matches('[data-pick],[data-next-results]'))) return;
    var opts = Array.from(res.querySelectorAll('[data-pick],[data-next-results]'));
    if (!opts.length) return;
    e.preventDefault();
    var j = opts.indexOf(e.target) + (e.key === 'ArrowDown' ? 1 : -1);
    (j < 0 ? q : opts[Math.min(j, opts.length - 1)]).focus();
  });
  // على الموبايل الكيبورد بياكل نص الشاشة: أول ما يكتب، خانة البحث تطلع لفوق والنتايج تبان
  function up() { if (window.innerWidth < 700 && q.value.trim().length > 1) { var y = q.getBoundingClientRect().top; if (y > 40) window.scrollBy(0, y - 12); } }
  q.addEventListener('focus', function () { load().catch(function () {}); }, { once: true });
  // 25/12/2026 نجهز الفهرس الصغير بس قبل الكتابة. ملفات السوق عند أول بحث أو رابط صنف.
  if (!fav && !rx && !note && !(navigator.connection && navigator.connection.saveData)) setTimeout(function () { load().catch(function () {}); }, 200);
  // medawix.com/#slug — لينك صنف (من عندنا أو x-… من السوق، والأخير بيتفتح لما ملف السوق يوصل)
  function openHash() {
    var h = ''; try { h = decodeURIComponent(location.hash.slice(1)); } catch (e) { return; }
    var d = h && DB && DB[at[h]];
    if (d && Object.prototype.hasOwnProperty.call(at, h)) { // رابط قديم لاسم مكرر بيفتح نفس العلبة
      lastSearch = null; pick(d.i,true);
      if(comparisonTarget===h){
        comparisonTarget='';
        var card=panel.querySelector('.mw-compare');
        if(card){card.open=true;card.scrollIntoView({block:'start'});}
      }
    }else if(h){
      panel.innerHTML=MK==='loading'?'<p role="status">بنحمّل العبوة…</p>':MK==='partial'?'<button type="button" data-retry>جرّب تحميل العبوة تاني</button>':'<p role="status">العبوة دي مش موجودة في الدليل.</p>';
    }
  }
  startRx();
  // صفحة المفضلة: المتخزن رقم الصنف بس، والسعر من الدليل كل مرة
  var favWaiting = false;
  function drawFav() {
    var l = root.mwFav.list();
    favWaiting = false;
    if (!l.length) { fav.innerHTML = favEmpty; return; }
    fav.innerHTML = '<ul class="mw-favs">' + l.map(function (slug) {
      var d = DB && DB[at[slug]], h = '<button type="button" class="mw-heart on" data-label="' + esc(d ? d.ar : slug) + '" data-fav="' + esc(slug) + '" aria-pressed="true" aria-label="حذف من المفضلة · ' + esc(d ? d.ar : slug) + '">' + HEART + '</button>';
      if (!d) {
        if (MK !== 'ready') favWaiting = true;
        return '<li><div><b dir="ltr">' + esc(slug.replace(/^[xs]-/, '').replace(/-/g, ' ')) + '</b><span>' + (MK === 'ready' ? 'مابقاش فى الدليل' : MK === 'partial' ? 'السعر ماحمّلش. <button type="button" data-retry>جرّب تاني</button>' : 'بنجهّز السعر…') + '</span></div>' + h + '</li>';
      }
      return '<li>' + thumb(d) + '<div><a href="/#' + encodeURIComponent(d.slug) + '"' + ltr(d) + '>' + esc(d.ar) + '</a>' + (d.en && d.en !== d.ar ? '<span dir="ltr">' + esc(d.en) + '</span>' : '') +
        '<span>' + (noPrice(d) ? (d.st ? ST[d.st] : 'من غير سعر') : 'سعر ' + dateOf(d) + (d.market ? '، تقريبي' : '')) + '</span></div><em>' + (noPrice(d) ? '' : money(d.price)) + '</em>' + h + (root.mwWatch ? root.mwWatch.row(esc(slug)) : '') + '</li>';
    }).join('') + '</ul><button type="button" class="btn btn-outline" data-favclear>امسح المفضلة</button>';
    if(root.mwWatch)root.mwWatch.paint();
  }
  var favEmpty = fav ? fav.innerHTML : '';
  // 26/12/2026 مفيش تحميل للأسعار لقائمة فاضية. ملفات السوق عند وجود معرّف محتاجها فقط.
  function startFav() {
    drawFav();
    if (!favWaiting) return;
    load().then(function () {
      drawFav();
      if (favWaiting && MK !== 'loading' && MK !== 'ready') loadMarket();
    }).catch(function () {
      if(root.mwFav.list().length) fav.innerHTML='<p class="dg-warning" role="status">الأسعار ماوصلتش. المفضلة محفوظة. <button type="button" data-retry>جرّب تاني</button></p>';
    });
  }
  // 🆕 26/12/2026 كشكول النواقص (medawix-notebook.js): القايمة على جهاز الزائر، والاسم والسعر من الدليل كل مرة
  function noteInfo(slug) {
    var d = DB && DB[at[slug]];
    return d ? { ar: d.ar, en: d.en && d.en !== d.ar ? d.en : '', ltr: !!ltr(d), price: noPrice(d) ? 0 : d.price, approx: !!d.market, date: dateOf(d) } : MK === 'ready' ? 'gone' : MK === 'partial' ? 'failed' : null;
  }
  function startNote() {
    root.mwNote.draw(noteInfo);
    var need = function () { return root.mwNote.list().some(function (r) { return r.slug && !noteInfo(r.slug); }); };
    if (need()) load().then(function () { root.mwNote.draw(noteInfo); if (need() || MK === 'partial') loadMarket(); })
      .catch(function () { root.mwNote.draw(function () { return 'failed'; }); });
    else if (MK === 'partial') loadMarket();
  }
  if (note) {
    startNote();
    window.addEventListener('storage', function (e) { if (!e.key || e.key === 'mwNote1') startNote(); });
    window.addEventListener('pageshow', function (e) { if (e.persisted) startNote(); });
  }
  function syncFav() {
    if (fav) startFav();
    document.querySelectorAll('[data-fav]').forEach(function(h){markHeart(h,root.mwFav.has(h.dataset.fav));});
  }
  if (fav) {
    startFav();
    fav.addEventListener('error', function (e) { if (e.target.matches('.mw-thumb')) e.target.remove(); }, true);
  }
  window.addEventListener('storage',function(e){if(!e.key || e.key==='mwFav1')syncFav();});
  window.addEventListener('pageshow',function(e){if(e.persisted)syncFav();});
  // رابط عبوة سوق أثناء التحميل لازم يخلّي مكان التفاصيل فاضي لحد وصولها بدل عرض الصنف السابق.
  var comparisonTarget='';
  if(directory)directory.addEventListener('click',function(e){
    var link=e.target.closest('#mw-options a');
    if(!link || e.ctrlKey || e.metaKey || e.shiftKey)return;
    comparisonTarget=decodeURIComponent(link.hash.slice(1));
    if(link.hash===location.hash){e.preventDefault();load().then(loadHash);}
  });
  function loadHash() {
    cur=-1; q.value=''; res.innerHTML='';
    if(!MK)loadMarket();
    openHash();
  }
  if (location.hash.length > 1 && location.hash !== '#dgrx') load().then(loadHash).catch(function () {});
  window.addEventListener('hashchange', function () { if (location.hash.length > 1 && location.hash !== '#dgrx') load().then(loadHash).catch(function () {}); });
})(typeof window !== 'undefined' ? window : globalThis);
