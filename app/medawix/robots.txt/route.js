import { MW } from '../../../lib/medawix/html.mjs';
export const dynamic = 'force-static';
export const GET = () => new Response(`User-agent: *\nAllow: /\n\nSitemap: ${MW}/sitemap.xml\n`, { headers: { 'content-type': 'text/plain; charset=utf-8' } });
