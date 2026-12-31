// 🆕 31/12/2026 صفحة سعر لكل عبوة من الكتالوج، على دفعات (قرار الصيدلي 31/12). القايمة مكتوبة فى data/medawix-packs.json (tools/medawix-packs.mjs)
// ومش بتتحسب وقت البناء، عشان رابط اتفهرس مايختفيش لما سعر يتغير. ومعاها صفحة لكل مادة، عشان كل عبوة يبقى ليها لينك من صفحة ثابتة.
import { readFileSync } from 'node:fs';
import conf from '../../data/medawix-alternatives.json' with { type: 'json' };
import file from '../../data/medawix-packs.json' with { type: 'json' };
import strips from '../../data/strips.json' with { type: 'json' };
import inter from '../../data/medawix-interaction-pages.json' with { type: 'json' };
import { alternativesOf, getItem, identOf, ingSlug, items, meta } from '../catalog/data.mjs';
import { ourImg } from '../catalog/guide-images.mjs';
import { DISP, FORM, NOTE, altPages, egp, fold, group, groupOf, hrefOf, lil, median, partsOf, row } from './alternatives.mjs';
import { MW, esc, mwPage } from './html.mjs';
import { date } from './moves.mjs';
import { observations } from './price-history.mjs';

const taken = new Set(altPages.map((p) => p.id)); // المرجع بتاع صفحة بدايل: صفحته هي صفحة البدايل
export const packs = file.batches.flatMap((b) => b.slugs).map(getItem).filter((it) => it && !taken.has(it.id));
// سعر أقل من 60% من وسط مجموعته ومش متأكد منه: نفس قاعدة صفحات البدايل، بيظهر الصنف من غير سعره ومابياخدش صفحة
export const unsure = new Set();
{ const by = new Map(), disp = (it) => DISP.test(`${it.name_en} ${it.name_ar} ${it.form}`);
  for (const it of items) { const d = identOf(it), k = d.key; if (k && d.unitPrice) { if (!by.has(k)) by.set(k, []); by.get(k).push([it, d.unitPrice]); } }
  for (const l of by.values()) { const f = l.filter(([it]) => !conf.skip.includes(it.id) && !disp(it)), ref = f.length ? median(f.map((x) => x[1])) : 0; for (const [it, u] of l) if (u < 0.6 * ref && !conf.ok.includes(it.id)) unsure.add(it.id); } }
const live = new Map(packs.map((it) => [it.slug, it]));
const read = (n) => JSON.parse(readFileSync(`data/medawix-${n}.json`, 'utf8'));
const moves = new Map(); for (const x of observations(read('insights'))) if (!moves.has(x.slug)) moves.set(x.slug, x);
const short = new Map(read('market').shortages.map((x) => [x.slug, x]));
const day = date(meta.price_updated_at);
// «cap|40000mcg» ← «كبسول 40 mg»
const headOf = (key) => { const [, form, st = ''] = key.split('|'), v = st.split('+').map((x) => x.replace(/^(\d+(?:\.\d+)?)mcg/, (_, n) => (+n >= 1000 ? +n / 1000 + ' mg' : n + ' mcg'))).filter((x) => x && x !== 'std').join(' + '); return [FORM[form] || '', v]; };
const ingKeyOf = (it) => partsOf({ id: it.id }).join('+');
const styles = '<link rel="stylesheet" href="/insights.css">\n';
const fact = (t, d, ltr) => (d ? `<div><dt>${t}</dt><dd${ltr ? ' dir="ltr"' : ''}>${d}</dd></div>` : '');
const list = (links) => `<ul>${links.map(([h, t]) => `<li><a href="${h}">${esc(t)}</a></li>`).join('')}</ul>\n`;

