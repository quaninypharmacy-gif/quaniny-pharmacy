import { readFileSync } from 'node:fs';
import { archive, months } from '../../../../lib/medawix/insights.mjs';
import { htmlResponse } from '../../../../lib/medawix/html.mjs';
export const dynamic = 'force-static';
export const dynamicParams = false;
const data = () => JSON.parse(readFileSync('data/medawix-insights.json', 'utf8'));
export const generateStaticParams = () => months(data()).map((month) => ({ month }));
export async function GET(req, { params }) {
  const html = archive(data(), (await params).month);
  return html ? htmlResponse(html) : new Response('Not found', { status: 404 });
}
