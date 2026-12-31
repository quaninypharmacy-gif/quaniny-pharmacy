// 🆕 24/12/2026 كارت وصفحة صنف من السوق (lib/catalog/extra.mjs): سعر تقريبي بتاريخه، «اسأل عنه» على واتساب بدل السلة، وبديله اللي عندنا هو اللي بيتباع.
import { page, esc, card, thumb, breadcrumb, price, priceDate, perUnit, linkList, BRANCHES_LINE, INSURANCE, SITE, DISCLAIMER } from './html.mjs';
import { priceTitle } from './titles.mjs';
import { siblings } from './extra.mjs';
import { sameIngredient, sameBrand } from './market-links.mjs';
import { quaniImg } from './guide-images.mjs';

const cut = (s, n) => (s.length <= n ? s : s.slice(0, n - 1).replace(/\s+\S*$/, '') + '…');
const ask = (it) => 'https://wa.me/201036181518?text=' + encodeURIComponent(`السلام عليكم، عايز أسأل عن ${it.name}. موجود عندكم أو فيه بديل؟\n${SITE}/products/${it.slug}`);
// أدوية الجدول ← صفحة الروشتة زي باقي الموقع
const askButton = (it, size = '') => (it.controlled
  ? `<a class="add-btn rx-btn ${size}" href="/delivery?mode=rx&amp;drug=${encodeURIComponent(it.name)}">اطلبه بروشتة</a>`
  : `<a class="add-btn wa-btn ${size}" href="${esc(ask(it))}" target="_blank" rel="noopener">${size ? 'اسأل عنه' : 'اسأل عنه على واتساب'}</a>`);
const photo = (it, href) => {
  if (!it.img) return thumb({ name_ar: it.name_ar || it.name, name_en: it.name_ar ? it.name : '' }, href); // من غير صورة: الشعار والاسم زي أصنافنا
  const img = (more) => `<img src="${quaniImg(it.img)}" alt="${href ? '' : esc(it.name)}" width="600" height="600" ${more} decoding="async">`;
  return href ? `<a class="thumb med-photo" href="${href}" tabindex="-1" aria-hidden="true">${img('loading="lazy"')}</a>` : `<div class="thumb med-photo">${img('fetchpriority="high"')}</div>`;
};
const about = (it) => (it.old ? 'اسأل عن السعر' : `حوالي ${price(it.price)}`);

export function extraCard(it) {
  return `<div class="prod-card med-card">${photo(it, `/products/${it.slug}`)}<div class="prod-body">
<a class="prod-name" href="/products/${it.slug}">${it.name_ar ? esc(it.name_ar) : `<bdi dir="ltr">${esc(it.name)}</bdi>`}</a>
${it.name_ar ? `<div class="prod-brand" dir="ltr">${esc(it.name)}</div>` : ''}
${it.ingredient ? `<div class="med-sub"><bdi dir="ltr">${esc(cut(it.ingredient, 60))}</bdi></div>
` : ''}<div class="prod-price">${about(it)}</div>
${askButton(it, 'sm')}
</div></div>`;
}

