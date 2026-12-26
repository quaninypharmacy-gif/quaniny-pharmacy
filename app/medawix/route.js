// 🆕 24/12/2026 الصفحة الرئيسية لـ medawix.com (next.config.mjs بيوصّل medawix.com/ لهنا). quaniny.com/medawix و/drug-guide بيحوّلوا عليها.
// بحث + بدايل + حساب الروشتة (SPEC-drug-guide.md فى ريبو Quaniny). من غير سلة (قرار 23/12). ومن غير أي تفضيل لأصناف كوانيني (24/12). إخفاء السوق: QUANINY_MARKET=0.
import {readFileSync} from 'node:fs';
import {observations} from '../../lib/medawix/price-history.mjs';
import {comparisonCount} from '../../lib/medawix/comparison-index.mjs';
import { items, meta } from '../../lib/catalog/data.mjs';
import { MARKET, freshDate, marketItems, priceDate as marketDate, source } from '../../lib/catalog/market.mjs';
import { moreItems, moreDate } from '../../lib/catalog/market-more.mjs';
import { priceDate, DISCLAIMER } from '../../lib/catalog/html.mjs';
import { MW, mwPage, htmlResponse, searchField } from '../../lib/medawix/html.mjs';

export const dynamic = 'force-static';
const N = (n) => n.toLocaleString('en-US');
export function GET() {
  const off = marketItems.filter((m) => m.status).length, all = items.length + (MARKET ? marketItems.length + moreItems.length : 0);
  const faq = [
    ['إزاي أعرف سعر الدوا؟', 'اكتب اسم الدوا بالعربي أو الإنجليزي، أو اكتب المادة الفعالة. اختار الاسم والتركيز المكتوبين على العلبة عشان تشوف السعر وتاريخه.'],
    ['إزاي أحسب تمن الروشتة؟', 'اضغط «ضيف لحساب الروشتة» لكل صنف، وافتح «روشتتي». اختار عدد العلب، أو اكتب الجرعة والمدة من روشتة الدكتور لو الخانات متاحة. الحساب بعلب كاملة، أو بالشريط للأصناف اللي عدد شرايطها مؤكد عندنا.'],
    ['سعر الشريط بيتحسب إزاي؟', 'سعر العلبة مقسوم على عدد الشرايط. بيظهر بس للأصناف اللي عدد شرايطها مؤكد، والباقي بنعرض سعر القرص. راجع العلبة قبل ما تعتمد عليه.'],
    ['البدايل مترتبة إزاي؟', 'بنعرض الأصناف اللي بنفس المادة الفعالة والتركيز والشكل الدوائي. الأسعار المحدّثة الأول، وبعدها التقريبية. جوه كل مجموعة بنرتّب من الأرخص للأغلى بسعر الوحدة، زي سعر القرص. مفيش شركة بتدفع عشان تطلع فوق.'],
    ['ينفع أبدّل الدوا بنفسي؟', 'لأ، اسأل الدكتور أو الصيدلي الأول. فيه أدوية فرق بسيط فيها بيأثر على العلاج، حتى لو المادة واحدة، وعليها تنبيه في صفحتها.'],
    ['إزاي أقارن تكلفة العبوات؟', 'افتح الصنف واضغط «قارن التكلفة». المقارنة للعبوات اللي بياناتها كافية، وبتحسب سعر الوحدة وتكلفة العلب الكاملة لعدد تختاره. القرار العلاجي للدكتور والصيدلي.'],
    ['إزاي أراقب سعر دوا؟', 'اضغط على القلب جنب الصنف. من المفضلة اختار «راقب الدواء» وحدد نوع التحديث. المتابعة على نفس المتصفح عند فتح الموقع.'],
    ['أعمل إيه لو لقيت سعر غلط؟', 'افتح الصنف واضغط «بلّغ عن سعر أو معلومة غلط». الصيدلي بيراجع المعلومة قبل ما تتعدل.'],
  ];
  // 26/12/2026 سجل مختصر مع الصفحة. مفيش طلب باسم الصنف أو رقم العبوة عند فتح التفاصيل.
  const history=observations(JSON.parse(readFileSync('data/medawix-insights.json','utf8')))
    .map(x=>[x.slug,x.from,x.day,x.previous,x.current]);
  const tools=`<div class="mw-shortcuts">
    <details id="mw-directory"><summary>قارن التكلفة · ${N(comparisonCount)} عبوة</summary>
    <label for="mw-filter">ابحث بالاسم أو المادة بين العبوات القابلة للمقارنة</label>
    <input id="mw-filter" type="search" autocomplete="off" placeholder="اكتب اسم الصنف أو المادة">
    <p role="status"></p><div id="mw-options"></div><button type="button" id="mw-next" hidden>عرض المزيد</button></details>
    <a href="/favorites">راقب الدواء من المفضلة</a>
    <a href="/notebook">كشكول نواقص الصيدلية</a></div>`;
  const body = `<div class="mw-home"><div class="wrap mw-intro">
<div class="mw-title"><span class="eyebrow">دليل أسعار الأدوية في مصر</span>
<h1>دوا <span>بكام؟</span></h1>
<p>اعرف سعر الدوا، قارن البدايل، واحسب تمن الروشتة مجانًا.</p></div>
<img class="mw-art" alt="" src="/assets/medawix/guide.svg" width="460" height="340">
<div class="dg-search" role="search" data-market="${MARKET ? 1 : 0}">
<label for="dgq">اسم الدوا أو المنتج أو المادة الفعالة</label>
<div class="mw-field"><input id="dgq" type="search" autocomplete="off" spellcheck="false" enterkeyhint="search" placeholder="مثال: بانادول أو Panadol" aria-controls="dgres">
<button type="button" id="mw-find" aria-label="بحث"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg><span>بحث</span></button></div>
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
<section class="mw-more"><div class="wrap">
<h2>أسئلة شائعة</h2>
<div>${faq.map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join('')}</div>
</div></section>`;
  return htmlResponse(mwPage({ path: '/', body,
    title: 'أسعار الأدوية وبدائلها في مصر وحساب الروشتة | Medawix ميداويكس',
    description: `ابحث في ${N(all)} صنف بالاسم أو المادة الفعالة. اعرف سعر الدواء وتاريخه، وقارن البدائل بسعر الوحدة واحسب تكلفة الروشتة مجانًا من غير تسجيل.`,
    jsonld: { '@context': 'https://schema.org', '@graph': [
      { '@type': 'WebSite', name: 'Medawix', alternateName: 'ميداويكس', url: MW + '/', inLanguage: 'ar-EG', publisher: { '@type': 'Organization', name: 'Medawix ميداويكس', url: MW + '/' } },
      { '@type': 'FAQPage', inLanguage: 'ar-EG', mainEntity: faq.map(([name, text]) => ({ '@type': 'Question', name, acceptedAnswer: { '@type': 'Answer', text } })) },
    ] },
    scripts: '<script type="application/json" id="mw-observations">'+JSON.stringify(history).replace(/</g,'\\u003c')+'</script><script src="/medawix-search.js" defer></script><script src="/medawix-notebook.js" defer></script><script src="/drug-guide.js" defer></script>' }));
}
