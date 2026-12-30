// باقي أدوية السوق (المرحلة 2): بيتحمّل بعد أصناف كوانيني. مفيش صفحات منفصلة ليهم. السلة شغالة بقرار الصيدلي 23/12/2026.
// صف: [اسم إنجليزي, عربي للبحث بس, المادة, السعر, عدد الوحدات, الوحدة, علامات (1 حساس · 2 بروشتة · 4 عناية · 8 سعره بعيد فمابيتعرضش كبديل), رقم المجموعة (-1 = مفيش بديل مؤكد), صفوف كوانيني فى data.json, الحالة لو مش متاح (1 غير متوفر · 2 لسه مانزلش · 3 ملغي · 4 مستورد غير مسجل)، كود الصورة لو موجودة]
import { sorted, identOf } from '../../../lib/catalog/data.mjs';
import { imgBase, marketImg } from '../../../lib/catalog/guide-images.mjs';
import { MARKET, freshDate, groupNo, marketItems, oursFor, priceDate, source } from '../../../lib/catalog/market.mjs';
import { sameItem } from '../../../lib/catalog/same-item.mjs';
import { marketFamily } from '../../../lib/catalog/family.mjs';
import reviewed from '../../../data/medawix-reviewed-images.json' with { type: 'json' };
import images from '../../../data/guide-images.json' with { type: 'json' };
import care from '../../../data/medawix-care.json' with { type: 'json' };

export const dynamic = 'force-static';
export function GET() {
  if (!MARKET) return new Response('Not found', { status: 404 });
  const at = new Map(sorted.map((it, i) => [it.id, i]));
  const rows = marketItems.map((m) => {
    const row = [m.en, m.ar, m.ingredient, m.price, m.pack ? m.pack.n : 0, m.pack ? m.pack.unit : '', (m.sensitive ? 1 : 0) | (m.controlled ? 2 : 0) | (m.care ? 4 : 0) | (m.odd ? 8 : 0), m.key ? groupNo.get(m.key) : -1, oursFor(m).map((it) => at.get(it.id))];
    const img = marketImg(m.en);
    if (m.status || img) row.push(m.status || 0);
    if (img) row.push(img);
    return row;
  });
  // 25/12/2026 صور اتراجعت بالعين، باسم العبوة الكامل. الأولوية دايمًا للصورة الجاهزة بالإطار.
  const extra = process.env.QUANINY_GUIDE_IMAGES === '0' ? null : { base: images.base, reviewed };
  const at2 = marketItems.flatMap((m, i) => (m.date === freshDate ? [i] : [])); // صفوف سعرها أحدث من تاريخ الملف
  // 27/12/2026 عناية بسعر الشركة العادي. منفصلة عن مصدر وتاريخ السوق وعن قائمة البيع.
  return new Response(JSON.stringify({ date: priceDate, fresh: { date: freshDate, at: at2 }, source, img: imgBase, extra, same: marketItems.flatMap((m, i) => { const it = sameItem(m.en, m.price, m.status); return it ? [[i, at.get(it.id), identOf(it).key ? 0 : 1]] : []; }), rows, fam: marketFamily, care }), { headers: { 'content-type': 'application/json; charset=utf-8', 'x-robots-tag': 'noindex' } });
}
