// 🆕 24/12/2026 medawix.com موقع لوحده (قرار الصيدلي «جهّز نسخة تجربة من medawix.com كموقع لوحده»): نفس الريبو ونفس البيانات،
// 25/12/2026 قرار الصيدلي: عرض محايد في كل الصفحات وتفاصيل الصنف من غير اسم الصيدلية أو روابطها. الكتالوج والصور والأسعار زي ما هي.
import { FONTS_HEAD } from '../catalog/fonts.mjs';
import { esc, htmlResponse } from '../catalog/html.mjs';
export { esc, htmlResponse };
export const MW = 'https://medawix.com';
const NAV = [['/', 'دليل الأدوية'], ['/calculator', 'روشتتي <b id="rx-count" class="zero" aria-live="polite">0</b>'], ['/notebook', 'الكشكول'], ['/insights', 'المؤشرات']];
export const mwPaths = ['/', '/calculator', '/notebook', '/insights', '/shortages', '/arrivals', '/about', '/contact', '/privacy'];

export function mwPage({ path, title, description, body, scripts = '', styles = '', jsonld }) {
  const url = MW + path;
  return `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<meta name="robots" content="index,follow">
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
<link rel="apple-touch-icon" href="/assets/medawix/apple-touch-180.png">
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
</head>
<body class="inner-page mw">
<header class="mw-head"><div class="wrap"><a class="mw-brand" href="/"><img src="/assets/medawix/logo-h.svg" alt="Medawix ميداويكس" width="856" height="226"></a>
<nav aria-label="التنقل الرئيسي">${NAV.map(([h, t]) => `<a href="${h}"${h === path || (h === '/insights' && /^\/(shortages|arrivals)$/.test(path)) ? ' aria-current="page"' : ''}>${t}</a>`).join('')}<a class="mw-favlink" id="mw-favlink" href="/favorites" aria-label="المفضلة"${path === '/favorites' ? ' aria-current="page"' : ''}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5S3.5 15.4 3.5 9.3A4.8 4.8 0 0 1 12 6.4a4.8 4.8 0 0 1 8.5 2.9c0 6.1-8.5 11.2-8.5 11.2z"/></svg></a></nav></div></header>
<main>
<p id="mw-fav-note" class="dg-warning" role="status" hidden></p>
${body}
</main>
<footer class="mw-foot"><div class="wrap"><nav aria-label="روابط الموقع">${[['/about','عن الموقع'], ['/contact','تواصل'], ['/privacy', 'سياسة الخصوصية']].map(([h, t]) => `<a href="${h}">${t}</a>`).join('')}</nav>
<p>Medawix دليل معلومات مجاني. مش بديل عن الدكتور أو الصيدلي، ومابيبيعش أدوية.</p>
<p>© 2026 Medawix ميداويكس</p></div></footer>
<script src="/medawix.js" defer></script>
<script src="/medawix-watch.js" defer></script>
${scripts}
</body>
</html>
`;
}
export const textPage = ({ path, title, h1, lead, description, html }) => htmlResponse(mwPage({ path, title, description,
  body: `<div class="pagehead mw-hero"><div class="wrap"><h1>${h1}</h1><p>${lead}</p></div></div>\n<section><div class="wrap prose">${html}</div></section>` }));
export const searchField = MARKET => `<div class="dg-search" role="search" data-market="${MARKET ? 1 : 0}">
<label for="dgq">اسم الدوا أو المنتج أو المادة الفعالة</label>
<div class="mw-field"><input id="dgq" type="search" autocomplete="off" spellcheck="false" enterkeyhint="search" placeholder="مثال: بانادول أو Panadol" aria-controls="dgres">
<button type="button" id="mw-find" aria-label="بحث"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg><span>بحث</span></button></div>
<div id="dgres" class="med-results" aria-live="polite"></div>
<p class="mw-tip">الاسم مش واضح؟ جرّب حروف متقطعة زي <button type="button" dir="ltr" data-try="a g m n 457">a g m n 457</button></p></div>`;
