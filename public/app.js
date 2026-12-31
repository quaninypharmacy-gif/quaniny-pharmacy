var PHONE = '01036181518', WA = '201036181518';

/* ================= القياس (GA4) =================
   ⚠️ قاعدة ثابتة: **مفيش أي بيانات شخصية بتتبعت لجوجل.**
   لا اسم، لا تليفون، لا عنوان، لا اسم شركة التأمين، ولا أي حاجة
   عن الروشتة أو الصور. دي بيانات صحية — إرسالها مخالف لسياسة
   جوجل نفسها وغلط أخلاقيًا. بنقيس **إن الفعل حصل**، مش مين عمله.

   🆕 23/12/2026 اتشغّل (property «quaninypharmacy»). بيشتغل على quaniny.com وmedawix.com بس — التجربة والمعاينة ساكتين.
   العنوان بيتبعت من غير ? و# (غير utm/gclid): فيهم رقم صنف الدليل ووضع الروشتة. وEnhanced measurement
   فى جوجل لازم تفضل **مقفولة**: بتبعت لينكات واتساب وفيها اسم الدوا. للإيقاف: فضّي الـ ID. */
var GA_ID = /^(www\.)?(quaniny|medawix)\.com$/.test(location.hostname) ? 'G-SWME72C9TJ' : '';

window.dataLayer = window.dataLayer || [];
function gtag() { dataLayer.push(arguments); }
function gaUrl(u) { // المسار بس + علامات الحملات
  try {
    var x = new URL(u), keep = [];
    x.searchParams.forEach(function (v, k) { if (/^(utm_[a-z]+|gclid)$/.test(k)) keep.push(k + '=' + encodeURIComponent(v.slice(0, 80))); });
    return x.origin + x.pathname + (keep.length ? '?' + keep.join('&') : '');
  } catch (e) { return ''; }
}
function gaParams(name, p) { // رقم طلب الروشتة/التأمين بيوصل لصاحبه ← مايتبعتش
  if (!/^(insurance|prescription)_/.test(name)) return p;
  var o = {}; for (var k in p) if (k !== 'transaction_id') o[k] = p[k];
  return o;
}

(function () {
  if (!GA_ID) return;
  var s = document.createElement('script');
  s.async = true;
  s.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA_ID;
  document.head.appendChild(s);
  gtag('js', new Date());
  gtag('config', GA_ID, { page_location: gaUrl(location.href), page_referrer: gaUrl(document.referrer), allow_google_signals: false, allow_ad_personalization_signals: false });
})();

/* نادِها من أي صفحة. قبل ما الـ ID يتحط، بتطبع في الكونسول بس
   لو شغّلت window.__trackDebug = true — عشان نتأكد إن الأحداث
   بتتنده في مكانها الصح. */
function track(name, params) {
  metaTrack(name, params || {});
  params = gaParams(name, params || {});
  if (!GA_ID) { if (window.__trackDebug) console.log('[track]', name, params); return; }
  gtag('event', name, params);
}

/* ================= بيكسل ميتا (🆕 28/11/2026) =================
   ساكت تمامًا لحد ما META_PIXEL_ID يتحط (رقم من Events Manager) — من غيره مفيش أي سكربت بيتحمّل.
   ⚠️ بيشتغل فى صفحات المنتجات والسلة وصفحات الهبوط بس. **ممنوع** فى الروشتة/التأمين/العلاج الشهري/اسأل الصيدلي:
   دي بيانات صحية وميتا نفسها بتمنعها. ومفيش advanced matching: لا اسم ولا تليفون ولا عنوان — قيمة الطلب بس.
   الأحداث: PageView، AddToCart، InitiateCheckout، Purchase (من نفس track() اللي فوق). */
var META_PIXEL_ID = '';
var META_PAGES = /^\/(products(\/|$)|cart$|rily-grow$)/;
var META_EVENTS = { add_to_cart: 'AddToCart', begin_checkout: 'InitiateCheckout', purchase: 'Purchase' };
function metaOn() { return !!META_PIXEL_ID && META_PAGES.test(location.pathname.replace(/\.html$/, '')); }
(function () {
  if (!metaOn()) return;
  /* كود ميتا الرسمي (fbevents.js) */
  !function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};
  if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;
  s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');
  fbq('init', META_PIXEL_ID);
  fbq('track', 'PageView');
})();
function metaTrack(name, params) {
  var ev = META_EVENTS[name];
  if (!ev || !metaOn() || typeof fbq !== 'function') return;
  var d = { currency: 'EGP', value: Number(params.value) || 0 };
  if (params.item_id) { d.content_ids = [String(params.item_id)]; d.content_type = 'product'; }
  fbq('track', ev, d, params.transaction_id ? { eventID: String(params.transaction_id) } : undefined);
}

