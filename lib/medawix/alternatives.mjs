// 🆕 28/12/2026 صفحة بدايل لكل مجموعة (مادة + تركيز + شكل)، مش صفحة لكل صنف: quaniny للصنف وطلبه، وMedawix للمقارنة (قرار الصيدلي 28/12).
// الأرقام كلها من نفس بيانات الدليل وقت البناء، ومفيش سعر ولا اسم مكتوب بإيد هنا.
import conf from '../../data/medawix-alternatives.json' with { type: 'json' };
import packFile from '../../data/medawix-packs.json' with { type: 'json' };
import inter from '../../data/medawix-interaction-pages.json' with { type: 'json' };
import strips from '../../data/strips.json' with { type: 'json' };
import { identOf, items, meta } from '../catalog/data.mjs';
import { marketItems } from '../catalog/market.mjs';
import { moreDate, moreItems } from '../catalog/market-more.mjs';
import { imgBase, marketImg, ourImg } from '../catalog/guide-images.mjs';
import { niceName } from '../catalog/extra.mjs';
import { MW, esc, mwPage } from './html.mjs';
import { date } from './moves.mjs';

export const altPages = conf.pages;
export const altPaths = altPages.map((p) => `/alternatives/${p.slug}`);
const tidy = (en) => (/\b[A-Z]{5,}\b|^[a-z]/.test(en) ? niceName(en) : en); // «ITRAFUNGEX 100 mg 15 Cap» و«costareb» بكتابة موحدة
export const median = (a) => [...a].sort((x, y) => x - y)[a.length >> 1];
const num = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 });
export const egp = (n) => `${num.format(n)} جنيه`;
export const DISP = /\bdisp|\bodt\b|\boro|ذوب|ذائب|بتدوب|تتفتت/i; // أقراص بتدوب: نفس المادة والتركيز، بس مش نفس القرص
const marketSlug = (en) => 'x-' + en.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); // نفس رابط drug-guide.js

const brand = (en) => (en.toLowerCase().match(/[a-z]{3,}/) || [en])[0]; // نفس الاسم = عبوة تانية من نفس الدوا، مش بديل
export const NOTE = { a: 'ده مضاد حيوي، ومايتاخدش من غير دكتور. ', c: 'لو ده علاج مستمر، ماتغيّرش النوع من غير ما تسأل الدكتور. ', b: 'ده دوا سيولة، ومايتبدّلش من غير الدكتور. ', d: 'ده دوا بروشتة، ومايتاخدش من غير دكتور. ' };
export const FORM = { tab: 'أقراص', 'tab-er': 'أقراص ممتدة المفعول', cap: 'كبسول', sachet: 'أكياس', cream: 'كريم', oint: 'مرهم', supp: 'لبوس', 'vaginal-supp': 'لبوس مهبلي', 'eye-oint': 'مرهم للعين', 'eye-drops': 'قطرة للعين', 'nasal-drops': 'نقط للأنف', 'topical-sol': 'محلول', 'oral-liquid': 'شراب معلق' };
// اسم الصفحة: «فيوسيدين كريم» و«فيوسيدين مرهم» صفحتين، فالشكل جزء من الاسم في غير الأقراص والكبسول
const label = (p, form) => (!form || /أقراص|كبسول/.test(form) || p.name.includes('شراب') ? p.name : `${p.name} ${form}`);
export const lil = (u) => 'لل' + (u.startsWith('ل') ? u.slice(1) : u); // للبوسة
const UNIT = { 'جم': 'جرام', 'مل': 'مللي' };

