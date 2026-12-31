// 31/12/2026 «نفس المادة بتركيز أو شكل تاني» على صفحة الصنف (نفس الفكرة الموجودة على Medawix من 30/12). دي مش بدايل:
// روابط بأسعارها من غير زرار سلة، وفوقها إن التبديل بيرجع للدكتور. اللي الصيدلي استبعده من البدايل مابيظهرش هنا كمان.
import { ingredientParts } from './alternatives.mjs';
import { items, alternativesOf } from './data.mjs';

const keyOf = (it) => (it.type === 'drug' ? (ingredientParts(it.active_ingredient) || []).join('+') : '');
const families = new Map();
for (const it of items) { const k = keyOf(it); if (k) { if (!families.has(k)) families.set(k, []); families.get(k).push(it); } }

export function otherStrengths(it, max = 8) {
  const alts = new Set(alternativesOf(it, 999).map((x) => x.id));
  return (families.get(keyOf(it)) || []).filter((x) => x.id !== it.id && !alts.has(x.id)
    && !it.alternative_exclude_ids?.includes(x.id) && !x.alternative_exclude_ids?.includes(it.id))
    .sort((a, b) => (b.form === it.form) - (a.form === it.form) || a.name_en.localeCompare(b.name_en, 'en')).slice(0, max);
}