/* ================= مصدر الطلب (🆕 28/11/2026) =================
   الطلب جه من أنهي إعلان؟ لما حد يدخل من لينك فيه utm_* أو fbclid/gclid/ttclid بنحفظ المصدر فى المتصفح
   (آخر إعلان دخل منه، صالح 30 يوم) ويتبعت مع الطلب. **مفيش بيانات شخصية** — المصدر والحملة وأول صفحة بس.
   لينك الإعلان المقترح: https://quaniny.com/rily-grow?utm_source=facebook&utm_medium=paid&utm_campaign=rily-grow-nov */
var SRC_KEY = 'qsrc', SRC_DAYS = 30;
(function () {
  try {
    var q = new URLSearchParams(location.search), clean = function (v) { return String(v || '').replace(/[^\w.\-]/g, '').slice(0, 40); };
    var click = q.get('fbclid') ? 'fbclid' : q.get('gclid') ? 'gclid' : q.get('ttclid') ? 'ttclid' : '';
    var s = clean(q.get('utm_source')) || (click === 'fbclid' ? 'facebook' : click === 'gclid' ? 'google' : click === 'ttclid' ? 'tiktok' : '');
    if (!s) return;
    localStorage.setItem(SRC_KEY, JSON.stringify({ s: s, m: clean(q.get('utm_medium')), c: clean(q.get('utm_campaign')), k: click,
      l: location.pathname.slice(0, 60), t: Date.now() }));
  } catch (e) {}
})();
function orderSource() {
  try {
    var x = JSON.parse(localStorage.getItem(SRC_KEY) || 'null');
    if (!x || !x.s || Date.now() - x.t > SRC_DAYS * 864e5) return null;
    return { s: x.s, m: x.m || '', c: x.c || '', k: x.k || '', l: x.l || '' };
  } catch (e) { return null; }
}

/* 🩹 28/11/2026 (قرار الصيدلي 17/11، اتنفذ 28/11): التوصيل المحلي ببلاش دايمًا — حد الـ 200 جنيه (FREE_DELIVERY_MIN) اتشال
   عشان ميتعارضش مع حملة الدليفري. الشحن لباقي المحافظات بس اللي بمصاريف. متعملش حد أدنى تاني من غير قرار الصيدلي. */

/* ---- المنتجات: انسخ الكارت ده وغيّر بياناته لإضافة منتج جديد ---- */
var PRODUCTS = []; /* 🩹 [10/11/2026] RILY GRO اتشال بطلب الصيدلي — كل الأصناف بقت صفحات /products/<slug> */

/* 🆕 [9/11/2026] أصناف الكتالوج (/products/<slug>) مش فى PRODUCTS — ودي القاعدة: 4000 صنف هنا = كل صفحة أبطأ 9 مرات
   (dd498c6). فالصنف بيتحفظ فى السلة نفسها بالاسم والسعر والرابط ({id:'m<رقم>', n, p, u}) وP بتقراه من هناك. */
function P(id) {
  for (var i = 0; i < PRODUCTS.length; i++) { if (PRODUCTS[i].id === id) return PRODUCTS[i]; }
  var c = getCart();
  // 🩹 28/11/2026 صورة العبوة من السلة (i)؛ سلة قديمة من غير صورة أو رابط مش من استضافة الصور ← اللوجو
  for (var j = 0; j < c.length; j++) { if (c[j].id === id && c[j].n) return { id: id, name: c[j].n, price: c[j].p, img: cartImg(c[j].i, id), url: c[j].u }; }
  return null;
}