// 3 أقسام: سعر محدّث (بيترتب ويتقارن) · سعر قديم · شكل مختلف. سعر قديم أقل من 60% من وسط المحدّث مابيتعرضش (نفس قاعدة market-more)، ولا سعر قديم مانعرفش عدد أقراصه
export function groupOf(p) {
  const base = items.find((it) => it.id === p.id), id = base && identOf(base);
  if (!base || !id.key || !id.unitPrice) throw new Error('medawix-alternatives: ' + p.slug);
  const rows = items.filter((it) => (identOf(it).key === id.key || identOf(it).displayOnlyKey === id.key) && !conf.skip.includes(it.id)).map((it) => { const d = identOf(it), s = strips.strips[it.id] || 0;
    return { id: it.id, slug: it.slug, ar: it.id === base.id && p.name ? `${p.name} ${d.pack.n} ${UNIT[d.pack.unit] || d.pack.unit}` : it.name_ar, en: tidy(it.name_en), price: it.price, n: d.pack?.n || 0, unit: d.pack?.unit || '', per: d.unitPrice || 0, date: meta.price_updated_at, img: ourImg(it) || '', disp: !!d.displayOnlyKey || DISP.test(it.name_en + ' ' + it.name_ar + ' ' + it.form), strip: s > 1 && d.pack && d.pack.n % s === 0 ? it.price / s : 0, base: it.id === base.id }; });
  for (const m of [...marketItems, ...moreItems]) {
    if (m.key !== id.key || m.status) continue;
    if (rows.some((r) => r.id && brand(r.en) === brand(m.en || '') && r.n === m.pack?.n)) continue; // نفس العلبة موجودة بسعر أحدث
    const c = m.code ? 0 : marketImg(m.en);
    rows.push({ slug: m.code ? 's-' + m.code : marketSlug(m.en), ar: m.code ? m.ar : '', en: niceName(m.en || m.ar), price: m.old ? 0 : m.price, n: m.pack?.n || 0, unit: m.pack?.unit || '', per: m.old ? 0 : m.unitPrice || 0, date: m.date || moreDate, code: m.code || 0, img: c ? imgBase[0] + c + imgBase[1] : '', strip: 0, disp: DISP.test((m.en || '') + ' ' + (m.ar || '')) });
  }
  for (const r of rows) { r.same = brand(r.en) === brand(base.name_en); r.unit = UNIT[r.unit] || r.unit; }
  const fresh = rows.filter((r) => !r.code && r.date >= meta.price_updated_at && r.per && !r.disp), ref = median(fresh.map((r) => r.per));
  const now = fresh.filter((r) => r.per >= 0.6 * ref || r.base || conf.ok.includes(r.id)).sort((a, b) => a.per - b.per || a.en.localeCompare(b.en));
  const mid = median(now.map((r) => r.per)), others = rows.filter((r) => !now.includes(r)).map((r) => ((!r.per && !r.id) || (r.per && r.per < 0.6 * mid && !conf.ok.includes(r.id)) ? { ...r, price: 0, per: 0 } : r));
  const byPer = (a, b) => (a.per || Infinity) - (b.per || Infinity) || a.en.localeCompare(b.en);
  return { base: now.find((r) => r.base), item: base, now, old: others.filter((r) => !r.disp).sort(byPer), disp: others.filter((r) => r.disp).sort(byPer) };
}
const diff = (r, b) => { if (r.base) return '<span class="ma-tag ma-me">المرجع</span>'; if (r.same) return '<span class="ma-tag">نفس الدوا، عبوة تانية</span>'; const p = Math.round((1 - r.per / b.per) * 100);
  return p >= 2 ? `<span class="ma-tag ma-less">أرخص ${p}%</span>` : p <= -2 ? `<span class="ma-tag ma-more">أغلى ${-p}%</span>` : '<span class="ma-tag">نفس السعر تقريبًا</span>'; };
