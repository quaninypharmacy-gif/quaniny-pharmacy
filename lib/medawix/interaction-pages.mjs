// 🆕 29/12/2026 صفحات «تداخلات كذا»: للصيدلي، بكلام النشرات زي ما هو. السؤال بلغة المريض مكانه دليل على موقع الصيدلية، مش هنا.
// صفحة للمادة مش للصنف، ومفيش درجة خطورة ولا نصيحة ولا «آمن» من عندنا. البيانات: tools/medawix-interaction-pages.mjs
import conf from '../../data/medawix-interaction-pages.json' with { type: 'json' };
import file from '../../data/medawix-interaction-quotes.json' with { type: 'json' };
import D from '../../data/medawix-interactions.json' with { type: 'json' };
import W from '../../data/medawix-pregnancy.json' with { type: 'json' };
import { identOf, items } from '../catalog/data.mjs';
import { altPages } from './alternatives.mjs';
import { MW, esc, mwPage } from './html.mjs';

export const interPages = conf.pages;
export const interPaths = interPages.map((p) => `/interactions/${p.slug}`);
const GROUPS = conf.groups.map(([name, l]) => [name, l.split(' ').map((k) => k.replace('_', ' '))]);
const cap = (k) => k.replace(/\b[a-z]/g, (c) => c.toUpperCase()), when = (d) => `${d.slice(4, 6)}/${d.slice(0, 4)}`;
const leaflet = (k, id) => `https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=${encodeURIComponent(id || D.labels[k][1])}`;
const only = (it, k) => { const a = (it.active_ingredient || '').toLowerCase(); return !/[+/,]/.test(a) && [k, ...(D.names[k] || [])].some((n) => (a + ' ').startsWith(n + ' ')); };
const brandWord = (ar) => (ar.match(/^[^\d(]+/) || [ar])[0].trim();
// الاسم المشهور جنب المادة = اسم صفحة البدايل بتاعتها، ولو مفيش صفحة مابنخمنش
const known = new Map(); for (const p of altPages) { const it = items.find((x) => x.id === p.id), k = it && D.keys.find((x) => only(it, x)); if (k && !known.has(k)) known.set(k, brandWord(p.name)); }
for (const p of interPages) known.set(p.key, p.brand);
const label = (k) => `<span class="mi-drug"><bdi>${esc(cap(k))}</bdi>${known.has(k) ? ` <small>${esc(known.get(k))}</small>` : ''}</span>`;

export function interOf(p) {
  const list = file.quotes[p.key], all = new Set(list.flatMap((q) => q.with));
  const groups = GROUPS.map(([name, keys]) => {
    const cards = []; // كل مادة مرة واحدة، والمواد اللي ليها نفس الجمل بالظبط فى كارت واحد
    for (const k of keys) if (all.has(k)) { const qs = list.filter((q) => q.with.includes(k)), id = qs.map((q) => list.indexOf(q)).join(); const same = cards.find((c) => c.id === id); if (same) same.with.push(k); else cards.push({ id, with: [k], qs }); }
    return { name, cards, n: cards.reduce((s, c) => s + c.with.length, 0) };
  }).filter((g) => g.n);
  const brands = new Map(); for (const it of items) if (only(it, p.key)) { const w = brandWord(it.name_ar).split(' ')[0]; if (!brands.has(w)) brands.set(w, it); }
  return { n: all.size, groups, brands: [...brands].slice(0, 12), alt: altPages.find((a) => { const it = items.find((x) => x.id === a.id); return it && only(it, p.key); }) };
}
const quote = (from, q, title, d, id) => `<blockquote class="mi-q" dir="ltr" lang="en">${title ? `<b>${esc(title)}</b> ` : ''}${esc(q)}</blockquote><p class="mi-src">من نشرة <bdi>${esc(cap(from))}</bdi>، إصدار ${when(d)}. <a href="${esc(leaflet(from, id))}" rel="noopener nofollow" target="_blank">النشرة</a></p>`;

export function interPage(slug) {
  const p = interPages.find((x) => x.slug === slug); if (!p) return null;
  const g = interOf(p), path = `/interactions/${p.slug}`, en = cap(p.key), w = W.items[p.key], total = D.keys.length - 1;
  const top = g.groups.map((x) => x.name);
  const who = [['p', 'الحمل'], ['l', 'الرضاعة']].filter(([k]) => w?.[k]).map(([k, h]) => `<h3>${h}</h3>${quote(p.key, w[k].q, '', w.d, w.id)}${w.inj ? '<p class="mi-src">النص ده من نشرة الحقن.</p>' : ''}`).join('\n');
  const body = `<div class="wrap insights ma mi">
<p class="ma-crumb"><a href="/interactions">التداخلات</a> ‹ ${esc(p.ar)}</p>
<h1>تداخلات ${esc(p.ar)} (${esc(p.brand)}) مع الأدوية</h1>
<p class="ma-lead">نشرات FDA الرسمية ذاكرة تداخل بين <bdi>${esc(en)}</bdi> و<b>${g.n} مادة</b> من ${total} راجعناهم. تحت كل مادة كلام النشرة زي ما هو، بتاريخها ولينكها.</p>
<p class="ma-warn">للصيدلي والدكتور. ماتوقفش دوا ولا تبدّله من نفسك. مادة مش موجودة هنا مش معناها إنها مناسبة معاه.</p>
<nav class="mi-toc" aria-label="أقسام الصفحة">${g.groups.map((x, i) => `<a href="#g${i + 1}">${esc(x.name)} (${x.n})</a>`).join(' ')}${who ? ' <a href="#who">الحمل والرضاعة</a>' : ''}</nav>
${g.brands.length ? `<h2>أسماء ${esc(p.ar)} في مصر</h2><p class="mi-brands">${g.brands.map(([b, it]) => `<a href="/#${encodeURIComponent(it.slug)}">${esc(b)}</a>`).join(' ')}</p>` : ''}
${g.groups.map((x, i) => `<section id="g${i + 1}"><h2>${esc(p.ar)} مع ${esc(x.name)}</h2>
${x.cards.map((c) => `<article class="mi-card"><h3>${c.with.map(label).join(' ')}</h3>${c.qs.map((q) => quote(q.from, q.q, q.title, D.labels[q.from][0])).join('\n')}</article>`).join('\n')}</section>`).join('\n')}
${who ? `<section id="who"><h2>${esc(p.ar)} في الحمل والرضاعة</h2><article class="mi-card">${who}</article></section>` : ''}
<p class="ma-go"><a class="btn btn-solid" href="/calculator">افحص روشتة كاملة</a>${g.alt ? ` <a href="/alternatives/${g.alt.slug}">بدايل ${esc(g.alt.name)} وأسعارها</a>` : ''}</p>
<p class="dg-note">المصدر: نشرات FDA الأمريكية (openFDA). النشرة المصرية ممكن تختلف. الكلام للمراجعة بس، والقرار للصيدلي أو الدكتور.</p>
</div>`;
  return mwPage({ path, nav: '/interactions', body, title: `تداخلات ${p.ar} (${p.brand}) مع الأدوية | Medawix`,
    description: `تداخلات ${p.ar} (${en}) مع ${g.n} مادة من نشرات FDA: ${top.slice(0, 4).join('، ')}. كل تداخل بكلام النشرة وتاريخها.`,
    styles: '<link rel="stylesheet" href="/insights.css">\n',
    jsonld: { '@context': 'https://schema.org', '@graph': [
      { '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'التداخلات', item: MW + '/interactions' }, { '@type': 'ListItem', position: 2, name: `تداخلات ${p.ar}`, item: MW + path }] },
      { '@type': 'MedicalWebPage', name: `تداخلات ${p.ar} مع الأدوية`, url: MW + path, inLanguage: 'ar', about: { '@type': 'Drug', name: en, nonProprietaryName: en }, audience: { '@type': 'MedicalAudience', audienceType: 'Pharmacist' }, citation: 'openFDA drug labels' }] } });
}
export function interIndex() {
  const rows = [...interPages].sort((a, b) => a.ar.localeCompare(b.ar, 'ar')).map((p) => { const g = interOf(p); return `<li class="mi-row"><div class="ma-name"><a href="/interactions/${p.slug}">تداخلات ${esc(p.ar)}</a><small><bdi>${esc(cap(p.key))}</bdi> · ${esc(p.brand)}</small></div><div class="ma-cost"><strong>${g.n}<small>مادة</small></strong></div></li>`; });
  return mwPage({ path: '/interactions', title: 'تداخلات الأدوية من النشرات الرسمية | Medawix ميداويكس',
    description: 'تداخلات الأدوية لكل مادة فعالة بكلام نشرات FDA وتاريخها، مع الأسماء التجارية في مصر، وفحص روشتة كاملة مجانًا.',
    styles: '<link rel="stylesheet" href="/insights.css">\n',
    body: `<div class="wrap insights ma mi"><h1>تداخلات الأدوية</h1>
<p>كل صفحة فيها تداخلات مادة واحدة بكلام النشرة الرسمية. عندك روشتة كاملة؟ حطها في «روشتتي» وافحصها مرة واحدة.</p>
<p class="ma-go"><a class="btn btn-solid" href="/calculator">افحص روشتة كاملة</a></p>
<ul class="ma-list ma-idx">${rows.join('\n')}</ul></div>` });
}
