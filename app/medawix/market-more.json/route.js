// أصناف زيادة من قايمة موزع (23/12/2026)، بيتحمّل بعد market.json وبنفس أرقام المجموعات.
// صف: [عربي, إنجليزي, المادة, السعر (0 = سعر الموزع قديم ومش معروض), عدد الوحدات, الوحدة, علامات (1 حساس · 2 بروشتة · 4 مش دوا), المجموعة, صفوف كوانيني, كود ثابت، 1 لو ليه صورة باسم الكود، أو كود الصورة]
import { sorted, identOf } from '../../../lib/catalog/data.mjs';
import { MARKET, groupNo, oursFor } from '../../../lib/catalog/market.mjs';
import { imgBase, moreImg } from '../../../lib/catalog/guide-images.mjs';
import { sameItem } from '../../../lib/catalog/same-item.mjs';
import { moreFamily } from '../../../lib/catalog/family.mjs';
import { moreItems, moreDate } from '../../../lib/catalog/market-more.mjs';

export const dynamic = 'force-static';
export function GET() {
  if (!MARKET) return new Response('Not found', { status: 404 });
  const at = new Map(sorted.map((it, i) => [it.id, i])), keys = new Map(groupNo);
  const rows = moreItems.map((m) => {
    if (m.key && !keys.has(m.key)) keys.set(m.key, keys.size);
    return [m.ar, m.en, m.ingredient, m.old ? 0 : m.price, m.pack ? m.pack.n : 0, m.pack ? m.pack.unit : '', (m.sensitive ? 1 : 0) | (m.controlled ? 2 : 0) | (m.medicine ? 0 : 4), m.key ? keys.get(m.key) : -1, oursFor(m).map((it) => at.get(it.id)), m.code, moreImg(m.code)];
  });
  return new Response(JSON.stringify({ date: moreDate, img: imgBase, same: moreItems.flatMap((m, i) => { const it = sameItem(m.en, m.price, 0); return it ? [[i, at.get(it.id), identOf(it).key ? 0 : 1]] : []; }), rows, fam: moreFamily }), { headers: { 'content-type': 'application/json; charset=utf-8', 'x-robots-tag': 'noindex' } });
}