// 31/12/2026 صفحة لكل عبوة (قرار الصيدلي 31/12، وبيلغي «مش صفحة لكل صنف» بتاعة 28/12). الصنف اللي ليه صفحة بنوديله، والباقي على الدليل زي الأول.
const packSet = new Set(packFile.batches.flatMap((b) => b.slugs)), altOf = new Map(conf.pages.map((p) => [items.find((x) => x.id === p.id)?.slug, p.slug]));
export const hrefOf = (slug) => (altOf.has(slug) ? `/alternatives/${altOf.get(slug)}` : packSet.has(slug) ? `/alternatives/${slug}` : `/#${encodeURIComponent(slug)}`);
export const row = (r, b) => `<li${r.base ? ' class="ma-base"' : ''}>${r.img ? `<img src="${esc(r.img)}" alt="علبة ${esc(r.ar || r.en)}" width="60" height="60" loading="lazy" decoding="async">` : '<i class="ma-noimg" aria-hidden="true"></i>'}
<div class="ma-name"><a href="${r.base ? `/#${encodeURIComponent(r.slug)}` : hrefOf(r.slug)}"${r.ar ? '' : ' dir="ltr"'}>${esc(r.ar || r.en)}</a>${r.ar ? `<small dir="ltr">${esc(r.en)}</small>` : ''}${b ? diff(r, b) : ''}</div>
<div class="ma-cost">${r.per ? `<strong>${egp(r.per)}<small>${lil(r.unit)}</small></strong>` : ''}<span>${r.price ? `العلبة ${egp(r.price)}` : 'السعر مش مؤكد'}${r.strip ? ` · الشريط ${egp(r.strip)}` : ''}</span>${b || !r.date || !r.price ? '' : `<span>سعر ${date(r.date)}</span>`}</div></li>`;

// اللي سعره مش معروض: أسماء بلينكات فى سطر واحد، بدل كارت فاضي لكل واحد
export const fold = (n, title, text, html) => `<details class="ma-fold"${n > 4 ? '' : ' open'}><summary><h2>${title} (${n})</h2></summary><p>${text}</p>${html}</details>`;
export const group = (list) => { const no = list.filter((r) => !r.price), yes = list.filter((r) => r.price);
  return (yes.length ? `<ul class="ma-list ma-old">${yes.map((r) => row(r)).join('\n')}</ul>` : '') +
    (no.length ? `<p class="ma-more-names">من غير سعر مؤكد: ${no.map((r) => `<a href="/#${encodeURIComponent(r.slug)}" dir="ltr">${esc(r.en)}</a>`).join(' ')}</p>` : ''); };

// 31/12/2026 روابط بين الصفحات اللي فيها نفس المادة: الزائر بيكمّل، وجوجل بيوصل للصفحة من غير الفهرس. اتحسبت من المادة، مش مكتوبة بإيد.
const SAME = { 'acetylsalicylic acid': 'aspirin', torasemide: 'torsemide', 'diclofenac potassium': 'diclofenac' }; // اسم الكتالوج ← اسم صفحة التداخلات
export const partsOf = (p) => (identOf(items.find((x) => x.id === p.id)).key || '').split('|')[0].split('+').map((k) => SAME[k] || k);
export function relatedOf(p) {
  const mine = partsOf(p);
  return { alts: altPages.filter((x) => x !== p && partsOf(x).some((k) => mine.includes(k))).slice(0, 6), inters: inter.pages.filter((x) => mine.includes(x.key)) };
}
const related = (p) => { const { alts, inters } = relatedOf(p), links = [...inters.map((x) => [`/interactions/${x.slug}`, `تداخلات ${x.ar} مع الأدوية`]), ...alts.map((x) => [`/alternatives/${x.slug}`, `بدايل ${x.name}`])];
  return links.length ? `<h2>صفحات ليها علاقة</h2>\n<ul>${links.map(([h, t]) => `<li><a href="${h}">${esc(t)}</a></li>`).join('')}</ul>\n` : ''; };

export function altPage(slug) {
  const p = altPages.find((x) => x.slug === slug); if (!p) return null;
  const g = groupOf(p), b = g.base, alts = g.now.filter((r) => !r.same), best = alts[0], path = `/alternatives/${p.slug}`, day = date(meta.price_updated_at);
  const less = alts.filter((r) => r.per < b.per * 0.98).length, total = [...g.now, ...g.old, ...g.disp].filter((r) => !r.same).length, unit = b.unit, form = FORM[identOf(g.item).form] || '', name = label(p, form), full = name !== p.name || p.name.includes('شراب') ? name : `${name} ${form}`;
  const tie = alts.filter((r) => r !== best && r.per <= best.per * 1.005).length, strength = p.strength || p.en.replace(/^\D+/, ''), note = NOTE[p.note] || '', solid = /قرص|كبسولة|كيس|لبوسة/.test(unit);
  const priced = `${esc(p.name)} بـ ${egp(b.per)} ${lil(unit)} (العلبة ${egp(b.price)})`;
  const lead = less ? `أرخص بديل بسعر محدّث: <b>${esc(best.ar || best.en)}</b>${tie ? ` (و${tie} غيره بنفس السعر)` : ''}، ${egp(best.per)} ${lil(unit)}. ${priced}.` : `${priced}، ومفيش بديل أرخص منه بسعر محدّث.`;
  const faq = [
    [`البدايل دي نفس مادة ${esc(p.name)}؟`, `أيوه. كل صنف في القايمة فيه <bdi>${esc(g.item.active_ingredient)}</bdi> بنفس التركيز. الاسم والشركة والسعر هما اللي بيختلفوا.`],
    [`ليه المقارنة بسعر ال${unit} مش العلبة؟`, `لأن ${solid ? 'العدد' : 'الحجم'} بيختلف من علبة لعلبة. علبة سعرها أقل ممكن تطلع أغلى في ال${unit} الواحد.`],
    ['أقدر أبدّل من نفسي؟', 'لأ. اسأل الصيدلي أو الدكتور قبل أي تبديل، حتى لو المادة والتركيز نفسهم.'],
  ];
  const body = `<div class="wrap insights ma">
