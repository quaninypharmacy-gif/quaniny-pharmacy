// 🆕 24/12/2026 اسم الدليل بقى Medawix ميداويكس ورابطه /medawix (قرار الصيدلي)، و/drug-guide بيحوّل عليه من next.config.mjs.
// 🆕 23/12/2026 دليل الأدوية المجاني (SPEC-drug-guide.md فى ريبو Quaniny، المرحلة 1): بحث + بدائل بسعر الوحدة + حساب الروشتة.
// اتفتحت للناس وجوجل 23/12/2026 بموافقة الصيدلي («انشر دليل الأدوية بباقي السوق») واتفصلت عنها السلة 23/12/2026 (الدليل معلومات، والسلة فى /products). إخفاء السوق: QUANINY_MARKET=0.
import { items, meta } from '../../lib/catalog/data.mjs';
import { MARKET, marketItems, priceDate as marketDate, source } from '../../lib/catalog/market.mjs';
import { moreItems, moreDate } from '../../lib/catalog/market-more.mjs';
import { page, htmlResponse, priceDate, breadcrumb, DISCLAIMER } from '../../lib/catalog/html.mjs';

export const dynamic = 'force-static';
export function GET() {
  const path = '/medawix', count = items.length, off = marketItems.filter((m) => m.status).length;
  const body = `<div class="pagehead"><div class="wrap"><h1 class="mw-name"><img src="/assets/medawix/logo.webp" alt="Medawix ميداويكس" width="520" height="498" fetchpriority="high"></h1><div class="eyebrow">من صيدلية كوانيني</div><p><b>دوا بكام؟</b> دليل أدوية مصر المجاني: السعر، والبدايل، وتمن الروشتة. من غير تسجيل.</p></div></div>
<section class="dg"><div class="wrap">
<div class="dg-search"><label for="dgq">اسم الدوا أو المنتج أو المادة الفعالة</label>
<input id="dgq" type="search" autocomplete="off" enterkeyhint="search" placeholder="مثال: أوجمنتين أو Augmentin">
<div id="dgres" class="med-results" aria-live="polite"></div></div>
<p class="dg-meta">${count.toLocaleString('en-US')} صنف من كتالوج كوانيني بأسعار ${priceDate(meta.price_updated_at)}${MARKET ? `، و${marketItems.length.toLocaleString('en-US')} صنف من باقي السوق بأسعار تقريبية بتاريخ ${priceDate(marketDate)}، منهم ${off.toLocaleString('en-US')} ملغي أو غير متوفر للمعرفة بس. بيانات باقي السوق من ${source}. وكمان ${moreItems.length.toLocaleString('en-US')} دوا ومنتج عناية ومستلزمات من قوايم موزعين أدوية بأسعار تقريبية بتاريخ ${priceDate(moreDate)}.` : '.'}</p>
<div class="dg-cols"><div id="dgitem" class="dg-item"></div>
<aside id="dgrx" class="dg-rx" aria-label="حساب الروشتة"></aside></div>
<div class="disclaimer">${DISCLAIMER}</div>
</div></section>`;
  return htmlResponse(page({ path, active: '/products', body,
    title: 'دوا بكام؟ دليل أسعار الأدوية والبدائل | Medawix ميداويكس',
    description: 'ابحث عن أي دوا واعرف سعره وبدائله بنفس المادة والتركيز، واحسب تمن الروشتة. Medawix دليل مجاني من صيدلية كوانيني.',
    jsonld: [breadcrumb([['الرئيسية', '/'], ['Medawix ميداويكس', path]])], scripts: '<script src="/drug-guide.js" defer></script>',
    brand: { name: 'Medawix ميداويكس', icon: '/assets/medawix/favicon-48.png', touch: '/assets/medawix/apple-touch-180.png', og: '/assets/medawix/og.jpg' } }));
}
