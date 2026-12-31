import { readFileSync } from 'node:fs';
import { MW, mwPaths } from '../../../lib/medawix/html.mjs';
import { altPaths } from '../../../lib/medawix/alternatives.mjs';
import { packPaths } from '../../../lib/medawix/packs.mjs';
import { interPaths } from '../../../lib/medawix/interaction-pages.mjs';
import { observations } from '../../../lib/medawix/price-history.mjs';
import { meta } from '../../../lib/catalog/data.mjs';
export const dynamic = 'force-static';
// 31/12/2026 lastmod من تاريخ البيانات نفسها بس. صفحة مالهاش تاريخ معروف بتتساب من غيره: جوجل بيتجاهل lastmod لو طلع مش حقيقي.
export function GET() {
  const read = (n) => JSON.parse(readFileSync(`data/medawix-${n}.json`, 'utf8')), market = read('market').updated_at;
  const moved = observations(read('insights')).map((x) => x.updated).sort().pop();
  const day = { '/insights': moved, '/shortages': market, '/arrivals': market, '/alternatives': meta.price_updated_at, ...Object.fromEntries([...altPaths, ...packPaths].map((p) => [p, meta.price_updated_at])) };
  const url = (p) => `<url><loc>${MW}${p}</loc>${day[p] ? `<lastmod>${day[p]}</lastmod>` : ''}</url>`;
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${[...mwPaths, ...altPaths, ...packPaths, ...interPaths].map(url).join('\n')}\n</urlset>\n`, { headers: { 'content-type': 'application/xml; charset=utf-8' } });
}