<p class="ma-crumb"><a href="/alternatives">البدايل</a> ‹ ${esc(name)}</p>
<h1>بدايل ${esc(full)} وأسعارها</h1>
<p class="ma-lead">${lead}</p>
<dl class="ma-facts"><div><dt>المادة الفعالة</dt><dd dir="ltr">${esc(g.item.active_ingredient)}</dd></div>${strength ? `<div><dt>التركيز</dt><dd${p.strength ? '' : ' dir="ltr"'}>${esc(strength)}</dd></div>` : ''}<div><dt>عدد البدايل</dt><dd>${total} عبوة${less ? `، منها ${less} أرخص بسعر محدّث` : ''}</dd></div><div><dt>تاريخ الأسعار</dt><dd>${day}</dd></div></dl>
<p class="ma-warn">${note}اسأل الصيدلي أو الدكتور قبل التبديل.</p>
<h2>من الأرخص للأغلى بسعر ال${unit}</h2><p>أسعار ${day}. النسبة بالمقارنة مع ${esc(p.name)}.</p>
<ul class="ma-list">${g.now.map((r) => row(r, b)).join('\n')}</ul>
${g.old.length ? fold(g.old.length, 'بدايل سعرها محتاج تأكيد', 'نفس المادة والتركيز، بس السعر تقريبي أو قديم أو عدد العبوة مش مكتوب، فمادخلتش في الترتيب.', group(g.old)) : ''}
${g.disp.length ? fold(g.disp.length, 'شكل بيدوب', 'نفس المادة والتركيز، بس بيدوب في الفم أو المية، فالشكل مختلف. اسأل الصيدلي.', group(g.disp)) : ''}
<h2>أسئلة عن بدايل ${esc(p.name)}</h2>
${faq.map(([q, a]) => `<h3>${q}</h3><p>${a}</p>`).join('\n')}
${related(p)}<p class="ma-go"><a class="btn btn-solid" href="/calculator">احسب تكلفة روشتتك</a> <a href="/#${encodeURIComponent(b.slug)}">بيانات ${esc(p.name)}</a></p>
<p class="dg-note">الأسعار للمعرفة بس، وممكن تتغير. السعر الأكيد هو المطبوع على العلبة.</p>
</div>`;
  return mwPage({ path, nav: '/alternatives', body, title: `بديل ${name} (${p.en}) وسعره في مصر | Medawix`,
    description: `${total} بديل لـ ${full} بنفس المادة والتركيز، مترتبين بسعر ال${unit}. ${less ? `الأرخص بسعر محدّث ${best.ar || best.en}: ${egp(best.per)} ${lil(unit)}. ` : ''}أسعار ${day}.`,
    styles: '<link rel="stylesheet" href="/insights.css">\n',
    jsonld: { '@context': 'https://schema.org', '@graph': [
      { '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'البدايل', item: MW + '/alternatives' }, { '@type': 'ListItem', position: 2, name: `بدايل ${p.name}`, item: MW + path }] },
      { '@type': 'MedicalWebPage', name: `بدايل ${full} وأسعارها`, url: MW + path, inLanguage: 'ar-EG', dateModified: meta.price_updated_at, about: { '@type': 'Drug', name: p.en, activeIngredient: g.item.active_ingredient } },
      { '@type': 'ItemList', name: `بدايل ${p.name}`, numberOfItems: g.now.length, itemListElement: g.now.map((r, i) => ({ '@type': 'ListItem', position: i + 1, name: r.ar || r.en })) }] } });
}

// تبويب «البدايل»: فهرس الصفحات. الرئيسية بحث ولوجو بس (قرار الصيدلي 28/12)
export function altIndex(more = '') {
  const rows = [...altPages].sort((a, b) => a.name.localeCompare(b.name, 'ar')).map((p) => { const g = groupOf(p), best = g.now[0], n = [...g.now, ...g.old, ...g.disp].filter((r) => !r.same).length;
    return `<li>${g.base.img ? `<img src="${esc(g.base.img)}" alt="" width="60" height="60" loading="lazy" decoding="async">` : '<i class="ma-noimg" aria-hidden="true"></i>'}
