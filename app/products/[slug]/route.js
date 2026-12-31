// صفحة صنف: /products/<slug> — بتتبني ثابتة وقت البناء لكل صنف مكتمل فى data/catalog.json (SPEC §5.4).
// 10/11/2026: اتنقلت من /medicine/<slug> واتفتحت لجوجل (index,follow) بقرار الصيدلي «اظهر كله لجوجل».
import { items, getItem, ingredientOf, alternativesOf, identOf, meta } from '../../../lib/catalog/data.mjs';
import { imgOf } from '../../../lib/catalog/images.mjs';
import { page, htmlResponse, esc, card, thumb, orderButton, stockFlag, breadcrumb, price, priceDate, perUnit, linkList, BRANCHES_LINE, INSURANCE, SITE, DISCLAIMER } from '../../../lib/catalog/html.mjs';
import { productVideos, guidesOf, comparisonsOf } from '../../../lib/catalog/content.mjs';
import { extras, getExtra } from '../../../lib/catalog/extra.mjs';
import { extraPage } from '../../../lib/catalog/extra-page.mjs';
import { videoBlock, videoLd } from '../../../lib/catalog/video.mjs';
import { descriptionOf } from '../../../lib/catalog/descriptions.mjs';
import { priceTitle } from '../../../lib/catalog/titles.mjs';
import { otherStrengths } from '../../../lib/catalog/same-ingredient.mjs';
import { SELLER } from '../../../lib/catalog/branches.mjs';
import { marketSameIngredient } from '../../../lib/catalog/market-links.mjs';
import { relatedCare } from '../../../lib/catalog/related.mjs';

export const dynamic = 'force-static';
export const dynamicParams = false;
export function generateStaticParams() { return [...items, ...extras].map((it) => ({ slug: it.slug })); }

const FORM_AR = { tab: 'أقراص', cap: 'كبسولات', syrup: 'شراب', susp: 'معلق', amp: 'أمبول', vial: 'فيال', cream: 'كريم', gel: 'جل',
  oint: 'مرهم', drop: 'نقط', drops: 'نقط', spray: 'بخاخ', supp: 'لبوس', sachet: 'أكياس', lotion: 'لوشن', sol: 'محلول', solution: 'محلول', powder: 'بودرة' };
const formAr = (f) => FORM_AR[String(f || '').toLowerCase().replace(/[^a-z]/g, '')] || f;

const cut = (s, n) => (s.length <= n ? s : s.slice(0, n - 1).replace(/\s+\S*$/, '') + '…');