export function extraPage(it) {
  const path = `/products/${it.slug}`, near = siblings(it), ours = it.ours.slice(0, 8), drug = !it.care;
  const ing = it.ing ? `<a href="/products/ingredient/${it.ing.slug}">${esc(it.ingredient)}</a>` : esc(it.ingredient);
  const title = priceTitle({ name: it.name_ar || it.name, en: it.name, amount: it.old ? 0 : it.price, approx: true, rest: ours.length ? 'السعر والبدائل' : 'السعر' });
  const description = cut(`${it.name}${it.name_ar ? ` (${it.name_ar})` : ''}: ${it.ingredient ? `${drug ? 'المادة الفعالة' : 'المكونات'} ${cut(it.ingredient, 60)}${it.old ? '' : '، '}` : ''}${it.old ? '' : `السعر حوالي ${price(it.price)}`}. ${ours.length ? `عندنا ${ours.length === 1 ? 'بديل' : 'بدائل'} بنفس المادة والتركيز. ` : ''}اسأل صيدلية كوانيني عن توفره.`, 158);
  const note = it.sensitive ? 'الدوا ده فرق بسيط فيه بيأثر على العلاج. ماتغيّرش النوع من غير الدكتور، حتى لو المادة واحدة.' : 'اسأل الصيدلي أو الدكتور قبل التبديل.';
  const grid = (h, n, cards) => `<section><div class="wrap"><h2 class="med-h2">${h}</h2><p class="med-alt-note">${n}</p><div class="prod-grid med-grid">${cards}</div></div></section>`;
  const same = sameIngredient(it), brand = sameBrand(it);
  const all = [it.price, ...ours.map((x) => x.price), ...near.map((x) => x.price)], lo = Math.min(...all), hi = Math.max(...all);
  const facts = `${it.old || it.odd ? '' : `<h2>سعر ${it.name_ar ? esc(it.name_ar) : `<bdi dir="ltr">${esc(it.name)}</bdi>`}</h2>
<p>السعر التقريبي للعبوة ${price(it.price)} بتاريخ ${priceDate(it.date)}.${perUnit(it)}${drug && !it.sensitive && all.length > 1 && lo < hi ? ` الأصناف اللي بنفس المادة والتركيز والشكل من ${price(lo)} لـ ${price(hi)}.` : ''}</p>
`}<h2>الطلب والتوصيل</h2>
<p>لو قدرنا نوفره، التوصيل ببلاش في <a href="/delivery-areas">66 منطقة</a> في شبين القناطر وطوخ والخانكة وقليوب. ${BRANCHES_LINE}</p>
${drug ? INSURANCE + '\n' : ''}${same.length ? `<h2>أصناف تانية بنفس المادة الفعالة</h2>
<p>التركيز أو الشكل ممكن يكون مختلف، فدي مش قايمة بدايل. ماتبدلش من غير الدكتور أو الصيدلي.</p>
${linkList(same)}
` : ''}${brand.list.length ? `<h2>أصناف تانية اسمها بيبدأ بـ <bdi dir="ltr">${esc(brand.brand)}</bdi></h2>
${linkList(brand.list)}
` : ''}`;
  const body = `<div class="pagehead"><div class="wrap"><div class="page-emblem"><svg class="icon" aria-hidden="true"><use href="/assets/icons.svg#${drug ? 'pill' : 'bottle'}"></use></svg></div>
<div class="eyebrow"><a href="/products">المنتجات</a>${it.ing ? ` · <a href="/products/ingredient/${it.ing.slug}">${esc(it.ing.name)}</a>` : ''}</div>
${it.name_ar ? `<h1>${esc(it.name_ar)}</h1><p dir="ltr">${esc(it.name)}</p>` : `<h1 dir="ltr">${esc(it.name)}</h1>`}</div></div>
<section><div class="wrap med-layout">
<div class="med-main prose">
${it.ingredient ? `<dl class="med-facts"><div><dt>${drug ? 'المادة الفعالة' : 'المكونات'}</dt><dd><bdi dir="ltr">${ing}</bdi></dd></div></dl>
` : ''}<p>الصنف ده مش في كتالوجنا. ابعتلنا على واتساب ونقولك لو نقدر نوفره${drug ? '، أو نرشحلك بديل يراجعه الصيدلي معاك' : ''}.</p>
${facts}<div class="disclaimer">${DISCLAIMER}</div>
</div>
<aside class="med-buy">
${photo(it)}
<div class="med-price">${about(it)}</div>
<div class="med-date">${it.old ? 'السعر اللي عندنا للصنف ده قديم، فماعرضناهوش.' : `سعر تقريبي بتاريخ ${priceDate(it.date)}، وممكن يكون اتغير.`}</div>
${askButton(it)}
${it.controlled ? '<p class="med-note">الصنف ده بيتصرف بروشتة — صوّرها وابعتها وهنراجعها ونتصل بيك.</p>' : ''}
</aside>
</div></section>
${ours.length ? grid('بدائل عندنا بنفس المادة والتركيز والشكل', note, ours.map(card).join('')) : ''}
${near.length ? grid('أصناف تانية في السوق بنفس المادة والتركيز', ours.length ? 'أسعارها تقريبية.' : note + ' والأسعار تقريبية.', near.map(extraCard).join('')) : ''}`;
  const trail = [['الرئيسية', '/'], ['المنتجات', '/products']];
  if (it.ing) trail.push([it.ing.name, `/products/ingredient/${it.ing.slug}`]);
  trail.push([it.name, path]);
  // من غير Product/Offer: مابنبيعوش من الموقع. الدوا بياخد Drug بس، والعناية من غير schema للصنف.
  const ld = drug ? [{ '@context': 'https://schema.org', '@type': 'Drug', name: it.name, ...(it.name_ar ? { alternateName: it.name_ar } : {}), activeIngredient: it.ingredient, nonProprietaryName: it.ingredient, url: SITE + path, ...(it.img ? { image: quaniImg(it.img) } : {}) }] : [];
  return page({ path, title, description, image: it.img ? quaniImg(it.img) : '', imageSize: null, jsonld: [...ld, breadcrumb(trail)], body });
}
