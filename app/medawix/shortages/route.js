import { readFileSync } from 'node:fs';
import { shortages } from '../../../lib/medawix/moves.mjs';
import { htmlResponse } from '../../../lib/medawix/html.mjs';
export const dynamic = 'force-static';
export function GET() {
  return htmlResponse(shortages(JSON.parse(readFileSync('data/medawix-market.json', 'utf8'))));
}
