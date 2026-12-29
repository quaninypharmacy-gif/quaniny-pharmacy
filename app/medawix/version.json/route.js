// 28/12/2026 بطاقة النسخة: ملف صغير بيقول للمتصفح فيه أسعار أو صفحات أحدث ولا لأ، من غير ما ينزّل كل حاجة.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { OFFLINE, versionOf } from '../../../lib/medawix/offline.mjs';
import { meta } from '../../../lib/catalog/data.mjs';
import { MARKET } from '../../../lib/catalog/market.mjs';
import { GET as home } from '../route.js';
import { GET as calculator } from '../calculator/route.js';
import { GET as notebook } from '../notebook/route.js';
import { GET as insights } from '../insights/route.js';
import { GET as shortages } from '../shortages/route.js';
import { GET as arrivals } from '../arrivals/route.js';
import { GET as favorites } from '../favorites/route.js';
import { GET as indicators } from '../indicators/route.js';
import { GET as alternatives } from '../alternatives/route.js';
import { GET as interactions } from '../interactions/route.js';
import { GET as about } from '../about/route.js';
import { GET as contact } from '../contact/route.js';
import { GET as privacy } from '../privacy/route.js';
import { GET as data } from '../data.json/route.js';
import { GET as market } from '../market.json/route.js';
import { GET as more } from '../market-more.json/route.js';
import { GET as compare } from '../compare.json/route.js';
import { GET as watch } from '../watch.json/route.js';
export const dynamic = 'force-static';
const PAGES = { '/': home, '/calculator': calculator, '/notebook': notebook, '/insights': insights, '/shortages': shortages, '/arrivals': arrivals,
  '/favorites': favorites, '/indicators': indicators, '/alternatives': alternatives, '/interactions': interactions, '/about': about, '/contact': contact, '/privacy': privacy };
const DATA = { data, ...(MARKET ? { market, 'market-more': more } : {}), compare, watch };
const all = async (o, key) => Object.fromEntries(await Promise.all(Object.entries(o).map(async ([k, get]) => [key(k), await (await get()).text()])));
export async function GET() {
  const body = OFFLINE ? versionOf({ date: meta.price_updated_at, pages: await all(PAGES, (k) => k), data: await all(DATA, (k) => `/medawix/${k}.json`),
    read: (p) => readFileSync(join(process.cwd(), 'public', p)) }) : { off: true };
  return Response.json(body, { headers: { 'x-robots-tag': 'noindex' } });
}
