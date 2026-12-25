import { readFileSync } from 'node:fs';
import { arrivals } from '../../../lib/medawix/moves.mjs';
import { htmlResponse } from '../../../lib/medawix/html.mjs';
export const dynamic = 'force-static';
export function GET() {
  return htmlResponse(arrivals(JSON.parse(readFileSync('data/medawix-market.json', 'utf8'))));
}
