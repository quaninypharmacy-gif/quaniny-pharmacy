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
const partners = Object.fromEntries(interPages.map((p) => [p.key, new Set(file.quotes[p.key].flatMap((q) => q[3])).size]));
// مادة ليها تداخل أو اتنين بس: الصفحة موجودة للي بيدوّر جوه الموقع، بس مابنقدمهاش لجوجل (محتوى رقيق بيضر باقي الصفحات)
export const thin = (p) => partners[p.key] < 3;
export const interPaths = interPages.filter((p) => !thin(p)).map((p) => `/interactions/${p.slug}`);
const GROUPS = conf.groups.map(([name, l]) => [name, l.split(' ').map((k) => k.replace('_', ' '))]);
const cap = (k) => k.replace(/\b[a-z]/g, (c) => c.toUpperCase()), when = (d) => `${d.slice(4, 6)}/${d.slice(0, 4)}`;
const leaflet = (k, id) => `https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=${encodeURIComponent(id || D.labels[k][1])}`;
const only = (it, k) => { const a = (it.active_ingredient || '').toLowerCase(); return !/[+/,]/.test(a) && [k, ...(D.names[k] || [])].some((n) => (a + ' ').startsWith(n + ' ')); };
const brandWord = (ar) => (ar.match(/^[^\d٠-٩(]+/) || [''])[0].trim();
const byKey = new Map(interPages.map((p) => [p.key, p]));
const label = (k) => { const p = byKey.get(k); return `<span class="mi-drug"><a href="/interactions/${p.slug}"><bdi>${esc(cap(k))}</bdi></a> <small>${esc(p.brand || p.ar)}</small></span>`; };
const count = (n) => (n === 1 ? 'مادة واحدة' : n === 2 ? 'مادتين' : n <= 10 ? `${n} مواد` : `${n} مادة`);
// أسماء زي «باي بروفينيد» و«لي فلوكس»: الكلمة الأولى القصيرة لوحدها مش اسم
const FORM = /^(?:ممتدة?|سريعة?|قابل|للمضغ|لمعلق|معلق|مغطى|مقاوم|فوار|شراب|جل|فيلم|شريحة|للحقن|إكس|اكس|إس|أس|اس|آر|سي|أو|او|تي|إم|مرة|أطفال|فورت)(?![\u0621-\u064a])/;
const brandOf = (ar) => { const w = ar.split(/[\s-]+/).filter(Boolean); return w[0] && w[0].length <= 4 && w[1] && !FORM.test(w[1]) && !/[\d٠-٩]/.test(w[1]) ? w[0] + ' ' + w[1] : w[0] || ''; };

const memo = new Map();
export const interOf = (p) => { if (!memo.has(p.key)) memo.set(p.key, build(p)); return memo.get(p.key); };
function build(p) {
  const list = file.quotes[p.key].map(([from, q, t, w]) => ({ from, q: file.texts[q], title: t < 0 ? '' : file.texts[t], with: w })), all = new Set(list.flatMap((q) => q.with));
  const groups = GROUPS.map(([name, keys]) => {
    const cards = []; // كل مادة مرة واحدة، والمواد اللي ليها نفس الجمل بالظبط فى كارت واحد
    for (const k of keys) if (all.has(k)) { const qs = list.filter((q) => q.with.includes(k)), id = qs.map((q) => list.indexOf(q)).join(); const same = cards.find((c) => c.id === id); if (same) same.with.push(k); else cards.push({ id, with: [k], qs }); }
    return { name, cards, n: cards.reduce((s, c) => s + c.with.length, 0) };
  }).filter((g) => g.n);
  const brands = new Map(); for (const it of items) if (only(it, p.key)) { const w = brandOf(brandWord(it.name_ar)), k = w.replace(/[أإآ]/g, 'ا'); if (w.length > 2 && !brands.has(k)) brands.set(k, [w, it]); }
  return { n: all.size, groups, brands: [...brands.values()].slice(0, 12), alt: altPages.find((a) => { const it = items.find((x) => x.id === a.id); return it && only(it, p.key); }) };
}
const quote = (from, q, title, d, id) => `<blockquote class="mi-q" dir="ltr" lang="en">${title ? `<b>${esc(title)}</b> ` : ''}${esc(q)}</blockquote><p class="mi-src">من نشرة <bdi>${esc(cap(from))}</bdi>، إصدار ${when(d)}. <a href="${esc(leaflet(from, id))}" rel="noopener nofollow" target="_blank">النشرة</a></p>`;

export function interPage(slug) {
  const p = interPages.find((x) => x.slug === slug); if (!p) return null;
  const g = interOf(p), path = `/interactions/${p.slug}`, en = cap(p.key), w = W.items[p.key], total = D.keys.length - 1, name = p.brand ? `${p.ar} (${p.brand})` : p.ar, us = (D.names[p.key] || [])[0];
  const top = g.groups.map((x) => x.name);
  const who = [['p', 'الحمل'], ['l', 'الرضاعة']].filter(([k]) => w?.[k]).map(([k, h]) => `<h3>${h}</h3>${quote(p.key, w[k].q, '', w.d, w.id)}${w.inj ? '<p class="mi-src">النص ده من نشرة الحقن.</p>' : ''}`).join('\n');
  const body = `<div class="wrap insights ma mi">
<p class="ma-crumb"><a href="/interactions">التداخلات</a> ‹ ${esc(p.ar)}</p>
<h1>تداخلات ${esc(name)} مع الأدوية</h1>
<p class="ma-lead">${g.n ? `نشرات FDA الرسمية ذاكرة تداخل بين <bdi>${esc(en)}</bdi> و<b>${count(g.n)}</b> من ${total} راجعناهم. تحت كل مادة كلام النشرة زي ما هو، بتاريخها ولينكها.` : `مالقيناش في النشرات اللي راجعناها تداخل بين <bdi>${esc(en)}</bdi> و${total} مادة تانية. ده مش معناه إنه مناسب معاهم.`}${us ? ` اسمه في النشرة الأمريكية ممكن يكون <bdi>${esc(cap(us))}</bdi>.` : ''}</p>
<p class="ma-warn">للصيدلي والدكتور. ماتوقفش دوا ولا تبدّله من نفسك. مادة مش موجودة هنا مش معناها إنها مناسبة معاه.</p>
<nav class="mi-toc" aria-label="أقسام الصفحة">${g.groups.map((x, i) => `<a href="#g${i + 1}">${esc(x.name)} (${x.n})</a>`).join(' ')}${who ? ' <a href="#who">الحمل والرضاعة</a>' : ''}</nav>
${g.brands.length ? `<h2>أسماء ${esc(p.ar)} في مصر</h2><p class="mi-brands">${g.brands.map(([b, it]) => `<a href="/#${encodeURIComponent(it.slug)}">${esc(b)}</a>`).join(' ')}</p>` : ''}
${g.groups.map((x, i) => `<section id="g${i + 1}"><h2>${esc(p.ar)} مع ${esc(x.name)}</h2>
${x.cards.map((c) => `<article class="mi-card"><h3>${c.with.map(label).join(' ')}</h3>${c.qs.map((q) => quote(q.from, q.q, q.title, D.labels[q.from][0])).join('\n')}</article>`).join('\n')}</section>`).join('\n')}
${who ? `<section id="who"><h2>${esc(p.ar)} في الحمل والرضاعة</h2><article class="mi-card">${who}</article></section>` : ''}
<p class="ma-go"><a class="btn btn-solid" href="/calculator">افحص روشتة كاملة</a>${g.alt ? ` <a href="/alternatives/${g.alt.slug}">بدايل ${esc(g.alt.name)} وأسعارها</a>` : ''}</p>
<p class="dg-note">المصدر: نشرات FDA الأمريكية (openFDA). النشرة المصرية ممكن تختلف. الكلام للمراجعة بس، والقرار للصيدلي أو الدكتور.</p>
</div>`;
  return mwPage({ path, nav: '/interactions', body, robots: thin(p) ? 'noindex,follow' : undefined, title: `تداخلات ${name} مع الأدوية | Medawix`,
    description: g.n ? `تداخلات ${p.ar} (${en}) مع ${count(g.n)} من نشرات FDA: ${top.slice(0, 4).join('، ')}. كل تداخل بكلام النشرة وتاريخها.` : `${p.ar} (${en}) في نشرات FDA: التداخلات والحمل والرضاعة بكلام النشرة وتاريخها.`,
    styles: '<link rel="stylesheet" href="/insights.css">\n',
    jsonld: { '@context': 'https://schema.org', '@graph': [
      { '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'التداخلات', item: MW + '/interactions' }, { '@type': 'ListItem', position: 2, name: `تداخلات ${p.ar}`, item: MW + path }] },
      { '@type': 'MedicalWebPage', name: `تداخلات ${p.ar} مع الأدوية`, url: MW + path, inLanguage: 'ar', about: { '@type': 'Drug', name: en, nonProprietaryName: en }, audience: { '@type': 'MedicalAudience', audienceType: 'Pharmacist' }, citation: 'openFDA drug labels' }] } });
}
export function interIndex() {
  const rows = [...interPages].sort((a, b) => a.ar.localeCompare(b.ar, 'ar')).map((p) => { const g = interOf(p); return `<li class="mi-row"><div class="ma-name"><a href="/interactions/${p.slug}">تداخلات ${esc(p.ar)}</a><small><bdi>${esc(cap(p.key))}</bdi>${p.brand ? ' · ' + esc(p.brand) : ''}</small></div><div class="ma-cost"><strong>${g.n ? count(g.n) : 'مالقيناش'}</strong></div></li>`; });
  return mwPage({ path: '/interactions', title: 'تداخلات الأدوية من النشرات الرسمية | Medawix ميداويكس',
    description: 'تداخلات الأدوية لكل مادة فعالة بكلام نشرات FDA وتاريخها، مع الأسماء التجارية في مصر، وفحص روشتة كاملة مجانًا.',
    styles: '<link rel="stylesheet" href="/insights.css">\n',
    body: `<div class="wrap insights ma mi"><h1>تداخلات الأدوية</h1>
<p>كل صفحة فيها تداخلات مادة واحدة بكلام النشرة الرسمية. عندك روشتة كاملة؟ حطها في «روشتتي» وافحصها مرة واحدة.</p>
<p class="ma-go"><a class="btn btn-solid" href="/calculator">افحص روشتة كاملة</a></p>
<div class="mi-tools"><input id="ma-q" type="search" autocomplete="off" placeholder="اكتب المادة أو الاسم المشهور" aria-label="ابحث في صفحات التداخلات"></div><p id="ma-none" role="status" hidden>مفيش صفحة بالاسم ده. لو اسم تجاري، <a href="/">ابحث عنه في الدليل</a> واعرف مادته.</p>
<ul class="ma-list ma-idx">${rows.join('\n')}</ul></div>`, scripts: '<script src="/medawix-alts.js" defer></script>' });
}
