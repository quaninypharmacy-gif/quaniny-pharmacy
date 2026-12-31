// /products-sitemap.xml — خريطة الأصناف لجوجل (🆕 10/11/2026، «اظهر كله لجوجل»). منفصلة عن /sitemap.xml
// (16 صفحة الموقع اللي متسجلة فى Search Console) ومتسجلة فى robots.txt. الحد 50 ألف رابط — إحنا ~4 آلاف.
import { items, ingredients } from '../../lib/catalog/data.mjs';
import { extras } from '../../lib/catalog/extra.mjs';
import { changedOn } from '../../lib/catalog/dates.mjs';
import { SITE, esc } from '../../lib/catalog/html.mjs';
import { imgOf } from '../../lib/catalog/images.mjs';
import { quaniImg } from '../../lib/catalog/guide-images.mjs';
import { guides, comparisons, isDraft } from '../../lib/catalog/content.mjs';

export const dynamic = 'force-static';
export function GET() {
  // lastmod لأصنافنا بس، وبتاريخ آخر تغيير لبيانات الصنف نفسه (lib/catalog/dates.mjs). تاريخ التصدير العام مش بيتكتب (PR #49).
  const urls = [
    // 31/12/2026 صفحات /products/page/<n> بره الخريطة: جوجل بيوصلها من /products، والخريطة للأصناف نفسها
    ...ingredients.map((g) => `/products/ingredient/${g.slug}`),
    ...items.map((it) => `/products/${it.slug}`),
    ...extras.map((it) => `/products/${it.slug}`), // 🆕 24/12/2026
    // 🆕 27/11/2026 الأدلة والمقارنات المراجَعة بس (المسودة noindex ومش فى الخريطة حتى فى المعاينة المحلية)
    ...(guides.some((g) => !isDraft(g)) ? ['/guides'] : []), // 🆕 30/11 المكتبة
    ...guides.filter((g) => !isDraft(g)).map((g) => `/guides/${g.slug}`),
    ...comparisons.filter((c) => !isDraft(c)).map((c) => `/compare/${c.slug}`),
  ];
  // 31/12/2026 صورة كل صنف جنب رابطه (Google Images): الصور على دومين تاني، فالخريطة بتربطها بصفحتها.
  const pics = new Map([...items.map((it) => [`/products/${it.slug}`, imgOf(it)?.l]), ...extras.map((it) => [`/products/${it.slug}`, it.img && quaniImg(it.img)])]);
  const pic = (u) => (pics.get(u) ? `<image:image><image:loc>${esc(pics.get(u))}</image:loc></image:image>` : '');
  const days = new Map(items.map((it) => [`/products/${it.slug}`, changedOn(it)]));
  const mod = (u) => (days.get(u) ? `<lastmod>${days.get(u)}</lastmod>` : '');
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${urls.map((u) => `<url><loc>${SITE}${u}</loc>${mod(u)}${pic(u)}</url>`).join('\n')}\n</urlset>\n`;
  return new Response(xml, { headers: { 'content-type': 'application/xml; charset=utf-8' } });
}
