// 🩹 [23/12/2026] اهتزاز صفحات الأصناف (CLS كان لحد 0.27 على موبايل 360):
// ملفات Cairo/Tajawal (عربي + أرقام) كانت بتوصل ورا بعض، فالعنوان بيتقسم سطور جديدة مع كل ملف والصفحة كلها تتحرك.
// هنا كل الملفات بتتحمّل الأول وتتركّب فى نفس اللحظة، والعنوان بيحتفظ بنفس عدد السطور اللي اترسم بيه.
// display=optional اتجرب واترفض: خط الهوية مابيظهرش خالص. لو الـ JS أو fetch فشل بيرجع للـ stylesheet العادي.
export const FONTS_URL = 'https://fonts.googleapis.com/css2?family=Cairo:wght@600;700;800&family=Tajawal:wght@400;500;700&display=swap';

// نص String.raw مش toString(): الـ build بيضغط الدوال وممكن يغيّرها.
const LOAD_FONTS = String.raw`function (U) {
  var d = document;
  function link() { var l = d.createElement('link'); l.rel = 'stylesheet'; l.href = U; d.head.appendChild(l); }
  if (!window.FontFace || !window.fetch || !window.Promise || !d.fonts) return link();
  fetch(U).then(function (r) { if (!r.ok) throw 0; return r.text(); }).then(function (t) {
    var a = [], m, re = /\/\*\s*(arabic|latin)\s*\*\/\s*@font-face\s*\{([^}]+)\}/g;
    while ((m = re.exec(t))) {
      var g = function (k) { var x = m[2].match(new RegExp(k + ':\\s*([^;]+);')); return x ? x[1].trim() : ''; };
      a.push(new FontFace(g('font-family').replace(/['"]/g, ''), g('src'), { weight: g('font-weight'), unicodeRange: g('unicode-range') }));
    }
    if (!a.length) throw 0;
    return Promise.all(a.map(function (x) { return x.load(); }));
  }).then(function (a) {
    var q = function (s) { return [].slice.call(d.querySelectorAll(s)); };
    var fit = function (x, bad) { for (var z = parseFloat(getComputedStyle(x).fontSize), s = 0.97; s > 0.69 && bad(); s -= 0.03) x.style.fontSize = z * s + 'px'; };
    // العنوان: نفس كسر السطور اللي اترسم بيه الأول، عشان ولا كلمة تنتقل من سطر لسطر
    var h1 = d.querySelector('.pagehead h1'), n = h1 && h1.childNodes.length === 1 && h1.firstChild, txt = '', cut = [0];
    if (n && n.nodeType === 3) {
      txt = n.data;
      var r = d.createRange(), y = null, w = /\S+/g, k;
      while ((k = w.exec(txt))) {
        r.setStart(n, k.index); r.setEnd(n, k.index + k[0].length);
        var b = r.getBoundingClientRect(), c = b.top + b.height / 2;
        if (y !== null && c - y > b.height / 2) cut.push(k.index);
        y = c;
      }
    }
    var e = q('.pagehead p,.med-usage,.med-facts>div'), h = e.map(function (x) { return x.offsetHeight; });
    a.forEach(function (x) { d.fonts.add(x); });
    if (txt) {
      h1.textContent = '';
      cut.forEach(function (from, i) { if (i) h1.appendChild(d.createElement('br')); h1.appendChild(d.createTextNode(txt.slice(from, cut[i + 1]))); });
      h1.style.whiteSpace = 'nowrap';
      fit(h1, function () { return h1.scrollWidth > h1.clientWidth; });
      if (h1.scrollWidth > h1.clientWidth) { h1.textContent = txt; h1.style.cssText = ''; }
    }
    e.forEach(function (x, i) {
      if (x.offsetHeight > h[i]) { var o = x.style.fontSize; fit(x, function () { return x.offsetHeight > h[i]; }); if (x.offsetHeight > h[i]) x.style.fontSize = o; }
      if (x.offsetHeight < h[i]) x.style.minHeight = h[i] + 'px';
    });
    var v = innerWidth;
    addEventListener('resize', function () {
      if (innerWidth === v) return;
      v = innerWidth;
      if (txt) { h1.textContent = txt; h1.style.cssText = ''; }
      e.forEach(function (x) { x.style.fontSize = x.style.minHeight = ''; });
    });
  }).catch(link);
}`;

const min = LOAD_FONTS.replace(/\n\s*/g, '\n');
export const FONTS_HEAD = `<script>(${min})(${JSON.stringify(FONTS_URL)});</script>
<noscript><link href="${FONTS_URL.replace(/&/g, '&amp;')}" rel="stylesheet"></noscript>`;
