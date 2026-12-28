import { altPage, altPages } from '../../../../lib/medawix/alternatives.mjs';
import { htmlResponse } from '../../../../lib/medawix/html.mjs';
export const dynamic = 'force-static';
export const dynamicParams = false;
export const generateStaticParams = () => altPages.map(({ slug }) => ({ slug }));
export async function GET(_, { params }) {
  const html = altPage((await params).slug);
  return html ? htmlResponse(html) : new Response('Not found', { status: 404 });
}
