// 🆕 30/12/2026 «نفس المادة بتركيز أو شكل تاني» (الصيدلي: «عدد البدايل قليله مش مريح»). دي مش بدايل: بتتعرض لوحدها بعد البدايل المطابقة، ومن غير مقارنة سعر.
// العيلة = نفس المواد كلها بالظبط. مادة وصفها عام (فيتامينات، خلاصة أعشاب، تركيبة لبن) أو صنف عناية = من غير عيلة.
import { ingredientParts } from './alternatives.mjs';
import { cleanIngredient } from './market-clean.mjs';
import { items } from './data.mjs';
import { marketItems } from './market.mjs';
import { moreItems } from './market-more.mjs';

const keyOf = (ingredient) => (ingredientParts(ingredient) || []).join('+');
const ours = new Map(items.map((it) => [it, it.type === 'drug' ? keyOf(it.active_ingredient) : '']));
const market = marketItems.map((m) => (m.care ? '' : keyOf(cleanIngredient(m.ingredient))));
const more = moreItems.map((m) => (m.medicine ? keyOf(cleanIngredient(m.ingredient)) : ''));
const count = new Map(), add = (k) => { if (k) count.set(k, (count.get(k) || 0) + 1); };
ours.forEach(add); market.forEach(add); more.forEach(add);
const no = new Map(); // رقم العيلة، واحد في الملفات التلاتة. اللي لوحده مالوش رقم
for (const [k, n] of count) if (n > 1) no.set(k, no.size);
const num = (k) => (no.has(k) ? no.get(k) : -1);
export const oursFamily = (it) => num(ours.get(it) || '');
export const marketFamily = market.map(num);
export const moreFamily = more.map(num);
