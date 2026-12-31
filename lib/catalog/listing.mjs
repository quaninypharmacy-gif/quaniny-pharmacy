// صفحات القوايم: /products و /products/page/<n> (🆕 10/11/2026: /products بقت الفهرس بدل صفحة منتجات العناية القديمة) — 48 صنف فى الصفحة وميترسمش الباقي أبدًا
// (قياس dd498c6: 4000 كارت فى صفحة واحدة = 32 ألف عنصر و25 ثانية).
import { pageItems, pageCount, PER_PAGE, meta } from './data.mjs';
import { extras } from './extra.mjs';
import { extraCard } from './extra-page.mjs';
import { page, card, esc, breadcrumb } from './html.mjs';

// 🆕 24/12/2026 صفحات أصناف السوق بتبدأ بعد آخر صفحة من أصنافنا، فأرقام الصفحات القديمة زي ما هي
export const allPages = pageCount + Math.ceil(extras.length / PER_PAGE);
const hrefOf = (n) => (n === 1 ? '/products' : `/products/page/${n}`);

function pager(n) {
  const nums = [...new Set([1, n - 2, n - 1, n, n + 1, n + 2, allPages])].filter((x) => x >= 1 && x <= allPages).sort((a, b) => a - b);
  let out = '', prev = 0;
  for (const x of nums) {
    if (x - prev > 1) out += '<span class="pg-gap">…</span>';
    out += x === n ? `<span class="pg-cur" aria-current="page">${x}</span>` : `<a href="${hrefOf(x)}">${x}</a>`;
    prev = x;
  }
  return `<nav class="pager" aria-label="صفحات الكتالوج">${n > 1 ? `<a rel="prev" href="${hrefOf(n - 1)}">السابق</a>` : ''}${out}${n < allPages ? `<a rel="next" href="${hrefOf(n + 1)}">التالي</a>` : ''}</nav>`;
}

export function listingPage(n) {
  const more = n > pageCount;
  const path = hrefOf(n);
  const title = n === 1 ? 'المنتجات — أدوية ومنتجات عناية بأسعارها | صيدلية كوانيني' : more ? `أسعار أدوية تانية في السوق — صفحة ${n} | صيدلية كوانيني` : `الأدوية ومنتجات العناية — صفحة ${n} | صيدلية كوانيني`;
  const description = more ? `أسعار تقريبية لأدوية ومنتجات عناية في السوق المصري (صفحة ${n}) — اسأل صيدلية كوانيني عن توفرها أو بديلها على واتساب.` : `${meta.count.toLocaleString('en-US')} صنف من أدوية ومنتجات العناية بأسعارها في صيدلية كوانيني بشبين القناطر — دوّر بالاسم أو المادة الفعالة واطلب بتوصيل لحد البيت.${n > 1 ? ` صفحة ${n}.` : ''}`;
  const body = `<div class="pagehead"><div class="wrap"><div class="page-emblem"><svg class="icon" aria-hidden="true"><use href="/assets/icons.svg#pill"></use></svg></div><div class="eyebrow">صيدلية كوانيني · صحتك أولويتنا</div><h1>الأدوية ومنتجات العناية</h1><p>دوّر بالاسم العربي أو الإنجليزي أو المادة الفعالة، واطلب — الدفع عند الاستلام.</p></div></div>
<section><div class="wrap">
<div class="med-search" role="search">
<script defer src="/smart-search.js"></script>
<label for="medq">اسم الصنف أو المادة الفعالة</label>
<div class="med-field"><input id="medq" type="search" spellcheck="false" enterkeyhint="search" placeholder="مثلاً أوجمنتين ٤٥٧ أو Panadol" aria-controls="medres">
<button type="button" id="med-find" aria-label="ابحث"><svg class="icon" aria-hidden="true"><use href="/assets/icons.svg#search"></use></svg></button></div>
<div id="medres" class="med-results" aria-live="polite"></div></div>
<div class="freeship plain"><span class="ico">🛵</span><span class="txt">التوصيل <b>ببلاش دايمًا</b> — من 12 الضهر لـ 12 بالليل</span></div>
${more ? '<p class="med-alt-note">الأصناف دي مش في كتالوجنا، وأسعارها تقريبية. اسألنا عن أي صنف: ممكن نوفره أو نقولك على بديله.</p>' : ''}
<div class="prod-grid med-grid">${more ? extras.slice((n - pageCount - 1) * PER_PAGE, (n - pageCount) * PER_PAGE).map(extraCard).join('') : pageItems(n).map(card).join('')}</div>
${pager(n)}
</div></section>`;
  return page({ path, title, description, body, jsonld: [breadcrumb(n === 1 ? [['الرئيسية', '/'], ['المنتجات', '/products']] : [['الرئيسية', '/'], ['المنتجات', '/products'], [`صفحة ${n}`, path]])] });
}

export { esc };
