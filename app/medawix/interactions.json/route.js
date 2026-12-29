import { readFileSync } from 'node:fs';
import { join } from 'node:path';
export const dynamic = 'force-static';
const data = JSON.parse(readFileSync(join(process.cwd(), 'data/medawix-interactions.json'), 'utf8'));
export const GET = () => Response.json(data, { headers: { 'x-robots-tag': 'noindex' } });