// 🩹 28/11 لو السلة قديمة (من غير i) الصورة بتتبني من رقم الصنف؛ ولو الصنف ملوش صورة، onerror فى cart.html بيرجّع اللوجو
function cartImg(u, id) {
  if (typeof u === 'string' && /^https:\/\/quaniny-images\.pages\.dev\/p\/[\w.-]+\.webp(\?v=[\w.-]+)?$/.test(u)) return u;
  var m = /^m(\d{1,9})$/.exec(String(id || ''));
  return m ? 'https://quaniny-images.pages.dev/p/' + m[1] + '-400.webp' : '/logo.webp';
}

/* ---- السلة (متخزنة في متصفح العميل) ---- */
// 🩹 [10/11/2026] صنف قديم من PRODUCTS (زي rily-gro) اتشال من الموقع: يتشال من السلة كمان بدل ما يتحسب فى العدّاد من غير سعر
function getCart() {
  var c; try { c = JSON.parse(localStorage.getItem('qcart') || '[]'); } catch (e) { return []; }
  return c.filter(function (x) { if (x.n) return true; for (var i = 0; i < PRODUCTS.length; i++) { if (PRODUCTS[i].id === x.id) return true; } return false; });
}
function saveCart(c) { try { localStorage.setItem('qcart', JSON.stringify(c)); } catch (e) {} updateBadge(); }
function cartCount() { var c = getCart(), n = 0; for (var i = 0; i < c.length; i++) n += c[i].q; return n; }
function addToCart(id, med) {
  var c = getCart(), f = false;
  // 25/12/2026 حدود الطلب بتتراجع قبل الإضافة وعند التأكيد وعلى السيرفر.
  var existing = c.find(function (x) { return x.id === id; });
  if (existing && existing.q >= 99) { alert('الحد الأقصى ٩٩ علبة من الصنف في الطلب الواحد.'); return false; }
  if (!existing && c.length >= 40) { alert('الطلب الواحد لحد ٤٠ صنف. أكّد الطلب الحالي الأول.'); return false; }
  for (var i = 0; i < c.length; i++) { if (c[i].id === id) { c[i].q++; f = true; } }
  if (!f) c.push(med ? { id: id, q: 1, n: med.n, p: med.p, u: med.u, i: med.i } : { id: id, q: 1 });
  saveCart(c);
  var p = P(id);
  track('add_to_cart', { currency: 'EGP', value: p ? p.price : 0, item_id: id });
}
function setQty(id, q) { var c = getCart(); for (var i = 0; i < c.length; i++) { if (c[i].id === id) { c[i].q = q; if (q < 1) c.splice(i, 1); break; } } saveCart(c); }

/* 🆕 26/11/2026 التوافر مشترك بين الكتالوج والسلة (قرار الصيدلي 26/11: الصنف الغير متوفر ميتضافش للسلة،
   ومكانه «اسأل على واتساب» — بدل «اطلبه والصيدلية هتحاول توفره» بتاع 23/11).
   availability.json فيه أرقام الأصناف الغير متوفرة بس (الـ ERP بيرفعه كل ساعة). R2 أساسي والملف الثابت احتياطي.
   المنع على «غير متوفر» المؤكد بس: لو الملف مااتقراش أو أقدم من 48 ساعة ← مسموح (مش هنمنع بيع على معلومة قديمة).
   ونفس القاعدة بالظبط فى lib/api/order.mjs على السيرفر — لو غيّرت هنا غيّر هناك. */
var AV_URLS = ['https://quaniny-images.pages.dev/api/availability.json', 'https://quaniny-images.pages.dev/availability.json'];
var AV_MAX_AGE = 48 * 3600 * 1000;
function avGet(i) {
  i = i || 0;
  return fetch(AV_URLS[i], { cache: 'no-cache' })
    .then(function (r) { if (!r.ok) throw 0; return r.json(); })
    .catch(function (e) { if (i + 1 < AV_URLS.length) return avGet(i + 1); throw e; });
}
// null لو الملف بايظ. v1 القديم مالوش checked_at
function avParse(a) {
  if (!a || !Array.isArray(a.out)) return null;
  var checked = a.v === 2 ? Date.parse(a.checked_at) : 0;
  if (a.v === 2 && !checked) return null;
  var out = {}; a.out.forEach(function (id) { out[id] = 1; });
  return { out: out, checked: checked, seq: a.v === 2 ? Number(a.seq) || 0 : 0 };
}
function avStale(av) { return !!(av && av.checked && Date.now() - av.checked > AV_MAX_AGE); }
// صنف الكتالوج id = 'm<رقم>'. الأصناف القديمة اللي فى PRODUCTS مش فى ملف التوافر ← دايمًا مسموحة
function avIsOut(av, id) { return !!(av && !avStale(av) && /^m\d+$/.test(id) && av.out[id.slice(1)]); }
function waAsk(name, url) {
  return 'https://wa.me/' + WA + '?text=' + encodeURIComponent('السلام عليكم، عايز أسأل عن ' + name +
    ' — مكتوب على الموقع إنه غير متوفر. فيه بديل أو هيتوفر إمتى؟' + (url ? '\nhttps://quaniny.com' + url : ''));
}
function updateBadge() {
  var n = cartCount();
  ['cartCount', 'qbarCount'].forEach(function (id) {
    var e = document.getElementById(id);
    if (e) { e.textContent = n; e.style.display = n ? '' : 'none'; }
  });
}

