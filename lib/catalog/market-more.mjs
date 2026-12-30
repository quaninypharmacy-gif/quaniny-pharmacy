// 🆕 23/12/2026 أصناف زيادة من قايمة موزع أدوية: معلومات بس زي باقي السوق، وبتاريخ سعر مختلف. مش داخلة فى /api/order خالص.
import more from '../../data/market-more.json' with { type: 'json' };
import hidden from '../../data/market-hidden.json' with { type: 'json' }; // 28/12/2026 مكرر لصنف فى كتالوجنا
import byBrand from '../../data/market-more-ingredients.json' with { type: 'json' };
import { identify } from './alternatives.mjs';
import { cleanName, cleanIngredient, ingredientStrength, isControlled } from './market-clean.mjs';
import { blockedKeys, oddPrice, marketItems, oursFor, title } from './market.mjs';
import { identOf } from './data.mjs';

export const moreDate = more.price_date;
const units = new Map(); // أسعار الوحدة المعروفة لكل مجموعة: صنف بعيد عنها 8 أضعاف = عبوة مقروءة غلط ← من غير بدائل، والمجموعة نفسها ماتتأثرش
const add = (k, u) => { if (k && u) { if (!units.has(k)) units.set(k, []); units.get(k).push(u); } };
for (const m of marketItems) { if (!m.status && !m.odd) add(m.key, m.unitPrice); }
for (const m of marketItems) if (m.key) for (const it of oursFor(m)) add(m.key, identOf(it).unitPrice);
const median = (a) => [...a].sort((x, y) => x - y)[a.length >> 1];
// قايمة الموزع فيها أسعار قديمة لأصناف واقفة (بيسولوك 10 مجم: 1.05 ج للقرص والسوق 2.6). أقل من 60% من نفس المجموعة = مابنعرضش السعر، ومابيتعرضش كبديل
export const moreItems = more.items.filter(([code]) => !Object.hasOwn(hidden.codes, code)).map(([code, ar, en, listed, price, flag]) => {
  const ingredient = listed || byBrand.items[code] || '', medicine = !listed && ingredient ? 1 : flag;
  const it = { type: 'drug', name_en: cleanName(en || ar), active_ingredient: cleanIngredient(ingredient), form: '', strength: '', usage: '', price };
  let id = identify(it); if (!id.key) id = identify({ ...it, strength: ingredientStrength(ingredient) });
  // 26/12/2026 القياس على نص المجموعة (زي priceSpread): الأصلي الغالي مايمنعش باقي البدايل
  const known = units.get(id.key) || [], mid = known.length ? median(known) : 0;
  const near = known.every((u) => Math.max(u, id.unitPrice) / Math.min(u, id.unitPrice) <= 8) || (known.length > 3 && !!oddPrice.get(id.key) && !/\|inj-/.test(id.key) && id.unitPrice <= 15 * mid && id.unitPrice >= mid / 4);
  const key = medicine && ingredient && id.key && id.unitPrice && near && !blockedKeys.has(id.key) && !/mesalaz|mesalam/.test(id.key) ? id.key : null;
  const now = oursFor({ key }).map((it) => identOf(it).unitPrice).filter(Boolean), ref = now.length ? now : units.get(key); // أسعارنا أحدث من ملف السوق
  const old = !!key && !!ref && id.unitPrice < 0.6 * median(ref);
  return { code, old, ar, en, ingredient: title(ingredient), price, key, pack: medicine ? id.pack : null, unitPrice: id.unitPrice, sensitive: id.sensitive, controlled: isControlled(`${ingredient} ${en}`), medicine, ...(listed || !ingredient ? {} : { byBrand: true, flag }) };
});
