// 🆕 28/12/2026 صفحة بدايل لكل مجموعة (مادة + تركيز + شكل)، مش صفحة لكل صنف: quaniny للصنف وطلبه، وMedawix للمقارنة (قرار الصيدلي 28/12).
// الأرقام كلها من نفس بيانات الدليل وقت البناء، ومفيش سعر ولا اسم مكتوب بإيد هنا.
import conf from '../../data/medawix-alternatives.json' with { type: 'json' };
import strips from '../../data/strips.json' with { type: 'json' };
import { identOf, items, meta } from '../catalog/data.mjs';
import { marketItems } from '../catalog/market.mjs';
import { moreItems } from '../catalog/market-more.mjs';
import { imgBase, marketImg, ourImg } from '../catalog/guide-images.mjs';
import { niceName } from '../catalog/extra.mjs';
import { MW, esc, mwPage } from './html.mjs';
import { date } from './moves.mjs';

export const altPages = conf.pages;
export const altPaths = altPages.map((p) => `/alternatives/${p.slug}`);
const median = (a) => [...a].sort((x, y) => x - y)[a.length >> 1];
const num = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 });
const egp = (n) => `${num.format(n)} جنيه`;
const DISP = /\bdisp/i; // أقراص بتدوب: نفس المادة والتركيز، بس مش نفس القرص
const marketSlug = (en) => 'x-' + en.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); // نفس رابط drug-guide.js

// 3 أقسام: سعر محدّث (بيترتب ويتقارن) · سعر قديم · شكل مختلف. سعر قديم أقل من 60% من وسط المحدّث مابيتعرضش (نفس قاعدة market-more)، ولا سعر قديم مانعرفش عدد أقراصه
export function groupOf(p) {
  const base = items.find((it) => it.id === p.id), id = base && identOf(base);
  if (!base || !id.key || !id.unitPrice) throw new Error('medawix-alternatives: ' + p.slug);
  const rows = items.filter((it) => identOf(it).key === id.key).map((it) => { const d = identOf(it), s = strips.strips[it.id] || 0;
    return { slug: it.slug, ar: it.name_ar, en: it.name_en, price: it.price, n: d.pack?.n || 0, unit: d.pack?.unit || '', per: d.unitPrice || 0, date: meta.price_updated_at, img: ourImg(it) || '', strip: s > 1 && d.pack && d.pack.n % s === 0 ? it.price / s : 0, base: it.id === base.id }; });
  for (const m of [...marketItems, ...moreItems]) {
    if (m.key !== id.key || m.status) continue;
    const c = m.code ? 0 : marketImg(m.en);
    rows.push({ slug: m.code ? 's-' + m.code : marketSlug(m.en), ar: m.code ? m.ar : '', en: niceName(m.en || m.ar), price: m.old ? 0 : m.price, n: m.pack?.n || 0, unit: m.pack?.unit || '', per: m.old ? 0 : m.unitPrice || 0, date: m.date || '', img: c ? imgBase[0] + c + imgBase[1] : '', strip: 0, disp: DISP.test(m.en) });
  }
  const now = rows.filter((r) => r.date >= meta.price_updated_at && r.per && !r.disp).sort((a, b) => a.per - b.per || a.en.localeCompare(b.en));
  const mid = median(now.map((r) => r.per)), others = rows.filter((r) => !now.includes(r)).map((r) => (!r.per || r.per < 0.6 * mid ? { ...r, price: 0, per: 0 } : r));
  const byPer = (a, b) => (a.per || Infinity) - (b.per || Infinity) || a.en.localeCompare(b.en);
  return { base: now.find((r) => r.base), item: base, now, old: others.filter((r) => !r.disp).sort(byPer), disp: others.filter((r) => r.disp).sort(byPer) };
}
const diff = (r, b) => { if (r.base) return '<span class="ma-tag ma-me">المرجع</span>'; const p = Math.round((1 - r.per / b.per) * 100);
  return p >= 2 ? `<span class="ma-tag ma-less">أرخص ${p}%</span>` : p <= -2 ? `<span class="ma-tag ma-more">أغلى ${-p}%</span>` : '<span class="ma-tag">نفس السعر تقريبًا</span>'; };