/* ---- الهيدر والنav والفوتر المشتركين بين كل الصفحات ----
   المسارات كلها root-absolute (بتبدأ بـ /) عشان الصفحات اللي جوه
   مجلدات زي /insurance/* تشتغل صح. cleanUrls شغال في vercel.json.

   ⚠️ chrome() لازم تتنادى في *أول* الـ body، مش في آخره.
   كانت متنادية في الآخر، فالهيدر كان بيتحقن بعد ما المحتوى اترسم
   وبينزّل الصفحة كلها 123px — CLS قياسه كان 0.146 على كل صفحة
   (عتبة جوجل للأخضر 0.1). دلوقتي الهيدر بيتحط والـ body لسه فاضي،
   فمفيش إزاحة أصلًا. */
function chrome(active) {
  var nav = [
    ['/', 'الرئيسية'],
    ['/chronic-care', 'العلاج الشهري'],
    ['/delivery', 'صرف الروشتة'],
    ['/insurance', 'التأمين'],
    ['/products', 'المنتجات'],
    ['/branches', 'فروعنا'],
    ['/ask', 'اسأل الصيدلي']
  ];
  var links = '';
  for (var i = 0; i < nav.length; i++) {
    links += '<a' + (nav[i][0] === active ? ' class="active"' : '') + ' href="' + nav[i][0] + '">' + nav[i][1] + '</a>';
  }
  document.body.insertAdjacentHTML('afterbegin',
    '<header><div class="wrap header-row">' +
    '<a class="brand" href="/"><img src="/logo.webp" width="44" height="44" alt="شعار صيدلية كوانيني"><span class="brand-name">صيدلية كوانيني</span></a>' +
    '<div class="header-right">' +
    '<a class="header-phone" href="tel:' + PHONE + '"><span class="i" aria-hidden="true">📞</span>' + PHONE + '</a>' +
    '<a class="header-wa" href="https://wa.me/' + WA + '" target="_blank" rel="noopener"><span class="i" aria-hidden="true">💬</span><span class="lbl">تواصل معنا</span></a>' +
    '<a class="cart-link" href="/cart">السلة<span class="cart-count" id="cartCount">0</span></a>' +
    '</div></div></header><nav class="mainnav"><div class="wrap">' + links + '</div></nav>');
  updateBadge();

  /* تفويض واحد بيمسك كل روابط الاتصال والواتساب في الموقع كله —
     الموجودة دلوقتي واللي هتتضاف بعدين. */
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a) return;
    var h = a.getAttribute('href') || '';
    if (h.indexOf('tel:') === 0) track('phone_click', { number: h.slice(4) });
    else if (h.indexOf('wa.me') > -1) track('whatsapp_click', {});
    else if (h.indexOf('maps') > -1 || h.indexOf('goo.gl/maps') > -1) track('map_click', {});
  });

  /* الفوتر لازم يستنى باقي الصفحة تتقرا — لو اتحط دلوقتي بـ beforeend
     هيقع فوق المحتوى لأن الـ body لسه فاضي. */
  document.addEventListener('DOMContentLoaded', function () {
    document.body.insertAdjacentHTML('beforeend',
      '<footer>' +
      '<div class="wrap foot-grid">' +
        '<div class="foot-brand">' +
          '<img src="/logo.webp" width="52" height="52" alt="">' +
          '<span class="fb-name">صيدلية كوانيني</span>' +
          '<span class="fb-tag">صحتك.. أولويتنا</span>' +
        '</div>' +
        '<nav class="foot-col" aria-label="روابط مهمة"><h4>روابط مهمة</h4>' +
          '<a href="/chronic-care">العلاج الشهري</a>' +
          '<a href="/delivery">صرف الروشتة</a>' +
          '<a href="/insurance">التأمين الطبي</a>' +
          '<a href="/delivery-areas">مناطق التوصيل</a>' +
        '</nav>' +
        '<nav class="foot-col" aria-label="روابط سريعة"><h4>روابط سريعة</h4>' +
          '<a href="/">الرئيسية</a>' +
          '<a href="/products">المنتجات</a>' +
          '<a href="/branches">فروعنا</a>' +
          '<a href="/ask">اسأل الصيدلي</a>' +
          '<a href="/guides">مكتبة الصيدلي</a>' +
          '<a href="/about">عن كوانيني</a>' +
          '<a href="/privacy">سياسة الخصوصية</a>' +
        '</nav>' +
        '<div class="foot-col foot-contact"><h4>تواصل معنا</h4>' +
          '<a href="tel:' + PHONE + '" class="fc-phone">' + PHONE + '</a>' +
          '<a href="https://wa.me/' + WA + '" target="_blank" rel="noopener">واتساب</a>' +
          // 🆕 27/11/2026 قناة يوتيوب (فيديوهات الشرح العلمي — قرار الصيدلي 27/11)
          '<a href="https://www.youtube.com/@quaninypharmacy" target="_blank" rel="noopener">قناتنا على يوتيوب</a>' +
          '<span class="fc-hours">يوميًا 12 الضهر – 12 بالليل · الجمعة إجازة</span>' +
        '</div>' +
      '</div>' +
      '<div class="foot-bar"><div class="wrap">' +
        '<span>© 2026 صيدلية كوانيني — جميع الحقوق محفوظة</span>' +
        '<span class="fb-loc"><span aria-hidden="true">📍</span> شبين القناطر — القليوبية — مصر</span>' +
      '</div></div></footer>');

    /* الصفحة الحالية من المسار الفعلي مش من الـ active — لأن cart.html
       بتنادي chrome('/products') فالـ active مش بيوصف الصفحة نفسها. */
    var here = (location.pathname.replace(/\/$/, '') || '/');
    var on = function (p) { return here === p ? ' class="on"' : ''; };
    document.body.insertAdjacentHTML('beforeend',
      '<nav class="qbar" aria-label="إجراءات سريعة">' +
      '<a' + on('/delivery') + ' href="/delivery?mode=rx"><span class="i" aria-hidden="true">📷</span>صوّر الروشتة</a>' +
      '<a' + on('/cart') + ' href="/cart"><span class="i" aria-hidden="true">🛒</span>السلة<span class="qb" id="qbarCount">0</span></a>' +
      '<a href="https://wa.me/' + WA + '" target="_blank" rel="noopener"><span class="i" aria-hidden="true">💬</span>واتساب</a>' +
      '</nav>');
    updateBadge();
  });
}

/* 🆕 27/11/2026 فيديو يوتيوب خفيف (lib/catalog/video.mjs + الصفحات الثابتة زي /insurance): الـ iframe بيتحمّل بالضغط بس — قبلها صورة وزرار.
   youtube-nocookie + rel=0: من غير كوكيز تتبع قبل التشغيل، والمقترحات آخر الفيديو من نفس القناة.
   الـ iframe بياخد نفس الصندوق (16:9، أو 9:16 للـ Shorts بـ .yt-short) فالصفحة متتحركش.
   اتنقل من catalog.js لهنا 27/11 عشان الصفحات الثابتة مش بتحمّل catalog.js. */
(function () {
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a.yt-lite[data-yt]');
    if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return;
    var id = a.getAttribute('data-yt');
    if (!/^[A-Za-z0-9_-]{11}$/.test(id)) return;
    e.preventDefault();
    var f = document.createElement('iframe');
    f.src = 'https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1&rel=0&playsinline=1';
    f.title = a.getAttribute('data-title') || 'فيديو';
    f.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
    f.allowFullscreen = true;
    f.referrerPolicy = 'strict-origin-when-cross-origin';
    f.className = 'yt-frame';
    a.replaceWith(f);
    f.focus();
  });
})();