// صفحات المواد: لكل مادة ليها عبوة منشورة. الاسم العربي من صفحات التداخلات بس، والباقي بالإنجليزي زي الكتالوج
const byIng = new Map();
for (const it of items) { const k = !conf.skip.includes(it.id) && identOf(it).key && ingKeyOf(it); if (k) { if (!byIng.has(k)) byIng.set(k, []); byIng.get(k).push(it); } }
const need = new Set(packs.map(ingKeyOf).filter(Boolean));
export const ingredientPages = [...need].sort().map((k) => ({ key: k, slug: `${ingSlug(k)}-prices`, en: byIng.get(k)[0].active_ingredient, ar: inter.pages.find((p) => p.key === k)?.ar || '', items: byIng.get(k) }));
const ingAt = new Map(ingredientPages.map((p) => [p.key, p]));
const interOf = (k) => inter.pages.filter((p) => k.split('+').includes(p.key)).map((p) => [`/interactions/${p.slug}`, `تداخلات ${p.ar} مع الأدوية`]);
// ملاحظة المضاد الحيوي والعلاج المستمر من صفحات البدايل المراجعة، وباقي المواد من notes في ملف العبوات
const notes = new Map(altPages.filter((p) => p.note).map((p) => [ingKeyOf(p), p.note]));
export const noteOf = (k) => file.notes?.[k] || notes.get(k) || '';
const ingName = (p) => p.ar || p.en;

