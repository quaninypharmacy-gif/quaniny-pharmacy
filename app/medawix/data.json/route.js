// بيانات دليل الأدوية: بتتحمّل أول ما الزائر يكتب فى خانة البحث. مبنية من الكتالوج المنشور بس.
// 🆕 26/12/2026 + عدد شرايط العلبة المؤكد (data/strips.json من tools/export-strips.js على PC1، طلب الصيدلي). غير المؤكد = 0.
// صف: [slug, اسم عربي, اسم إنجليزي, المادة, السعر, عدد الوحدات, الوحدة, علامات (1 حساس · 2 بروشتة · 4 عناية), رقم الاستخدام, أرقام صفوف البدائل, رقم الصنف للسلة, رابط الصورة أو 0، عدد الشرايط أو 0]
import { sorted, alternativesOf, identOf, meta } from '../../../lib/catalog/data.mjs';
import { ourImg } from '../../../lib/catalog/guide-images.mjs';
import { oursFamily } from '../../../lib/catalog/family.mjs';
import strips from '../../../data/strips.json' with { type: 'json' };

export const dynamic = 'force-static';
// 🆕 29/12/2026 الأمبولات والفيالات كمان (طلب الصيدلي): القطعة = أمبول واحد، فالعدد لازم يساوي عدد العلبة بالظبط. واللبوس بالشريط (3 لـ 6)
const stripsOf = (it, d) => { const s = strips.strips[it.id] || 0; return s > 1 && d.pack && (/^(قرص|كبسولة)$/.test(d.pack.unit) ? d.pack.n % s === 0 : d.pack.unit === 'لبوسة' ? d.pack.n % s === 0 && d.pack.n / s >= 3 && d.pack.n / s <= 6 : /^(أمبول|فيال)$/.test(d.pack.unit) && d.pack.n === s) ? s : 0; };
export function GET() {
  const drugs = sorted; // 23/12/2026: كل الكتالوج، أدوية وعناية
  const at = new Map(drugs.map((it, i) => [it.id, i])), uses = [], useAt = new Map();
  const use = (u) => { if (!u) return -1; if (!useAt.has(u)) { useAt.set(u, uses.length); uses.push(u); } return useAt.get(u); };
  const rows = drugs.map((it) => {
    const d = identOf(it);
    return [it.slug, it.name_ar, it.name_en, it.active_ingredient || '', it.price, d.pack ? d.pack.n : 0, d.pack ? d.pack.unit : '',
      (d.sensitive ? 1 : 0) | (it.rx ? 2 : 0) | (it.type === 'drug' ? 0 : 4), use(it.usage), alternativesOf(it, 40).map((a) => at.get(a.id)), it.id, ourImg(it), stripsOf(it, d)];
  });
  return new Response(JSON.stringify({ date: meta.price_updated_at, uses, rows, fam: drugs.map(oursFamily) }), { headers: { 'content-type': 'application/json; charset=utf-8', 'x-robots-tag': 'noindex' } });
}