const row = (r, b) => `<li${r.base ? ' class="ma-base"' : ''}>${r.img ? `<img src="${esc(r.img)}" alt="" width="60" height="60" loading="lazy" decoding="async">` : '<i class="ma-noimg" aria-hidden="true"></i>'}
<div class="ma-name"><a href="/#${encodeURIComponent(r.slug)}"${r.ar ? '' : ' dir="ltr"'}>${esc(r.ar || r.en)}</a>${r.ar ? `<small dir="ltr">${esc(r.en)}</small>` : ''}${b ? diff(r, b) : ''}</div>
<div class="ma-cost">${r.per ? `<strong>${egp(r.per)}<small>لل${r.unit}</small></strong>` : ''}<span>${r.price ? `العلبة ${egp(r.price)}` : 'السعر مش مؤكد'}${r.strip ? ` · الشريط ${egp(r.strip)}` : ''}</span>${b || !r.date || !r.price ? '' : `<span>سعر ${date(r.date)}</span>`}</div></li>`;

// اللي سعره مش معروض: أسماء بلينكات فى سطر واحد، بدل كارت فاضي لكل واحد
const group = (list) => { const no = list.filter((r) => !r.price), yes = list.filter((r) => r.price);
  return (yes.length ? `<ul class="ma-list ma-old">${yes.map((r) => row(r)).join('\n')}</ul>` : '') +
    (no.length ? `<p class="ma-more-names">من غير سعر مؤكد: ${no.map((r) => `<a href="/#${encodeURIComponent(r.slug)}" dir="ltr">${esc(r.en)}</a>`).join(' ')}</p>` : ''); };