export function packPage(slug) {
  const it = live.get(slug); if (!it) return null;
  const d = identOf(it), path = `/alternatives/${slug}`, name = it.name_ar || it.name_en, img = ourImg(it), s = strips.strips[it.id] || 0;
  const unit = d.pack?.unit || '', U = { 'جم': 'جرام', 'مل': 'مللي' }[unit] || unit, strip = s > 1 && /^(قرص|كبسولة)$/.test(unit) && d.pack.n % s === 0 ? it.price / s : 0;
  const g = d.key && d.unitPrice ? groupOf({ id: it.id, slug }) : null, bad = new Set((it.alternative_exclude_ids || []).concat(items.filter((x) => x.alternative_exclude_ids?.includes(it.id)).map((x) => x.id)));
  const ok = (r) => !bad.has(r.id), now = g ? g.now.filter(ok) : [], old = g ? g.old.filter(ok) : [], disp = g ? g.disp.filter(ok) : [];
  const b = g?.base, others = now.filter((r) => !r.same), best = others[0], cheaper = best && best.per < b.per * 0.98;
  const k = d.key ? ingKeyOf(it) : '', ing = ingAt.get(k), main = altPages.find((p) => identOf(items.find((x) => x.id === p.id)).key === d.key);
  const move = moves.get(slug), miss = short.get(slug);
  const price = `العلبة بـ ${egp(it.price)}${d.unitPrice && d.pack.n > 1 ? `، يعني ${egp(d.unitPrice)} ${lil(U)}` : ''}${strip ? `، والشريط ${egp(strip)}` : ''}`;
  const links = [...(main ? [[`/alternatives/${main.slug}`, `بدايل ${main.name}`]] : []), ...(ing ? [[`/alternatives/${ing.slug}`, `أسعار كل أصناف ${ingName(ing)}`]] : []), ...interOf(k)];
  const body = `<div class="wrap insights ma">
<p class="ma-crumb"><a href="/alternatives">البدايل</a> ‹ ${ing ? `<a href="/alternatives/${ing.slug}">${esc(ingName(ing))}</a> ‹ ` : ''}${esc(name)}</p>
<h1>سعر ${esc(name)}${others.length ? ' وبدايله' : ''}</h1>
<p class="ma-lead">سعر ${esc(name)}: <b>${price}</b>. السعر بتاريخ ${day}.</p>
${img ? `<p class="mp-img"><img src="${esc(img)}" alt="علبة ${esc(name)}" width="180" height="180" decoding="async"></p>` : ''}
<dl class="ma-facts">${fact('الاسم بالإنجليزي', esc(it.name_en), 1)}${fact('المادة الفعالة', esc(it.active_ingredient), 1)}${fact('العبوة', d.pack && d.pack.n > 1 ? `<bdi>${d.pack.n}</bdi> ${esc(U)}` : '')}${fact('مصدر السعر', 'كتالوج صيدلية محلية')}</dl>
${move ? `<p>آخر تغيّر رصدناه عند موزّع: من ${egp(move.previous)} إلى ${egp(move.current)}، بين ${date(move.from)} و${date(move.day)}. <a href="/insights">قائمة الزيادات</a></p>\n` : ''}${miss ? `<p>صيدلية رصدت صعوبة في طلبه، وآخر تأكيد ${date(miss.checked)}. <a href="/shortages">نواقص السوق</a></p>\n` : ''}<p class="ma-warn">${d.sensitive ? 'الدوا ده فرق بسيط فيه بيأثر على العلاج. ماتغيّرش النوع من غير الدكتور، حتى لو المادة واحدة.' : (NOTE[noteOf(k)] || '') + 'اسأل الصيدلي أو الدكتور قبل التبديل.'}</p>
${others.length ? `<h2>بدايل ${esc(name)} من الأرخص للأغلى</h2><p>نفس المادة والتركيز والشكل، بسعر ال${U}. ${cheaper ? `الأرخص بسعر محدّث: ${esc(best.ar || best.en)}، ${egp(best.per)} ${lil(U)}.` : 'مفيش بديل أرخص منه بسعر محدّث.'}</p>
<ul class="ma-list">${now.map((r) => row(r, b)).join('\n')}</ul>` : ''}
${old.length ? fold(old.length, 'بدايل سعرها محتاج تأكيد', 'نفس المادة والتركيز، بس السعر تقريبي أو قديم أو عدد العبوة مش مكتوب، فمادخلتش في الترتيب.', group(old)) : ''}
${disp.length ? fold(disp.length, 'شكل بيدوب', 'نفس المادة والتركيز، بس بيدوب في الفم أو المية، فالشكل مختلف. اسأل الصيدلي.', group(disp)) : ''}
${links.length ? `<h2>صفحات ليها علاقة</h2>\n${list(links)}` : ''}<p class="ma-go"><a class="btn btn-solid" href="/#${encodeURIComponent(slug)}">ضيفه لحساب روشتتك</a></p>
<p class="dg-note">الأسعار للمعرفة بس، وممكن تتغير. السعر الأكيد هو المطبوع على العلبة. Medawix مابيبيعش أدوية.</p>
</div>`;
  const crumbs = [['البدايل', MW + '/alternatives'], ...(ing ? [[ingName(ing), `${MW}/alternatives/${ing.slug}`]] : []), [name, MW + path]];
  return mwPage({ path, nav: '/alternatives', body, styles, title: `سعر ${name}: ${egp(it.price)}${others.length ? '، وبدايله' : ''} (${it.name_en}) | Medawix`,
    description: `سعر ${name} في مصر ${egp(it.price)} بتاريخ ${day}.${d.unitPrice && d.pack.n > 1 ? ` سعر ال${U} ${egp(d.unitPrice)}.` : ''}${cheaper ? ` أرخص بديل بنفس المادة والتركيز: ${best.ar || best.en}، ${egp(best.per)} ${lil(U)}.` : ''}`,
    jsonld: { '@context': 'https://schema.org', '@graph': [
      { '@type': 'BreadcrumbList', itemListElement: crumbs.map(([n, u], i) => ({ '@type': 'ListItem', position: i + 1, name: n, item: u })) },
      // سعر الكتالوج المؤكد بس. مفيش availability: الموقع مابيبيعش ومايعرفش المخزون
      { '@type': 'Product', name, alternateName: it.name_en, url: MW + path, ...(img ? { image: img } : {}), offers: { '@type': 'Offer', price: it.price, priceCurrency: 'EGP', url: MW + path } }] } });
}

