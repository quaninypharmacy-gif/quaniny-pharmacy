/* 25/12/2026 عدّاد الزيارات بس. بيشتغل على medawix.com، والتجربة والمعاينة ساكتين.
   مفيش اسم دوا ولا بيانات شخصية بتتبعت: العنوان من غير ? و# (غير علامات الحملات). Enhanced measurement فى جوجل تفضل مقفولة. */
var GA_ID = /^(www\.)?medawix\.com$/.test(location.hostname) ? 'G-SWME72C9TJ' : '';
window.dataLayer = window.dataLayer || [];
function gtag() { dataLayer.push(arguments); }
function gaUrl(u) {
  try {
    var x = new URL(u), keep = [];
    x.searchParams.forEach(function (v, k) { if (/^(utm_[a-z]+|gclid)$/.test(k)) keep.push(k + '=' + encodeURIComponent(v.slice(0, 80))); });
    return x.origin + x.pathname + (keep.length ? '?' + keep.join('&') : '');
  } catch (e) { return ''; }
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
function track(name, params) {
  if (!GA_ID) { if (window.__trackDebug) console.log('[track]', name, params); return; }
  gtag('event', name, params || {});
}