export async function GET(_req, { params }) {
  const { slug } = await params;
  const it = getItem(slug);
  if (!it && getExtra(slug)) return htmlResponse(extraPage(getExtra(slug)));
  if (!it) return new Response('Not found', { status: 404 });
  const ing = ingredientOf(it);
  const alts = alternativesOf(it);
  const related = relatedCare(it);
  const others = otherStrengths(it);
  const market = alts.length + others.length < 3 ? marketSameIngredient(it) : []; // للصفحات قليلة الروابط بس
  const nameAr = it.name_ar || it.name_en;
  const isDrug = it.type === 'drug';

  // تخصيص بموافقة الصيدلي ٢٤/١١: عنوان ووصف صفحة ريلى جرو (المادة الفعالة «Hair Supplement» مش مادة فعالة حقيقية وبتبوّظ عنوان جوجل).
  const META_OVERRIDES = {
    'rily-grow-120-ml-serum': {
      title: 'ريلى جرو ١٢٠ ملى سيروم (Rily Grow) — السعر | صيدلية كوانيني',
      description: (x) => `ريلى جرو سيروم للشعر ١٢٠ مل بسعر ${price(x.price)} من صيدلية كوانيني — تغذية وتقوية للشعر، وتوصيل في شبين القناطر والقليوبية.`,
    },
  };
  const metaOverride = META_OVERRIDES[it.slug];
  // صنفين بنفس الاسم العربي (بيتادين المهبلي والمطهر): الإنجليزي كامل لازم يبان عشان مايتلخبطوش
  const twin = items.some((x) => x.id !== it.id && (x.name_ar || x.name_en) === nameAr);
  const title = metaOverride ? metaOverride.title : priceTitle({ name: twin ? `${nameAr} (${it.name_en})` : nameAr, en: twin ? '' : it.name_en, amount: it.price });
  // الوصف بيبدأ باللي الزبون بيدوّر عليه (الاسم والسعر)، وبعده الاستخدام. التوفر مش هنا: بيتغير كل ساعة والوصف ثابت.
  const description = metaOverride ? metaOverride.description(it) : cut(`${nameAr} (${it.name_en}) بسعر ${price(it.price)} في صيدلية كوانيني. ${it.usage ? it.usage.replace(/[.،؛\s]+$/, '') + '. ' : ''}توصيل في شبين القناطر والقليوبية.`, 158);

  // 🆕 27/11/2026 فيديو الصنف فوق الوصف (على الموبايل بيبقى تحت السعر وزرار السلة — .med-buy order:-1)،
  // و«اعرف أكتر» للدليل والمقارنة اللي الصنف ده فيهم (data/guides.json و data/comparisons.json).
  const vids = productVideos(it.slug);
  const links = [
    ...guidesOf(it).map((g) => `<a href="/guides/${g.slug}">${esc(g.link_text || g.name)}</a>`),
    ...comparisonsOf(it).map((c) => `<a href="/compare/${c.slug}">${esc(c.link_text || c.name)}</a>`),
  ];
  // 🆕 31/12/2026 الوصف الأطول (lib/catalog/descriptions.mjs) تحت سطر الاستخدام — مفيش جرعات.
  const desc = descriptionOf(it.slug);
  const about = desc ? `<div class="med-about">${desc.draft ? '<p class="med-draft">مسودة وصف — مستنية مراجعة الصيدلي، ومش ظاهرة على الموقع الحقيقي.</p>' : ''}
<h2 class="med-h2">عن ${esc(nameAr)}</h2>${desc.about.map((p) => `<p>${esc(p)}</p>`).join('')}
${desc.notes.length ? `<h3>قبل ما تستخدمه</h3><ul>${desc.notes.map((n) => `<li>${esc(n)}</li>`).join('')}</ul>` : ''}</div>` : '';
  const learn = links.length ? `<p class="learn-more">اعرف أكتر: ${links.join(' · ')}</p>` : '';

  // 31/12/2026 السعر والعبوة والطلب بجُمل من بياناتنا بس. الجرعة مش هنا: محتاجة نص يراجعه الصيدلي.
  const id = identOf(it), altPrices = [it, ...alts].map((x) => x.price);
  const range = alts.length && !id.sensitive && Math.min(...altPrices) < Math.max(...altPrices)
    ? ` أسعار الأصناف اللي عندنا بنفس المادة والتركيز والشكل من ${price(Math.min(...altPrices))} لـ ${price(Math.max(...altPrices))}.` : '';
  const facts = `<h2>سعر ${esc(nameAr)}</h2>
<p>سعر العبوة ${price(it.price)}.${perUnit(id)}${range}</p>
<h2>الطلب والتوصيل</h2>
<p>${it.rx ? 'صوّر الروشتة وابعتها، والصيدلي يراجعها ويتصل بيك.' : 'اطلبه من الموقع أو على واتساب، والدفع عند الاستلام.'} التوصيل ببلاش في <a href="/delivery-areas">66 منطقة</a> في شبين القناطر وطوخ والخانكة وقليوب. ${BRANCHES_LINE}</p>
${isDrug ? INSURANCE + '\n' : ''}${others.length ? `<h2>نفس المادة بتركيز أو شكل تاني</h2>
<p>دي مش بدايل للصنف ده. تغيير التركيز أو الشكل بيرجع للدكتور.</p>
<ul>${others.map((x) => `<li><a href="/products/${x.slug}">${esc(x.name_ar || x.name_en)}</a> — ${price(x.price)}</li>`).join('')}</ul>
` : ''}${market.length ? `<h2>أصناف في السوق بنفس المادة الفعالة</h2>
<p>مش في كتالوجنا، وأسعارها تقريبية. ممكن يكون تركيزها أو شكلها مختلف، فماتبدلش من غير الدكتور أو الصيدلي.</p>
${linkList(market)}
` : ''}`;

  const rows = [
    isDrug && it.active_ingredient && ['المادة الفعالة', ing ? `<a href="/products/ingredient/${ing.slug}">${esc(it.active_ingredient)}</a>` : esc(it.active_ingredient)],
    it.form && ['الشكل', esc(formAr(it.form))],
    it.strength && ['التركيز', `<span dir="ltr">${esc(it.strength)}</span>`],
    it.category && ['التصنيف', `<span dir="ltr">${esc(it.category)}</span>`],
  ].filter(Boolean);

  const body = `<div class="pagehead"><div class="wrap"><div class="page-emblem"><svg class="icon" aria-hidden="true"><use href="/assets/icons.svg#${isDrug ? 'pill' : 'bottle'}"></use></svg></div>
<div class="eyebrow"><a href="/products">المنتجات</a>${ing ? ` · <a href="/products/ingredient/${ing.slug}">${esc(ing.name)}</a>` : ''}</div>
<h1>${esc(nameAr)}</h1><p dir="ltr">${esc(it.name_en)}</p></div></div>
<section><div class="wrap med-layout">
<div class="med-main prose">
${vids.map((v) => videoBlock(v)).join('')}
${it.usage ? `<p class="med-usage">${esc(it.usage)}</p>` : ''}
${rows.length ? `<dl class="med-facts">${rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>` : ''}
${about}
${learn}
${facts}
<div class="disclaimer">${DISCLAIMER}</div>
</div>
<aside class="med-buy">
${thumb(it)}
<div class="med-price">${price(it.price)}</div>
<div class="med-date">السعر آخر تحديث ${priceDate(meta.price_updated_at)}</div>
${stockFlag(it)}
${orderButton(it)}
${it.rx ? '<p class="med-note">الصنف ده بيتصرف بروشتة — صوّرها وابعتها وهنراجعها ونتصل بيك.</p>' : '<p class="med-note">الدفع عند الاستلام — وهنتصل بيك نأكد الطلب قبل التوصيل.</p>'}
<a class="text-link" href="https://wa.me/201036181518?text=${encodeURIComponent('عايز أسأل عن ' + it.name_en)}" target="_blank" rel="noopener">اسأل الصيدلي على واتساب</a>
</aside>
</div></section>
${alts.length ? `<section><div class="wrap"><h2 class="med-h2">بدائل بنفس المادة والتركيز والشكل</h2><p class="med-alt-note">${identOf(it).sensitive ? 'الدوا ده فرق بسيط فيه بيأثر على العلاج. ماتغيّرش النوع من غير الدكتور، حتى لو المادة واحدة.' : 'اسأل الصيدلي أو الدكتور قبل التبديل.'}</p><div class="prod-grid med-grid">${alts.map(card).join('')}</div></div></section>` : ''}${related.length ? `<section><div class="wrap"><h2 class="med-h2">منتجات تانية من نفس القسم</h2><div class="prod-grid med-grid">${related.map(card).join('')}</div></div></section>` : ''}`;

  const offer = { '@type': 'Offer', price: String(it.price), priceCurrency: 'EGP', url: `${SITE}/products/${it.slug}`, seller: SELLER, priceValidUntil: undefined };
  const product = {
    '@context': 'https://schema.org',
    '@type': isDrug ? ['Product', 'Drug'] : 'Product',
    name: it.name_en, alternateName: it.name_ar || undefined,
    description: (desc ? desc.about.join(' ') : it.usage) || undefined, category: it.category || undefined, url: `${SITE}/products/${it.slug}`,
    ...(isDrug && it.active_ingredient ? { activeIngredient: it.active_ingredient, nonProprietaryName: it.active_ingredient } : {}),
    ...(isDrug && it.form ? { dosageForm: it.form } : {}),
    ...(imgOf(it) ? { image: [imgOf(it).l] } : {}),
    offers: offer,
  };
  const trail = [['الرئيسية', '/'], ['المنتجات', '/products']];
  if (ing) trail.push([ing.name, `/products/ingredient/${ing.slug}`]);
  trail.push([nameAr, `/products/${it.slug}`]);

  return htmlResponse(page({ path: `/products/${it.slug}`, title, description, image: imgOf(it)?.l, jsonld: [JSON.parse(JSON.stringify(product)), breadcrumb(trail), ...vids.map((v) => videoLd(v, `/products/${it.slug}`))], body }));
}
