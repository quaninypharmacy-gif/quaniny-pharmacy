import { interPage, interPages } from '../../../../lib/medawix/interaction-pages.mjs';
import { htmlResponse } from '../../../../lib/medawix/html.mjs';
export const dynamic = 'force-static';
export const dynamicParams = false;
export const generateStaticParams = () => interPages.map(({ slug }) => ({ slug }));
export async function GET(_, { params }) {
  const html = interPage((await params).slug);
  return html ? htmlResponse(html) : new Response('Not found', { status: 404 });
}
