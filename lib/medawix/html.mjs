// 🆕 24/12/2026 medawix.com موقع لوحده (قرار الصيدلي «جهّز نسخة تجربة من medawix.com كموقع لوحده»): نفس الريبو ونفس البيانات،
// 25/12/2026 قرار الصيدلي: عرض محايد في كل الصفحات وتفاصيل الصنف من غير اسم الصيدلية أو روابطها. الكتالوج والصور والأسعار زي ما هي.
import { FONTS_HEAD } from '../catalog/fonts.mjs';
import { esc, htmlResponse } from '../catalog/html.mjs';
import { OFFLINE } from './offline.mjs';
export { esc, htmlResponse };
// 29/12/2026 البحث بالصوت: مخفي لحد ما medawix-voice.js يتأكد إن المتصفح بيدعمه. QUANINY_VOICE=0 بيشيله كله
const VOICE = process.env.QUANINY_VOICE !== '0';
export const MIC = VOICE ? '<button type="button" id="mw-mic" aria-label="ابحث بالصوت" aria-pressed="false" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><g class="mw-record"><rect x="8" y="2" width="8" height="13" rx="4" fill="currentColor" stroke="none"/><path d="M5 11a7 7 0 0 0 14 0M12 18v4M9 22h6"/></g><rect class="mw-stop" x="5" y="5" width="14" height="14" rx="2" fill="currentColor" stroke="none"/></svg></button>' : '';
export const HEARD = VOICE ? '\n<p id="mw-heard" role="status" hidden></p>' : '';
export const MW = 'https://medawix.com';
// 26/12/2026 روابط التطبيق والموقع بنفس الترتيب، /insights يفضل سجل الأسعار.
const NAV = [
  ['/', 'الرئيسية'], ['/calculator', 'روشتتي <b id="rx-count" class="zero" aria-live="polite">0</b>'],
  ['/notebook', 'كشكول النواقص'], ['/insights', 'قائمة الزيادات'], ['/shortages', 'نواقص السوق'],
  ['/arrivals', 'عودة التوافر'], ['/favorites', 'المفضلة'], ['/indicators', 'مؤشرات السوق المصري'],
  ['/alternatives', 'البدايل'], ['/interactions', 'التداخلات'] // 28/12/2026 آخر واحد عن قصد: قرار الصيدلي «الرئيسية زي ما هي»، الصفحات فى تبويب لوحده
];
export const mwPaths = ['/', '/calculator', '/notebook', '/insights', '/shortages', '/arrivals', '/indicators', '/alternatives', '/interactions', '/about', '/contact', '/privacy'];

export function mwPage({ path, nav = path, title, description, body, scripts = '', styles = '', jsonld, robots = 'index,follow' }) {
  const url = MW + path;
  return `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<meta name="robots" content="${robots}">
<meta name="theme-color" content="#40205f">
<link rel="preconnect" href="https://fonts.googleapis.com" crossorigin>
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
${FONTS_HEAD}
<link rel="stylesheet" href="/style.css">
<link rel="stylesheet" href="/design.css">
<link rel="stylesheet" href="/catalog.css">
<link rel="stylesheet" href="/medawix.css">
${styles}<link rel="icon" href="/assets/medawix/favicon-48.png" type="image/png">
<link rel="manifest" href="/medawix/manifest.webmanifest">
<link rel="apple-touch-icon" href="/assets/medawix/app-180.png">
<link rel="canonical" href="${url}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Medawix ميداويكس">
<meta property="og:locale" content="ar_EG">
<meta property="og:url" content="${url}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:image" content="${MW}/assets/medawix/og.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
${jsonld ? `<script type="application/ld+json">${JSON.stringify(jsonld).replace(/<\//g, '<\\/')}</script>` : ''}
<script src="/medawix-track.js" defer></script>
<script src="/medawix-install.js" defer></script>
</head>
<body class="inner-page mw">
<header class="mw-head"><div class="wrap"><a class="mw-brand" href="/"><img src="/assets/medawix/logo-h.svg" alt="Medawix ميداويكس" width="856" height="226"></a>
<nav class="mi-tabs" aria-label="التنقل الرئيسي">${NAV.map(([h,t]) => `<a href="${h}"${h===nav?' aria-current="page"':''}${h==='/favorites'?' class="mw-favlink" id="mw-favlink"':''}>${t}</a>`).join('')}</nav></div></header>
<main>
<p id="mw-fav-note" class="dg-warning" role="status" hidden></p>
${body}
</main>
<footer class="mw-foot"><div class="wrap"><nav aria-label="روابط الموقع">${[['/about','عن الموقع'], ['/contact','تواصل'], ['/privacy', 'سياسة الخصوصية']].map(([h, t]) => `<a href="${h}">${t}</a>`).join('')}</nav>
<p>Medawix دليل معلومات مجاني. مش بديل عن الدكتور أو الصيدلي، ومابيبيعش أدوية.</p>
<p>© 2026 Medawix ميداويكس · إصدار <bdi>2026.12.29.10</bdi></p></div></footer>
<script src="/medawix.js" defer></script>
<script src="/medawix-watch.js" defer></script>${OFFLINE ? '\n<script src="/medawix-offline.js" defer></script>' : ''}
${scripts}${body.includes('id="mw-mic"') ? '<script src="/medawix-voice.js" defer></script>' : ''}
</body>
</html>
`;
}
export const textPage = ({ path, title, h1, lead, description, html, jsonld }) => htmlResponse(mwPage({ path, title, description, jsonld,
  body: `<div class="pagehead mw-hero"><div class="wrap"><h1>${h1}</h1><p>${lead}</p></div></div>\n<section><div class="wrap prose">${html}</div></section>` }));
export const searchField = MARKET => `<div class="dg-search" role="search" data-market="${MARKET ? 1 : 0}">
<label for="dgq">اسم الدوا أو المنتج أو المادة الفعالة</label>
<div class="mw-search-slot"><div class="mw-search-bar"><div class="mw-field"><input id="dgq" type="search" autocomplete="off" spellcheck="false" enterkeyhint="search" placeholder="مثال: بانادول أو Panadol" aria-controls="dgres">
<button id="mw-clear" aria-label="مسح البحث" type="button" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="12" fill="currentColor" stroke="none"/><path d="m8 8 8 8m0-8-8 8"/></svg></button>
${MIC}<button type="button" id="mw-find" aria-label="بحث"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg><span>بحث</span></button></div></div></div>${HEARD}
<div id="dgres" class="med-results" aria-live="polite"></div>
<p class="mw-tip">الاسم مش واضح؟ جرّب حروف متقطعة زي <button type="button" dir="ltr" data-try="a g m n 457">a g m n 457</button></p></div>`;
