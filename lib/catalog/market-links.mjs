// 31/12/2026 روابط صفحات أصناف السوق: 7,000 صفحة منها كانت برابطين داخليين أو أقل. روابط بأسعارها، ومش بدايل:
// - الدوا: نفس المادة بأي تركيز أو شكل، أصنافنا الأول وبعدها السوق.
// - العناية: أصناف اسمها بيبدأ بنفس الكلمة (البراند غالبًا)، أصنافنا الأول.
// برة عن قصد: أدوية الجدول، اللي سعره شاذ أو قديم، ولبن وأغذية الرضع (مابنرشحش صنف مكان صنف).
import { ingredientParts } from './alternatives.mjs';
import { items } from './data.mjs';
import { extras, siblings } from './extra.mjs';
import { price } from './html.mjs';
import careList from '../../data/care-extra.json' with { type: 'json' };

const push = (map, k, v) => { if (k) { if (!map.has(k)) map.set(k, []); map.get(k).push(v); } };
const famOf = (s) => (ingredientParts(s) || []).join('+');
const ours = (x) => ({ slug: x.slug, name: x.name_ar || x.name_en, ltr: !x.name_ar, price: price(x.price) });
const market = (x) => ({ slug: x.slug, name: x.name_ar || x.name, ltr: !x.name_ar, price: `حوالي ${price(x.price)}` });

const ourFam = new Map(), marketFam = new Map();
for (const it of items) if (it.type === 'drug') push(ourFam, famOf(it.active_ingredient), it);
for (const it of extras) if (!it.care && !it.controlled && !it.odd && !it.old) push(marketFam, famOf(it.ingredient), it);
// بالدور من بعد الصنف نفسه، فكل صفحة بتاخد روابط داخلة مش أول كام صنف بس
const after = (list, it, max) => { const i = list.indexOf(it); return [...list.slice(i + 1), ...list.slice(0, Math.max(i, 0))].filter((x) => x !== it).slice(0, max); };

export function sameIngredient(it, max = 8) {
  if (it.care || it.controlled || !it.ingredient) return [];
  const k = famOf(it.ingredient), shown = new Set([...it.ours, ...siblings(it)]);
  const mine = (ourFam.get(k) || []).filter((x) => !shown.has(x)).slice(0, max);
  return [...mine.map(ours), ...after((marketFam.get(k) || []).filter((x) => !shown.has(x)), it, max - mine.length).map(market)];
}

/** لصفحات أصنافنا اللي روابطها قليلة: نفس المادة من السوق */
export const marketSameIngredient = (it, max = 5) => (it.type === 'drug' && !it.rx ? (marketFam.get(famOf(it.active_ingredient)) || []) : [])
  .slice().sort((a, b) => ((a.price + it.id * 7) % 97) - ((b.price + it.id * 7) % 97)).slice(0, max).map(market);

// كلمة عامة فى أول الاسم مش براند («Baby»، «White») ← من غير روابط
const GENERIC = new Set(('absorbent active adult alcohol anti baby bath beauty best bio black blood blue body care casting classic clean cold color cotton cup daily derma diet disposable dr easy energy extra eye face family fast '
  + 'fine first foot fresh germany glove gloves gold golden good green growth hair hand happy health healthy herbal home hot ice kids lady large lip magic massage max medical men mini mouth multi my natural nature new no nose oil one oral '
  + 'original perfect pink plus premium pro pure rapid red royal safe sea sensitive shower silicone skin smart soft solo star sun super sweet syringe top tooth total two ultra vita vital vitamin water white woman women wooden '
  + 'all balance breast brush brother clear core deep dream filter final folded glycerin hyper just list lit medicine moist nice panthenol pen plastic real retinol right root see shiny sky slimmer stevia sun-clinic sure swim the tri universal violet well youth').split(' '));
const INFANT = /infant|nipple|feeding|formula|milk|cereal|لبن|حليب|رضع/i, FOOD = new Set(careList.foods.map(String));
export function brandOf(name) {
  const w = String(name).split(/\s+/), n = /^(la|le|l|el|al)$/i.test(w[0]) ? 2 : 1, b = w.slice(0, n).join(' ');
  return w.length > n && b.length >= 3 && /^[a-z]/i.test(b) && !GENERIC.has(b.toLowerCase()) ? b : '';
}
const okOurs = (x) => x.type !== 'drug' && !x.rx && ![x.category, x.active_ingredient, x.name_en, x.name_ar, x.form].some((s) => INFANT.test(s || ''));
const okMarket = (x) => x.care && !FOOD.has(String(x.code)) && !INFANT.test(`${x.name} ${x.name_ar}`);
const ourBrand = new Map(), marketBrand = new Map();
for (const it of items) if (okOurs(it)) push(ourBrand, brandOf(it.name_en).toLowerCase(), it);
for (const it of extras) if (okMarket(it) && !it.old) push(marketBrand, brandOf(it.name).toLowerCase(), it);

export function sameBrand(it, max = 8) {
  const brand = it.care && okMarket(it) ? brandOf(it.name) : ''; if (!brand) return { brand, list: [] };
  const k = brand.toLowerCase(), mine = (ourBrand.get(k) || []).slice(0, 4);
  return { brand, list: [...mine.map(ours), ...after(marketBrand.get(k) || [], it, max - mine.length).map(market)] };
}
