// 🆕 24/12/2026 باقي أصناف السوق اللي لسه مالهاش صفحة: بيتحمّل بس لما البحث فى الأصناف اللي ليها صفحات مايلاقيش كفاية (catalog.js).
// صف: [اسم إنجليزي, عربي, مادة فعالة, سعر تقريبي (0 = مش معروف/قديم), علامات: 1 بروشتة · 2 العربي للبحث بس · الحالة × 4]
import { rest, niceName } from '../../../lib/catalog/extra.mjs';

export const dynamic = 'force-static';
export function GET() {
  const rows = rest.map((m) => [niceName(m.en), m.name_ar || m.find_ar || '', m.ingredient || '', m.old || m.status ? 0 : m.price || 0, (m.controlled ? 1 : 0) + (m.name_ar ? 0 : 2) + (m.status || 0) * 4]);
  return new Response(JSON.stringify(rows), { headers: { 'content-type': 'application/json; charset=utf-8' } });
}
