import { altPage, altPages } from '../../../../lib/medawix/alternatives.mjs';
import { ingredientPage, ingredientPages, packPage, packs } from '../../../../lib/medawix/packs.mjs';
import { htmlResponse } from '../../../../lib/medawix/html.mjs';
export const dynamic = 'force-static';
export const dynamicParams = false;
export const generateStaticParams = () => [...altPages, ...packs, ...ingredientPages].map(({ slug }) => ({ slug }));
export async function GET(_, { params }) {
  const { slug } = await params, html = altPage(slug) || packPage(slug) || ingredientPage(slug);
  return html ? htmlResponse(html) : new Response('Not found', { status: 404 });
}
