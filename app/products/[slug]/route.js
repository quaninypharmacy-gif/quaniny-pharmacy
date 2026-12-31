// صفحة صنف: /products/<slug> — بتتبني ثابتة وقت البناء لكل صنف مكتمل فى data/catalog.json (SPEC §5.4).
// 10/11/2026: اتنقلت من /medicine/<slug> واتفتحت لجوجل (index,follow) بقرار الصيدلي «اظهر كله لجوجل».
import { items, getItem, ingredientOf, alternativesOf, identOf, meta } from '../../../lib/catalog/data.mjs';
import { imgOf } from '../../../lib/catalog/images.mjs';
import { page, htmlResponse, esc, card, thumb, orderButton, stockFlag, breadcrumb, price, priceDate, ORG, SITE, DISCLAIMER } from '../../../lib/catalog/html.mjs';
import { productVideos, guidesOf, comparisonsOf } from '../../../lib/catalog/content.mjs';
import { extras, getExtra } from '../../../lib/catalog/extra.mjs';
import { extraPage } from '../../../lib/catalog/extra-page.mjs';
import { videoBlock, videoLd } from '../../../lib/catalog/video.mjs';
import { descriptionOf } from '../../../lib/catalog/descriptions.mjs';

export const dynamic = 'force-static';
export const dynamicParams = false;
export function generateStaticParams() { return [...items, ...extras].map((it) => ({ slug: it.slug })); }

const FORM_AR = { tab: 'أقراص', cap: 'كبسولات', syrup: 'شراب', susp: 'معلق', amp: 'أمبول', vial: 'فيال', cream: 'كريم', gel: 'جل',
  oint: 'مرهم', drop: 'نقط', drops: 'نقط', spray: 'بخاخ', supp: 'لبوس', sachet: 'أكياس', lotion: 'لوشن', sol: 'محلول', solution: 'محلول', powder: 'بودرة' };
const formAr = (f) => FORM_AR[String(f || '').toLowerCase().replace(/[^a-z]/g, '')] || f;

const cut = (s, n) => (s.length <= n ? s : s.slice(0, n - 1).replace(/\s+\S*$/, '') + '…');


// عناوين الأصناف بكلام البحث: الاسم التجاري عربي كامل + الإنجليزي المختصر + «السعر» (تجربة ١٠ أصناف بموافقة الصيدلي ٢٣/١١ قبل التعميم).
// جوجل مالهاش حد بعدد الحروف — القص بيحصل في العرض على قد الجهاز، فبنخلي هوية الصنف (الاسم الكامل) في الأول واسم الصيدلية في الآخر.
const EN_FORMS = /^(tab|tabs|cap|caps|sachet|sachets|amp|amps|vial|vials|syrup|susp|cream|gel|ointment|drops|drop|spray|lotion|solution|emulgel|foam|powder|eye|ear|nasal)$/i;
const shortEnName = (s) => { let t = String(s || '').trim().split(/\s+/);
  while (t.length > 1 && EN_FORMS.test(t[t.length - 1])) t.pop();
  while (t.length > 1 && /^\d+$/.test(t[t.length - 1])) t.pop();
  if (t.length > 2 && /^\d+ml$/i.test(t[t.length - 1]) && /\d\s*(mg|%|mcg|iu)/i.test(t.join(' '))) t.pop();
  return t.join(' '); };
export async function GET(_req, { params }) {
  const { slug } = await params;
  const it = getItem(slug);
  if (!it && getExtra(slug)) return htmlResponse(extraPage(getExtra(slug)));
  if (!it) return new Response('Not found', { status: 404 });
  const ing = ingredientOf(it);
  const alts = alternativesOf(it);
  const nameAr = it.name_ar || it.name_en;
  const isDrug = it.type === 'drug';

  // تخصيص بموافقة الصيدلي ٢٤/١١: عنوان ووصف صفحة ريلى جرو (المادة الفعالة «Hair Supplement» مش مادة فعالة حقيقية وبتبوّظ عنوان جوجل).
  const META_OVERRIDES = {
    'rily-grow-120-ml-serum': {
      title: 'ريلى جرو ١٢٠ ملى سيروم (Rily Grow) — السعر | صيدلية كوانيني',
      description: (x) => `ريلى جرو سيروم للشعر ١٢٠ مل بسعر ${price(x.price)} من صيدلية كوانيني — تغذية وتقوية للشعر، وتوصيل في شبين القناطر والقليوبية.`,
    },
  };
  const TITLE_PILOT = new Set(['augmentin-1g-14-tab','shalgaten-400mg-30-cap','deslorastamine-0-5mg-ml-120ml-syrup','cypentola-1-pct-15ml-eye-drops','panadol-advance-500mg-48-tab','cataflam-50mg-20-tab','brufen-100mg-5ml-150ml-syrup','nexium-40mg-28-tab','antinal-200mg-24-cap','zithromax-250mg-6-cap']);
  const metaOverride = META_OVERRIDES[it.slug];
  const title = metaOverride ? metaOverride.title : TITLE_PILOT.has(it.slug)
    ? `${nameAr} (${shortEnName(it.name_en)}) — السعر | صيدلية كوانيني`
    : cut(isDrug && it.active_ingredient ? `${nameAr} — ${it.active_ingredient} | صيدلية كوانيني` : `${nameAr} | صيدلية كوانيني`, 70);
  const description = metaOverride ? metaOverride.description(it) : cut(`${it.usage ? it.usage + ' ' : ''}${nameAr} (${it.name_en}) بسعر ${price(it.price)} من صيدلية كوانيني — توصيل في شبين القناطر والقليوبية.`, 158);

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
${alts.length ? `<section><div class="wrap"><h2 class="med-h2">بدائل بنفس المادة والتركيز والشكل</h2><p class="med-alt-note">${identOf(it).sensitive ? 'الدوا ده فرق بسيط فيه بيأثر على العلاج. ماتغيّرش النوع من غير الدكتور، حتى لو المادة واحدة.' : 'اسأل الصيدلي أو الدكتور قبل التبديل.'}</p><div class="prod-grid med-grid">${alts.map(card).join('')}</div></div></section>` : ''}`;

  const offer = { '@type': 'Offer', price: String(it.price), priceCurrency: 'EGP', url: `${SITE}/products/${it.slug}`, seller: ORG, priceValidUntil: undefined };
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
