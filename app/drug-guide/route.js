// 🆕 23/12/2026 /drug-guide — دليل الأدوية المجاني (SPEC-drug-guide.md فى ريبو Quaniny، المرحلة 1): بحث + بدائل بسعر الوحدة + حساب الروشتة.
// اتفتحت للناس وجوجل 23/12/2026 بموافقة الصيدلي («انشر دليل الأدوية بباقي السوق») واتفصلت عنها السلة 23/12/2026 (الدليل معلومات، والسلة فى /products). إخفاء السوق: QUANINY_MARKET=0.
import { items, meta } from '../../lib/catalog/data.mjs';
import { MARKET, marketItems, priceDate as marketDate, source } from '../../lib/catalog/market.mjs';
import { moreItems, moreDate } from '../../lib/catalog/market-more.mjs';
import { page, htmlResponse, priceDate, breadcrumb, DISCLAIMER } from '../../lib/catalog/html.mjs';

export const dynamic = 'force-static';
export function GET() {
  const path = '/drug-guide', count = items.length, off = marketItems.filter((m) => m.status).length;
  const icon = (n) => `<svg class="icon" aria-hidden="true"><use href="/assets/icons.svg#${n}"></use></svg>`;
  const body = `<div class="pagehead"><div class="wrap"><div class="page-emblem">${icon('pill')}</div>
<h1>دليل الأدوية</h1><p>ابحث عن الدوا، قارن أسعار بدايله، واحسب تمن الروشتة. مجانًا ومن غير تسجيل.</p></div></div>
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
    title: 'دليل الأدوية: الأسعار والبدائل وحساب الروشتة | صيدلية كوانيني',
    description: 'ابحث عن أي دوا واعرف سعره وبدائله بنفس المادة والتركيز، واحسب تمن الروشتة. دليل مجاني من صيدلية كوانيني.',
    jsonld: [breadcrumb([['الرئيسية', '/'], ['دليل الأدوية', path]])], scripts: '<script src="/drug-guide.js" defer></script>' }));
}
