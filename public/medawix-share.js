/* 🆕 26/12/2026 مشاركة تكلفة الروشتة (طلب الصيدلي): رسالة واتساب + ملف PDF. كله على جهاز الزائر، والموقع مابيستلمش حاجة.
   فيها: الصنف وعدد العلب والسعر وتاريخه. مفيهاش: اسم مريض ولا الكمية اليومية (عشان ماتتقريش كأنها جرعة من عندنا).
   s = {rows:[{ar,en,boxes,price,sum,date,approx,days}], total, out:[اسم], month} — من rxData فى drug-guide.js */
(function (root) {
  var nf = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 });
  function money(n) { return nf.format(n) + ' جنيه'; }
  function boxes(n) { return n === 1 ? 'علبة واحدة' : n === 2 ? 'علبتين' : n <= 10 ? n + ' علب' : n + ' علبة'; }
  function sheets(n, p) { p = p || 'شريط'; return n === 1 ? p + ' واحد' : n === 2 ? p + 'ين' : n + ' ' + (n > 10 ? p : p === 'شريط' ? 'شرايط' : p + 'ات'); }
  function qty(r) { return r.strip ? sheets(r.boxes, r.part) : boxes(r.boxes); } // part: شريط أو أمبول أو فيال
  function dmy(d) { return d.split('-').reverse().map(Number).join('/'); }
  function dates(s) {
    var d = s.rows.map(function (r) { return r.date; }).filter(Boolean).sort(), a = d[0], b = d[d.length - 1];
    return !a ? '' : a === b ? 'الأسعار بتاريخ ' + dmy(a) : 'الأسعار من ' + dmy(a) + ' لحد ' + dmy(b);
  }
  function title(s) { return s.month ? 'تكلفة العلاج في الشهر' : 'تقدير تكلفة الروشتة'; }
  function iso(t) { return '\u2066' + t + '\u2069'; } // اسم إنجليزي جوه سطر عربي مايتقلبش
  function name(r) { return r.ltr ? iso(r.ar) : r.ar; }
  function lasts(r) { return r.days ? 'تكفي ' + (r.days === 1 ? 'يوم' : r.days === 2 ? 'يومين' : r.days + (r.days <= 10 ? ' أيام' : ' يوم')) : ''; }
  function anyStrip(s) { return s.rows.some(function (r) { return r.strip; }); }
  function anyPiece(s) { return s.rows.some(function (r) { return r.strip && r.part && r.part !== 'شريط'; }); }
  function note(s) { return 'تقدير ' + (anyPiece(s) ? 'بعلب أو أجزاء كاملة منها' : anyStrip(s) ? 'بعلب أو شرايط كاملة' : 'بعلب كاملة') + '. السعر الأكيد هو المطبوع على العلبة.'; }
  function missing(s) { return s.out.length ? 'مش محسوب (من غير سعر): ' + s.out.join('، ') : ''; }
  function text(s) {
    return ['*' + title(s) + '*', ''].concat(s.rows.map(function (r, i) {
      return (i + 1) + '. ' + name(r) + '\n' + qty(r) + (r.boxes > 1 ? ' × ' + nf.format(r.price) : '') + ' = ' + money(r.sum) + (lasts(r) ? ' (' + lasts(r) + ')' : '') + (r.approx ? ' - سعر تقريبي' : '');
    }), ['', '*الإجمالي: ' + money(s.total) + '*'], missing(s) || [], ['', dates(s) + '. ' + note(s), 'اتحسب على https://medawix.com/calculator']).join('\n');
  }
  // ملف PDF من صور JPEG، صفحة لكل صورة A4. من غير مكتبة: العربي بيترسم صح على canvas، وخطوط الـ PDF العادية مابتوصّلش الحروف
  function pdf(pages) { // pages = [{jpeg:Uint8Array, w, h}]
    var enc = new TextEncoder(), parts = [], size = 0, at = [], W = 595.28, H = 841.89;
    function put(x) { var b = typeof x === 'string' ? enc.encode(x) : x; parts.push(b); size += b.length; }
    function obj(n, head, stream) { at[n] = size; put(n + ' 0 obj\n' + head); if (stream) { put('\nstream\n'); put(stream); put('\nendstream'); } put('\nendobj\n'); }
    put('%PDF-1.4\n%\u00e2\u00e3\n');
    obj(1, '<</Type/Catalog/Pages 2 0 R/Lang(ar-EG)>>');
    obj(2, '<</Type/Pages/Count ' + pages.length + '/Kids[' + pages.map(function (_, i) { return 3 + i * 3 + ' 0 R'; }).join(' ') + ']>>');
    pages.forEach(function (p, i) {
      var n = 3 + i * 3, draw = enc.encode('q ' + W + ' 0 0 ' + H + ' 0 0 cm /I Do Q');
      obj(n, '<</Type/Page/Parent 2 0 R/MediaBox[0 0 ' + W + ' ' + H + ']/Resources<</XObject<</I ' + (n + 1) + ' 0 R>>>>/Contents ' + (n + 2) + ' 0 R' +
        '/Annots[<</Type/Annot/Subtype/Link/Rect[40 28 555 62]/Border[0 0 0]/A<</S/URI/URI(https://medawix.com/)>>>>]>>');
      obj(n + 1, '<</Type/XObject/Subtype/Image/Width ' + p.w + '/Height ' + p.h + '/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ' + p.jpeg.length + '>>', p.jpeg);
      obj(n + 2, '<</Length ' + draw.length + '>>', draw);
    });
    var xref = size, count = at.length;
    put('xref\n0 ' + count + '\n0000000000 65535 f \n' + at.slice(1).map(function (o) { return String(o).padStart(10, '0') + ' 00000 n \n'; }).join(''));
    put('trailer\n<</Size ' + count + '/Root 1 0 R>>\nstartxref\n' + xref + '\n%%EOF');
    var out = new Uint8Array(size), k = 0; parts.forEach(function (b) { out.set(b, k); k += b.length; });
    return out;
  }
  var api = { text: text, pdf: pdf };
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; return; }

  var PW = 1240, PH = 1754, M = 84, ROW = 112, PURPLE = '#40205f', TEAL = '#00806f', SOFT = '#5d5668';
  function image(src) { return new Promise(function (ok, no) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = no; i.src = src; }); }
  function fit(c, t, max) { if (c.measureText(t).width <= max) return t; while (t.length > 1 && c.measureText(t + '…').width > max) t = t.slice(0, -1); return t.trim() + '…'; }
  function wrap(c, t, max) { var out = [], l = ''; t.split(' ').forEach(function (w) { var n = l ? l + ' ' + w : w; if (l && c.measureText(n).width > max) { out.push(l); l = w; } else l = n; }); return out.concat(l || []); }
  function page(s, rows, from, no, pages, logo) {
    var cv = document.createElement('canvas'); cv.width = PW; cv.height = PH;
    var c = cv.getContext('2d'), R = PW - M, y;
    function font(size, bold, cairo) { c.font = (bold ? '700 ' : '400 ') + size + 'px ' + (cairo ? 'Cairo' : 'Tajawal') + ',Cairo,Tahoma,sans-serif'; }
    function put(t, x, yy, align, color, dir) { c.direction = dir || 'rtl'; c.textAlign = align; c.fillStyle = color; c.fillText(t, x, yy); }
    c.fillStyle = '#fff'; c.fillRect(0, 0, PW, PH); c.textBaseline = 'alphabetic';
    c.fillStyle = PURPLE; c.fillRect(0, 0, PW, 14);
    if (logo) c.drawImage(logo, R - 340, 56, 340, 340 * 226 / 856);
    font(26); put('medawix.com', M, 112, 'left', SOFT, 'ltr');
    font(46, 1, 1); put(title(s), R, 236, 'right', PURPLE);
    font(26); put(dates(s) + (pages > 1 ? ' · صفحة ' + no + ' من ' + pages : ''), R, 284, 'right', SOFT);
    y = 324; c.fillStyle = '#f1edf6'; c.fillRect(M, y, R - M, 58);
    font(26, 1); put('الصنف', R - 20, y + 38, 'right', PURPLE); put('العدد', 560, y + 38, 'center', PURPLE); put(anyStrip(s) ? 'سعر الواحدة' : 'سعر العلبة', 380, y + 38, 'center', PURPLE); put('الإجمالي', M + 20, y + 38, 'left', PURPLE);
    y += 58;
    rows.forEach(function (r, i) {
      // الاسم الطويل بيصغر، وبعدها ينزل سطر تاني: التركيز والعدد فى آخره ومايتقصوش
      var label = (from + i + 1) + '. ' + name(r), max = R - 20 - 650, size = 30, two;
      do { font(size, 1); } while (c.measureText(label).width > max && --size > 21);
      two = c.measureText(label).width > max ? wrap(c, label, max) : [label];
      if (two.length > 1) { put(two[0], R - 20, y + 32, 'right', '#211a2b'); put(fit(c, two.slice(1).join(' '), max), R - 20, y + 59, 'right', '#211a2b'); }
      else put(label, R - 20, y + 46, 'right', '#211a2b');
      font(23); var sub = [r.en && r.en !== r.ar ? iso(r.en) : '', lasts(r), r.approx ? 'سعر تقريبي' : ''].filter(Boolean).join(' · ');
      put(fit(c, sub, R - 20 - 650), R - 20, y + (two.length > 1 ? 92 : 84), 'right', SOFT);
      font(28); put(qty(r), 560, y + 62, 'center', '#211a2b'); put(nf.format(r.price), 380, y + 62, 'center', '#211a2b');
      font(30, 1); put(nf.format(r.sum), M + 20, y + 62, 'left', '#211a2b');
      y += ROW; c.fillStyle = '#e4dfeb'; c.fillRect(M, y, R - M, 2);
    });
    if (no === pages) {
      y += 34; c.fillStyle = '#e6f5f1'; c.fillRect(M, y, R - M, 96);
      font(36, 1, 1); put(s.month ? 'تكلفة الشهر' : 'الإجمالي', R - 24, y + 62, 'right', TEAL); put(money(s.total), M + 24, y + 62, 'left', TEAL);
      y += 96; if (s.out.length) { font(24); wrap(c, missing(s), R - M).slice(0, 3).forEach(function (l) { y += 40; put(l, R, y, 'right', '#7c3613'); }); }
    }
    c.fillStyle = '#e4dfeb'; c.fillRect(M, PH - 176, R - M, 2); font(24);
    put(note(s) + ' مش بديل عن الدكتور أو الصيدلي.', R, PH - 132, 'right', SOFT);
    font(26, 1); put('احسب روشتتك مجانًا على medawix.com', R, PH - 88, 'right', TEAL);
    return new Promise(function (ok, no2) { cv.toBlob(function (b) { if (!b) return no2(Error('canvas')); b.arrayBuffer().then(function (a) { ok({ jpeg: new Uint8Array(a), w: PW, h: PH }); }, no2); }, 'image/jpeg', 0.9); });
  }
  function split(rows) { // آخر صفحة لازم يفضل فيها مكان للإجمالي
    var FULL = 10, LAST = 8, out = [], i = 0;
    while (rows.length - i > LAST) { var n = Math.min(FULL, rows.length - i - 1); out.push(rows.slice(i, i + n)); i += n; }
    out.push(rows.slice(i)); return out;
  }
  function file(s) {
    var fonts = document.fonts ? Promise.all(['700 30px Tajawal', '400 26px Tajawal', '700 46px Cairo'].map(function (f) { return document.fonts.load(f, 'روشتة abc'); })).catch(function () {}) : 0;
    return Promise.all([image('/assets/medawix/logo-h.svg').catch(function () { return null; }), fonts]).then(function (a) {
      var parts = split(s.rows), from = 0;
      return Promise.all(parts.map(function (rows, i) { var f = from; from += rows.length; return page(s, rows, f, i + 1, parts.length, a[0]); }));
    }).then(function (p) { return new File([pdf(p)], 'medawix-' + new Date().toLocaleDateString('en-CA') + '.pdf', { type: 'application/pdf' }); });
  }
  function download(f) { var a = document.createElement('a'), u = URL.createObjectURL(f); a.href = u; a.download = f.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 60000); return 'saved'; }
  api.whatsapp = function (s) { root.open('https://wa.me/?text=' + encodeURIComponent(text(s)), '_blank', 'noopener,noreferrer'); };
  // الموبايل: قايمة المشاركة (واتساب أو حفظ). الكمبيوتر أو متصفح مابيشاركش ملفات: تنزيل عادي
  api.sendPdf = function (s) {
    return file(s).then(function (f) {
      if (!matchMedia('(pointer:coarse)').matches || !navigator.canShare || !navigator.canShare({ files: [f] })) return download(f);
      return navigator.share({ files: [f], title: title(s) }).then(function () { return 'shared'; }, function (e) { return e.name === 'AbortError' ? 'cancelled' : download(f); });
    });
  };
  root.mwShare = api;
})(typeof window === 'undefined' ? {} : window);
