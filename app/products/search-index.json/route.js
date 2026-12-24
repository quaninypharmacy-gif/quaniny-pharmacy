// فهرس البحث: بيتحمّل لما الزبون يكتب فى خانة البحث بس (catalog.js) — مش مع أي صفحة.
// [slug, اسم عربي, اسم إنجليزي, مادة فعالة, سعر] — أقل حقول تكفي للبحث والعرض.
// 🆕 24/12/2026 بعد أصنافنا: أصناف السوق اللي ليها صفحة [.., 1 = مش من أصنافنا، عربي للبحث بس]. السعر 0 = قديم ومابيتعرضش.
import { sorted } from '../../../lib/catalog/data.mjs';
import { extras } from '../../../lib/catalog/extra.mjs';

export const dynamic = 'force-static';
export function GET() {
  const rows = sorted.map((it) => [it.slug, it.name_ar, it.name_en, it.active_ingredient, it.price]);
  for (const x of extras) rows.push([x.slug, x.name_ar, x.name, x.ingredient, x.old ? 0 : x.price, 1, x.find_ar]);
  return new Response(JSON.stringify(rows), { headers: { 'content-type': 'application/json; charset=utf-8' } });
}
