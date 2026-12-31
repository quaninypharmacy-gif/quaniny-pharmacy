// 31/12/2026 «منتجات تانية من نفس القسم» لصفحات العناية بس: كانت صفحة من غير ولا رابط لصنف تاني.
// الأدوية برة عن قصد (البدائل بتتحدد بالمادة والتركيز والشكل، مش بالقسم)، ولبن وأغذية الرضع برة (مابنرشحش صنف مكان صنف).
import { items } from './data.mjs';

const INFANT = /infant|nipple|feeding|formula|milk|nutrition|supplement|لبن|حليب|رضع/i;
const keyOf = (it) => String(it.category || '').toLowerCase().trim();
const eligible = (it) => it.type !== 'drug' && !it.rx && keyOf(it) && ![it.category, it.active_ingredient, it.name_en, it.name_ar, it.form].some((s) => INFANT.test(s || ''));

const groups = new Map();
for (const it of items) if (eligible(it)) { const k = keyOf(it); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(it); }

// اللي بعد الصنف فى القسم بالدور (مش أول 4 دايمًا)، فكل صنف بياخد روابط داخلة
export function relatedCare(it, max = 4) {
  if (!eligible(it)) return [];
  const g = groups.get(keyOf(it)), i = g.indexOf(it);
  return Array.from({ length: Math.min(max, g.length - 1) }, (_, k) => g[(i + 1 + k) % g.length]);
}