<div class="ma-name"><a href="/alternatives/${p.slug}">بدايل ${esc(label(p, FORM[identOf(g.item).form]))}</a><small dir="ltr">${esc(p.en)} · ${esc(g.item.active_ingredient)}</small></div>
<div class="ma-cost"><strong>${n}<small>${n > 10 ? 'بديل' : 'بدايل'}</small></strong><span>من ${egp(best.per)} ${lil(best.unit)}</span></div></li>`; });
  return mwPage({ path: '/alternatives', title: 'بدايل الأدوية في مصر وأسعارها | Medawix ميداويكس',
    description: 'بدايل الأدوية بنفس المادة والتركيز والشكل، مترتبة من الأرخص بسعر القرص، وكل سعر بتاريخه.',
    styles: '<link rel="stylesheet" href="/insights.css">\n',
    body: `<div class="wrap insights ma"><h1>بدايل الأدوية وأسعارها</h1>
<p>كل صفحة فيها البدايل بنفس المادة والتركيز والشكل، من الأرخص للأغلى. اسأل الصيدلي أو الدكتور قبل التبديل.</p>
<div class="mi-tools"><input id="ma-q" type="search" autocomplete="off" placeholder="اكتب اسم الدوا أو المادة" aria-label="ابحث في صفحات البدايل"></div><p id="ma-none" role="status" hidden>مفيش صفحة بالاسم ده. <a href="/">ابحث عنه في الدليل</a>.</p>
<ul class="ma-list ma-idx">${rows.join('\n')}</ul>
${more}<p>دوا تاني؟ <a href="/">ابحث عنه بالاسم</a> وهتلاقي بدايله.</p></div>`, scripts: '<script src="/medawix-alts.js" defer></script>' });
}
