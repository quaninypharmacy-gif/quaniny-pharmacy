// باقي أدوية السوق (المرحلة 2): بيتحمّل بعد أصناف كوانيني. مفيش صفحات منفصلة ليهم. السلة شغالة بقرار الصيدلي 23/12/2026.
// صف: [اسم إنجليزي, عربي للبحث بس, المادة, السعر, عدد الوحدات, الوحدة, علامات (1 حساس · 2 بروشتة · 4 عناية), رقم المجموعة (-1 = مفيش بديل مؤكد), صفوف كوانيني فى data.json, الحالة لو مش متاح (1 غير متوفر · 2 لسه مانزلش · 3 ملغي · 4 مستورد غير مسجل)]
import { sorted } from '../../../lib/catalog/data.mjs';
import { MARKET, marketItems, oursFor, priceDate, source } from '../../../lib/catalog/market.mjs';

export const dynamic = 'force-static';
export function GET() {
  if (!MARKET) return new Response('Not found', { status: 404 });
  const at = new Map(sorted.map((it, i) => [it.id, i])), keys = new Map();
  const rows = marketItems.map((m) => {
    if (m.key && !keys.has(m.key)) keys.set(m.key, keys.size);
    const row = [m.en, m.ar, m.ingredient, m.price, m.pack ? m.pack.n : 0, m.pack ? m.pack.unit : '', (m.sensitive ? 1 : 0) | (m.controlled ? 2 : 0) | (m.care ? 4 : 0), m.key ? keys.get(m.key) : -1, oursFor(m).map((it) => at.get(it.id))];
    if (m.status) row.push(m.status);
    return row;
  });
  return new Response(JSON.stringify({ date: priceDate, source, rows }), { headers: { 'content-type': 'application/json; charset=utf-8', 'x-robots-tag': 'noindex' } });
}
