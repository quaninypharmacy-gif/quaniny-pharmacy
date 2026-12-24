// 🆕 24/12/2026 الصفحة الرئيسية لـ medawix.com (next.config.mjs بيوصّل medawix.com/ لهنا). quaniny.com/medawix و/drug-guide بيحوّلوا عليها.
// بحث + بدايل + حساب الروشتة (SPEC-drug-guide.md فى ريبو Quaniny). من غير سلة (قرار 23/12). ومن غير أي تفضيل لأصناف كوانيني (24/12). إخفاء السوق: QUANINY_MARKET=0.
import { items, meta } from '../../lib/catalog/data.mjs';
import { MARKET, marketItems, priceDate as marketDate, source } from '../../lib/catalog/market.mjs';
import { moreItems, moreDate } from '../../lib/catalog/market-more.mjs';
import { priceDate, DISCLAIMER } from '../../lib/catalog/html.mjs';
import { MW, mwPage, htmlResponse } from '../../lib/medawix/html.mjs';

export const dynamic = 'force-static';
const N = (n) => n.toLocaleString('en-US');
export function GET() {
  const off = marketItems.filter((m) => m.status).length, all = items.length + (MARKET ? marketItems.length + moreItems.length : 0);
  const body = `<div class="pagehead mw-hero"><div class="wrap"><h1>دوا بكام؟</h1><p>السعر، والبدايل، وتمن الروشتة. دليل أدوية مصر المجاني، ومن غير تسجيل.</p></div></div>
<section class="dg"><div class="wrap">
<div class="dg-search"><label for="dgq">اسم الدوا أو المنتج أو المادة الفعالة</label>
<input id="dgq" type="search" autocomplete="off" enterkeyhint="search" placeholder="مثال: أوجمنتين أو Augmentin">
<div id="dgres" class="med-results" aria-live="polite"></div></div>
<details class="mw-src"><summary><span>${N(all)} صنف. <u>الأسعار جاية منين؟</u></span></summary><ul>
<li>${N(items.length)} صنف بأسعار ${priceDate(meta.price_updated_at)}، من كتالوج صيدلية كوانيني.</li>${MARKET ? `
<li>${N(marketItems.length)} صنف بأسعار تقريبية بتاريخ ${priceDate(marketDate)}، من ${source}. منهم ${N(off)} ملغي أو غير متوفر، موجودين للمعرفة بس.</li>
<li>${N(moreItems.length)} دوا ومنتج عناية ومستلزمات بأسعار تقريبية بتاريخ ${priceDate(moreDate)}، من قوايم موزعين أدوية.</li>` : ''}</ul></details>
<div class="dg-cols"><div id="dgitem" class="dg-item"></div>
<aside id="dgrx" class="dg-rx" aria-label="حساب الروشتة"></aside></div>
<div class="disclaimer">${DISCLAIMER}</div>
</div></section>
<section class="mw-more"><div class="wrap prose">
<h2>إزاي تستعمل Medawix</h2>
<p>اكتب اسم الدوا بالعربي أو الإنجليزي، أو اكتب المادة الفعالة. اختار الصنف، وهتلاقي سعره وتاريخ السعر، والأصناف اللي بنفس المادة والتركيز والشكل.</p>
<p>لو معاك روشتة فيها أكتر من دوا، دوس «ضيف لحساب الروشتة» على كل صنف، واكتب الجرعة زي ما الدكتور كاتبها. هيطلعلك عدد العلب والتمن.</p>
<h2>البدايل مترتبة إزاي؟</h2>
<p>الأصناف اللي سعرها محدّث الأول، وبعدها اللي سعرها تقريبي. وجوه كل قسم من الأرخص للأغلى بسعر الوحدة، يعني سعر القرص مش سعر العلبة. ومفيش شركة بتدفع عشان تطلع فوق.</p>
<h2>ينفع أبدّل الدوا بنفسي؟</h2>
<p>لأ، اسأل الدكتور أو الصيدلي الأول. فيه أدوية فرق بسيط فيها بيأثر على العلاج، حتى لو المادة واحدة، وعليها تنبيه فى صفحتها.</p>
<h2>لقيت سعر غلط؟</h2>
<p>افتح الصنف ودوس «بلّغ عن سعر أو معلومة غلط». الصيدلي بيراجعها قبل ما تتعدل.</p>
</div></section>`;
  return htmlResponse(mwPage({ path: '/', body,
    title: 'دوا بكام؟ أسعار الأدوية والبدايل فى مصر | Medawix ميداويكس',
    description: `اعرف سعر أي دوا فى مصر وبدايله بنفس المادة والتركيز من الأرخص للأغلى، واحسب تمن الروشتة. ${N(all)} صنف، مجانًا ومن غير تسجيل.`,
    jsonld: { '@context': 'https://schema.org', '@type': 'WebSite', name: 'Medawix', alternateName: 'ميداويكس', url: MW + '/', inLanguage: 'ar-EG', publisher: { '@type': 'Organization', name: 'Medawix ميداويكس', url: MW + '/' } },
    scripts: '<script src="/drug-guide.js" defer></script>' }));
}
