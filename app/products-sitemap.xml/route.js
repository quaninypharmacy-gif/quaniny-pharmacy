// /products-sitemap.xml — خريطة الأصناف لجوجل (🆕 10/11/2026، «اظهر كله لجوجل»). منفصلة عن /sitemap.xml
// (16 صفحة الموقع اللي متسجلة فى Search Console) ومتسجلة فى robots.txt. الحد 50 ألف رابط — إحنا ~4 آلاف.
import { items, ingredients } from '../../lib/catalog/data.mjs';
import { extras } from '../../lib/catalog/extra.mjs';
import { allPages } from '../../lib/catalog/listing.mjs';
import { SITE } from '../../lib/catalog/html.mjs';
import { guides, comparisons, isDraft } from '../../lib/catalog/content.mjs';

export const dynamic = 'force-static';
export function GET() {
  // Catalog export time is not the last significant change date of each URL.
  // Omit optional lastmod rather than publish an unverifiable timestamp.
  const urls = [
    ...Array.from({ length: allPages - 1 }, (_, i) => `/products/page/${i + 2}`),
    ...ingredients.map((g) => `/products/ingredient/${g.slug}`),
    ...items.map((it) => `/products/${it.slug}`),
    ...extras.map((it) => `/products/${it.slug}`), // 🆕 24/12/2026
    // 🆕 27/11/2026 الأدلة والمقارنات المراجَعة بس (المسودة noindex ومش فى الخريطة حتى فى المعاينة المحلية)
    ...(guides.some((g) => !isDraft(g)) ? ['/guides'] : []), // 🆕 30/11 المكتبة
    ...guides.filter((g) => !isDraft(g)).map((g) => `/guides/${g.slug}`),
    ...comparisons.filter((c) => !isDraft(c)).map((c) => `/compare/${c.slug}`),
  ];
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `<url><loc>${SITE}${u}</loc></url>`).join('\n')}\n</urlset>\n`;
  return new Response(xml, { headers: { 'content-type': 'application/xml; charset=utf-8' } });
}
