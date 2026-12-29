// 🆕 24/12/2026 الصفحة الرئيسية لـ medawix.com (next.config.mjs بيوصّل medawix.com/ لهنا). quaniny.com/medawix و/drug-guide بيحوّلوا عليها.
// بحث + بدايل + حساب الروشتة (SPEC-drug-guide.md فى ريبو Quaniny). من غير سلة (قرار 23/12). ومن غير أي تفضيل لأصناف كوانيني (24/12). إخفاء السوق: QUANINY_MARKET=0.
import {readFileSync} from 'node:fs';
import {observations} from '../../lib/medawix/price-history.mjs';
import {comparisonCount} from '../../lib/medawix/comparison-index.mjs';
import { items, meta } from '../../lib/catalog/data.mjs';
import { MARKET, freshDate, marketItems, priceDate as marketDate, source } from '../../lib/catalog/market.mjs';
import { moreItems, moreDate } from '../../lib/catalog/market-more.mjs';
import { priceDate, DISCLAIMER } from '../../lib/catalog/html.mjs';
import { MW, mwPage, htmlResponse, MIC, HEARD } from '../../lib/medawix/html.mjs';

export const dynamic = 'force-static';
const N = (n) => n.toLocaleString('en-US');
export function GET() {
  const off = marketItems.filter((m) => m.status).length, all = items.length + (MARKET ? marketItems.length + moreItems.length : 0);
  // 26/12/2026 سجل مختصر مع الصفحة. مفيش طلب باسم الصنف أو رقم العبوة عند فتح التفاصيل.
  const history=observations(JSON.parse(readFileSync('data/medawix-insights.json','utf8')))
    .map(x=>[x.slug,x.from,x.day,x.previous,x.current]);
  const tools=`<div class="mw-shortcuts">
    <details id="mw-directory"><summary>قارن التكلفة · ${N(comparisonCount)} عبوة</summary>
    <label for="mw-filter">ابحث بالاسم أو المادة بين العبوات القابلة للمقارنة</label>
    <input id="mw-filter" type="search" autocomplete="off" placeholder="اكتب اسم الصنف أو المادة">
    <p role="status"></p><div id="mw-options"></div><button type="button" id="mw-next" hidden>عرض المزيد</button></details>
    <a href="/favorites">راقب الدواء من المفضلة</a></div>`;
  // 26/12/2026 تنسيقات للصورة الأصلية المعتمدة بنسبة 4:3 من غير قص.
  const variants = ext => [400,640,960,1280].map(w => `/assets/medawix/hero-${w}.${ext} ${w}w`).join(', ');
  const sizes = '(max-width: 580px) calc(100vw - 40px), (max-width: 820px) 480px, (max-width: 1200px) 40vw, 470px';
  const body = `<div class="mw-home"><div class="wrap mw-intro">
<div class="mw-title">
<h1>دليل <span>أسعار الأدوية</span> في مصر</h1>
<p>قارن تكلفة العبوات واحسب تمن روشتتك مجانًا.</p></div>
<picture class="mw-art">
<source type="image/avif" sizes="${sizes}" srcset="${variants('avif')}">
<img src="/assets/medawix/hero-640.webp" srcset="${variants('webp')}" sizes="${sizes}" width="640" height="480" alt="الدوا بكام؟ شعار ميداويكس على شاشة موبايل بجوار علبة وشريط دواء في صيدلية" fetchpriority="high" decoding="async">
</picture>
<div class="dg-search" role="search" data-market="${MARKET ? 1 : 0}">
<label for="dgq">اسم الدوا أو المنتج أو المادة الفعالة</label>
<div class="mw-field"><input id="dgq" type="search" autocomplete="off" spellcheck="false" enterkeyhint="search" placeholder="مثال: بانادول أو Panadol" aria-controls="dgres">
${MIC}<button type="button" id="mw-find" aria-label="بحث"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg><span>بحث</span></button></div>${HEARD}
<div id="dgres" class="med-results" aria-live="polite"></div>
<p class="mw-tip">الاسم مش واضح؟ جرّب حروف متقطعة زي <button type="button" dir="ltr" data-try="a g m n 457">a g m n 457</button></p></div>
<details class="mw-src"><summary><span>ابحث في <bdi>${N(all)}</bdi> صنف</span><u>مصادر الأسعار وتواريخها</u></summary><ul>
<li>${N(items.length)} صنف بأسعار ${priceDate(meta.price_updated_at)}، من كتالوج صيدلية محلية.</li>${MARKET ? `
<li>${N(marketItems.length)} صنف بأسعار تقريبية بتاريخ ${priceDate(marketDate)}، من ${source} (${N(marketItems.filter((m) => m.date === freshDate).length)} منهم سعرهم متحدّث بتاريخ ${priceDate(freshDate)}). منهم ${N(off)} ملغي أو غير متوفر، موجودين للمعرفة بس.</li>
<li>${N(moreItems.length)} دوا ومنتج عناية ومستلزمات بأسعار تقريبية بتاريخ ${priceDate(moreDate)}، من قوايم موزعين أدوية.</li>` : ''}</ul></details>
</div></div>
<section class="dg"><div class="wrap">
<noscript>فعّل JavaScript في المتصفح عشان تقدر تبحث وتحسب تمن الروشتة.</noscript>
<div id="dgitem" class="dg-item"></div>
${tools}
<div class="disclaimer">${DISCLAIMER}</div>
</div></section>
<div class="wrap mw-faq-link"><a href="/about#faq">الأسئلة الشائعة عن الأسعار والروشتة والمقارنة</a></div>`;
  return htmlResponse(mwPage({ path: '/', body,
    title: 'أسعار الأدوية وبدائلها في مصر وحساب الروشتة | Medawix ميداويكس', // 28/12 ده سطر جوجل، مش اسم التبويب. «الرئيسية» لوحدها خفّت الموقع
    description: `ابحث في ${N(all)} صنف بالاسم أو المادة الفعالة. اعرف سعر الدواء وتاريخه، وقارن البدائل بسعر الوحدة واحسب تكلفة الروشتة مجانًا من غير تسجيل.`,
    jsonld: { '@context': 'https://schema.org', '@graph': [
      { '@type': 'WebSite', name: 'Medawix', alternateName: 'ميداويكس', url: MW + '/', inLanguage: 'ar-EG', publisher: { '@type': 'Organization', name: 'Medawix ميداويكس', url: MW + '/' } },
    ] },
    scripts: '<script type="application/json" id="mw-observations">'+JSON.stringify(history).replace(/</g,'\\u003c')+'</script><script src="/medawix-search.js" defer></script><script src="/medawix-notebook.js" defer></script><script src="/drug-guide.js" defer></script>' }));
}
