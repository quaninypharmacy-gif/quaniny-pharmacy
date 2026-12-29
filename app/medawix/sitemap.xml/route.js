import { MW, mwPaths } from '../../../lib/medawix/html.mjs';
import { altPaths } from '../../../lib/medawix/alternatives.mjs';
import { interPaths } from '../../../lib/medawix/interaction-pages.mjs';
export const dynamic = 'force-static';
export const GET = () => new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${[...mwPaths, ...altPaths, ...interPaths].map((p) => `<url><loc>${MW}${p}</loc></url>`).join('\n')}\n</urlset>\n`, { headers: { 'content-type': 'application/xml; charset=utf-8' } });
