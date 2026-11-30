// 🆕 30/11/2026 /guides — «مكتبة اسأل الصيدلي» (قرار الصيدلي 30/11): كل الأدلة (فيديو + شرح) متقسمة بالموضوع،
// تحت «اسأل الصيدلي» مش تبويب جديد فى القايمة. الأقسام وترتيبها من data/guides.json (topics)، وكل دليل بـ topic.
// دليل جديد بيظهر هنا لوحده أول ما يتعلّم reviewed — مفيش تعديل فى الصفحة دي.
import { guidesByTopic, guideVideos, isDraft, guides } from '../../lib/catalog/content.mjs';
import { page, htmlResponse, esc, breadcrumb, ORG, SITE, DISCLAIMER } from '../../lib/catalog/html.mjs';

export const dynamic = 'force-static';

const thumbOf = (g) => {
  const v = guideVideos(g.slug)[0];
  if (!v) return '';
  const src = v.thumb || `https://i.ytimg.com/vi/${v.id}/hqdefault.jpg`;
  return `<span class="lib-thumb"><img src="${esc(src)}" alt="" width="480" height="270" loading="lazy" decoding="async"><span class="lib-play" aria-hidden="true">▶</span></span>`;
};

export function GET() {
  if (!guides.length) return new Response('Not found', { status: 404 });
  const path = '/guides';
  const groups = guidesByTopic();
  const anyDraft = guides.some(isDraft);
  const body = `<div class="pagehead"><div class="wrap"><div class="page-emblem"><svg class="icon" aria-hidden="true"><use href="/assets/icons.svg#bottle"></use></svg></div>
<div class="eyebrow"><a href="/ask">اسأل الصيدلي</a> · المكتبة</div>
<h1>مكتبة اسأل الصيدلي</h1><p>فيديوهات قصيرة وشرح مكتوب من صيدلي كوانيني عن الأسئلة اللي بتتكرر على الكاونتر.</p></div></div>
${groups.length > 1 ? `<nav class="lib-topics wrap" aria-label="الأقسام">${groups.map((t) => `<a href="#${esc(t.id)}">${esc(t.name)}</a>`).join('')}</nav>` : ''}
${groups.map((t) => `<section id="${esc(t.id)}" class="lib-sec"><div class="wrap">
<h2>${esc(t.name)}</h2>${t.intro ? `<p class="muted">${esc(t.intro)}</p>` : ''}
<div class="lib-grid">${t.list.map((g) => `<a class="lib-card" href="/guides/${g.slug}">${thumbOf(g)}<span class="lib-body"><b>${esc(g.name)}</b>${g.lead ? `<span>${esc(g.lead)}</span>` : ''}${anyDraft && isDraft(g) ? '<em class="lib-draft">مسودة</em>' : ''}</span></a>`).join('')}</div>
</div></section>`).join('\n')}
<section><div class="wrap prose"><p class="learn-more">عندك سؤال مش هنا؟ <a href="/ask">اسأل الصيدلي</a> أو <a href="https://wa.me/201036181518" target="_blank" rel="noopener" dir="ltr">واتساب 01036181518</a></p>
<div class="disclaimer">${DISCLAIMER}</div></div></section>`;

  const list = {
    '@context': 'https://schema.org', '@type': 'CollectionPage', name: 'مكتبة اسأل الصيدلي', url: SITE + path, inLanguage: 'ar', publisher: ORG,
    hasPart: guides.filter((g) => !isDraft(g)).map((g) => ({ '@type': 'Article', headline: g.name, url: `${SITE}/guides/${g.slug}` })),
  };
  return htmlResponse(page({
    path, active: '/ask', title: 'مكتبة اسأل الصيدلي — فيديوهات وشرح من صيدلي كوانيني',
    description: 'فيديوهات قصيرة وشرح بالعامية من صيدلي كوانيني: العظام والمفاصل، الصداع، المعدة، أدوية البيت وغيرها — إمتى يكفي البيت وإمتى لازم دكتور.',
    robots: guides.some((g) => !isDraft(g)) ? 'index,follow' : 'noindex,nofollow', body,
    jsonld: [list, breadcrumb([['الرئيسية', '/'], ['اسأل الصيدلي', '/ask'], ['المكتبة', path]])],
  }));
}