export function ingredientPage(slug) {
  const p = ingredientPages.find((x) => x.slug === slug); if (!p) return null;
  const path = `/alternatives/${slug}`, name = p.ar ? `${p.ar} (${p.en})` : p.en, by = new Map();
  for (const it of p.items) { const k = identOf(it).key; if (!by.has(k)) by.set(k, []); by.get(k).push(it); }
  const per = (it) => unsure.has(it.id) ? Infinity : identOf(it).unitPrice || Infinity, sections = [...by.values()].map((l) => l.sort((a, b) => per(a) - per(b) || a.price - b.price)).sort((a, b) => b.length - a.length || a[0].name_en.localeCompare(b[0].name_en));
  const line = (it) => { const d = identOf(it), U = { 'جم': 'جرام', 'مل': 'مللي' }[d.pack?.unit] || d.pack?.unit, img = ourImg(it);
    return `<li>${img ? `<img src="${esc(img)}" alt="علبة ${esc(it.name_ar || it.name_en)}" width="60" height="60" loading="lazy" decoding="async">` : '<i class="ma-noimg" aria-hidden="true"></i>'}
<div class="ma-name"><a href="${hrefOf(it.slug)}">${esc(it.name_ar || it.name_en)}</a><small dir="ltr">${esc(it.name_en)}</small></div>
<div class="ma-cost">${unsure.has(it.id) ? '<span>السعر محتاج تأكيد</span></div></li>' : `<strong>${egp(it.price)}</strong>${d.unitPrice && d.pack.n > 1 ? `<span>${egp(d.unitPrice)} ${lil(U)}</span>` : ''}</div></li>`}`; };
  const prices = p.items.filter((x) => !unsure.has(x.id)).map((x) => x.price), links = interOf(p.key);
  const body = `<div class="wrap insights ma"><p class="ma-crumb"><a href="/alternatives">البدايل</a> ‹ ${esc(ingName(p))}</p>
<h1>أسعار أدوية ${esc(name)} في مصر</h1>
<p class="ma-lead">${p.items.length} عبوة فيها <bdi>${esc(p.en)}</bdi>، من ${egp(Math.min(...prices))} لحد ${egp(Math.max(...prices))} للعبوة. أسعار ${day}.</p>
<p class="ma-warn">كل قسم فيه نفس التركيز والشكل. الأقسام المختلفة مش بديلة لبعض. ${NOTE[noteOf(p.key)] || ''}اسأل الصيدلي أو الدكتور قبل التبديل.</p>
${sections.map((l) => { const [f, v] = headOf(identOf(l[0]).key); return `<section><h2>${esc(ingName(p))} ${f}${v ? ` <bdi>${esc(v)}</bdi>` : ''}</h2><ul class="ma-list">${l.map(line).join('\n')}</ul></section>`; }).join('\n')}
${links.length ? `<h2>صفحات ليها علاقة</h2>\n${list(links)}` : ''}<p class="dg-note">الأسعار للمعرفة بس، وممكن تتغير. السعر الأكيد هو المطبوع على العلبة.</p></div>`;
  return mwPage({ path, nav: '/alternatives', body, styles, title: `أسعار ${name} في مصر | Medawix`, description: `أسعار ${p.items.length} عبوة فيها ${name} في مصر، مقسومة بالتركيز والشكل ومترتبة بسعر الوحدة. أسعار ${day}.`,
    jsonld: { '@context': 'https://schema.org', '@graph': [{ '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'البدايل', item: MW + '/alternatives' }, { '@type': 'ListItem', position: 2, name: ingName(p), item: MW + path }] }] } });
}
export const packPaths = [...packs, ...ingredientPages].map((p) => `/alternatives/${p.slug}`);
export const ingredientLinks = () => (ingredientPages.length ? `<h2>أسعار الأدوية بالمادة الفعالة</h2>\n<p class="ma-more-names">${ingredientPages.map((p) => `<a href="/alternatives/${p.slug}">${p.ar ? esc(p.ar) : `<bdi>${esc(p.en)}</bdi>`}</a>`).join(' ')}</p>\n` : '');
// الأغنى الأول: عدد الأسماء اللي ليها سعر مؤكد بنفس المادة والتركيز والشكل
const brand = (en) => (en.toLowerCase().match(/[a-z]{3,}/) || [en])[0];
export const richness = (it) => new Set(alternativesOf(it, 99).filter((a) => identOf(a).unitPrice && brand(a.name_en) !== brand(it.name_en)).map((a) => brand(a.name_en))).size;
