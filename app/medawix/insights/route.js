import { readFileSync } from 'node:fs';
import { insights } from '../../../lib/medawix/insights.mjs';
import { htmlResponse } from '../../../lib/medawix/html.mjs';
export const dynamic = 'force-static';
export function GET() {
  return htmlResponse(insights(JSON.parse(readFileSync('data/medawix-insights.json', 'utf8'))));
}