export function altPage(slug) {
  const p = altPages.find((x) => x.slug === slug); if (!p) return null;
  const g = groupOf(p), b = g.base, best = g.now[0], less = g.now.filter((r) => r.per < b.per * 0.98).length, path = `/alternatives/${p.slug}`, day = date(meta.price_updated_at);
  const total = g.now.length + g.old.length + g.disp.length - 1, unit = b.unit;
  const lead = best.base ? `${p.name} هو الأرخص بسعر ال${unit} بين الأصناف اللي سعرها محدّث.` : `أرخص بديل بسعر محدّث: <b>${esc(best.ar || best.en)}</b>، ${egp(best.per)} لل${unit}. ${p.name} بـ ${egp(b.per)} لل${unit}.`;
  const faq = [
    [`البدايل دي نفس مادة ${p.name}؟`, `أيوه. كل صنف في القايمة فيه ${esc(g.item.active_ingredient)} بنفس التركيز. الاسم والشركة والسعر هما اللي بيختلفوا.`],
    [`ليه المقارنة بسعر ال${unit} مش العلبة؟`, `لأن عدد ال${unit === 'قرص' ? 'أقراص' : 'وحدات'} بيختلف من علبة لعلبة. علبة سعرها أقل ممكن تطلع أغلى في ال${unit} الواحد.`],
    ['أقدر أبدّل من نفسي؟', 'لأ. اسأل الصيدلي أو الدكتور قبل أي تبديل، حتى لو المادة والتركيز نفسهم.'],
  ];
  const body = `<div class="wrap insights ma">
<p class="ma-crumb"><a href="/alternatives">البدايل</a> ‹ ${esc(p.name)}</p>
<h1>بدايل ${esc(p.name)} ${p.form} وأسعارها</h1>
<p class="ma-lead">${lead}</p>
<dl class="ma-facts"><div><dt>المادة الفعالة</dt><dd dir="ltr">${esc(g.item.active_ingredient)}</dd></div><div><dt>التركيز</dt><dd>${esc(p.strength)}</dd></div><div><dt>عدد البدايل</dt><dd>${total} عبوة، منها ${less} أرخص بسعر محدّث</dd></div><div><dt>تاريخ الأسعار</dt><dd>${day}</dd></div></dl>
<p class="ma-warn">${esc(p.note)} اسأل الصيدلي أو الدكتور قبل التبديل.</p>
<h2>من الأرخص للأغلى بسعر ال${unit}</h2><p>أسعار ${day}. النسبة بالمقارنة مع ${esc(p.name)}.</p>
<ul class="ma-list">${g.now.map((r) => row(r, b)).join('\n')}</ul>
${g.old.length ? `<h2>بدايل سعرها محتاج تأكيد</h2><p>نفس المادة والتركيز، بس السعر عندنا قديم، فمادخلتش في الترتيب.</p>${group(g.old)}` : ''}
${g.disp.length ? `<h2>أقراص بتدوب في المية</h2><p>نفس المادة والتركيز، بس شكل القرص مختلف. اسأل الصيدلي.</p>${group(g.disp)}` : ''}
<h2>أسئلة عن بدايل ${esc(p.name)}</h2>
${faq.map(([q, a]) => `<h3>${q}</h3><p>${a}</p>`).join('\n')}
<p class="ma-go"><a class="btn btn-solid" href="/calculator">احسب تكلفة روشتتك</a> <a href="/#${encodeURIComponent(b.slug)}">بيانات ${esc(p.name)}</a></p>
<p class="dg-note">الأسعار للمعرفة بس، وممكن تتغير. السعر الأكيد هو المطبوع على العلبة.</p>
</div>`;
  return mwPage({ path, nav: '/alternatives', body, title: `بديل ${p.name} (${p.en}): الأسعار من الأرخص | Medawix`,
    description: `${total} بديل لـ ${p.name} ${p.form} بنفس المادة والتركيز، مترتبين بسعر ال${unit}. ${best.base ? '' : `الأرخص بسعر محدّث ${best.ar || best.en}: ${egp(best.per)} لل${unit}. `}أسعار ${day}.`,
    styles: '<link rel="stylesheet" href="/insights.css">\n',
    jsonld: { '@context': 'https://schema.org', '@graph': [
      { '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'البدايل', item: MW + '/alternatives' }, { '@type': 'ListItem', position: 2, name: `بدايل ${p.name}`, item: MW + path }] },
      { '@type': 'ItemList', name: `بدايل ${p.name}`, numberOfItems: g.now.length, itemListElement: g.now.map((r, i) => ({ '@type': 'ListItem', position: i + 1, name: r.ar || r.en })) }] } });
}

// تبويب «البدايل»: فهرس الصفحات. الرئيسية بحث ولوجو بس (قرار الصيدلي 28/12)
export function altIndex() {
  const rows = altPages.map((p) => { const g = groupOf(p), best = g.now[0], n = g.now.length + g.old.length + g.disp.length - 1;
    return `<li>${g.base.img ? `<img src="${esc(g.base.img)}" alt="" width="60" height="60" loading="lazy" decoding="async">` : '<i class="ma-noimg" aria-hidden="true"></i>'}
<div class="ma-name"><a href="/alternatives/${p.slug}">بدايل ${esc(p.name)}</a><small dir="ltr">${esc(p.en)}</small></div>
<div class="ma-cost"><strong>${n}<small>بديل</small></strong><span>من ${egp(best.per)} لل${best.unit}</span></div></li>`; });
  return mwPage({ path: '/alternatives', title: 'بدايل الأدوية في مصر وأسعارها | Medawix ميداويكس',
    description: 'بدايل الأدوية بنفس المادة والتركيز والشكل، مترتبة من الأرخص بسعر القرص، وكل سعر بتاريخه.',
    styles: '<link rel="stylesheet" href="/insights.css">\n',
    body: `<div class="wrap insights ma"><h1>بدايل الأدوية وأسعارها</h1>
<p>كل صفحة فيها البدايل بنفس المادة والتركيز والشكل، من الأرخص للأغلى. اسأل الصيدلي أو الدكتور قبل التبديل.</p>
<ul class="ma-list">${rows.join('\n')}</ul>
<p>دوا تاني؟ <a href="/">ابحث عنه بالاسم</a> وهتلاقي بدايله.</p></div>` });
}
