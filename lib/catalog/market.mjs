// 🆕 23/12/2026 باقي أدوية السوق فى الدليل (المرحلة 2): مش أصناف كوانيني، مالهاش صفحة ولا «هتوفر». السعر تقريبي بتاريخ الملف، والسلة شغالة من 23/12 بقرار الصيدلي.
import market from '../../data/market.json' with { type: 'json' };
import fresh from '../../data/market-prices.json' with { type: 'json' }; // 25/12/2026 أسعار أحدث متأكدة من الموردين، بتاريخها
import hidden from '../../data/market-hidden.json' with { type: 'json' }; // 28/12/2026 مكرر لصنف فى كتالوجنا
import { identify, priceSpread } from './alternatives.mjs';
import { cleanName, cleanIngredient, ingredientStrength, isControlled } from './market-clean.mjs';
import { items, identOf, alternativesOf } from './data.mjs';

// الشكل المقروء من الاسم لازم يوافق طريق الاستعمال المكتوب فى الملف، وإلا مفيش بديل
const ROUTE = { 'ORAL.SOLID': /^(tab|cap|od-|sachet|sublingual|inhal-cap)/, 'ORAL.LIQUID': /^(oral-|sachet)/, INJECTION: /^inj-/, EYE: /^eye-/, EAR: /^ear-/, EFF: /^(eff|sachet|oral-liquid)/, RECTAL: /^(supp|enema|rectal-)/, VAGINAL: /^vaginal-/,
  UNKNOWN: /./, // 30/12/2026 الملف مش كاتب الطريق، والشكل مكتوب صريح فى الاسم («EYE DROPS»، «NASAL DROPS»)
  TOPICAL: /^(topical-sol|shampoo|mouth-gel|cream|oint|gel|lotion|foam|patch|spray)/, SPRAY: /^(nasal-|inhal-|spray)/, MOUTH: /^mouth/ };
export const title = (s) => s.toLowerCase().replace(/(^|[\s+(\/-])([a-z])/g, (_, a, b) => a + b.toUpperCase());

// مفتاح الإخفاء: QUANINY_MARKET=0 يشيل باقي السوق كله ويسيب الدليل بأصناف كوانيني
export const MARKET = process.env.QUANINY_MARKET !== '0';
export const priceDate = market.price_date;
export const source = market.source;
export const freshDate = fresh.date;
export const marketItems = market.items.filter(([en]) => !Object.hasOwn(hidden.names, en)).map(([en, ar, ingredient, route, filePrice, status, care]) => {
  const now = Object.hasOwn(fresh.prices, en), price = now ? fresh.prices[en] : filePrice;
  const it = { type: 'drug', name_en: cleanName(en), active_ingredient: cleanIngredient(ingredient), form: '', strength: '', usage: '', price };
  let id = identify(it); if (!id.key) id = identify({ ...it, strength: ingredientStrength(ingredient) }); // الاسم الأول، ولو مفيهوش تركيز بنقرا من خانة المادة
  // ميزالازين: مكان الإطلاق فى الأمعاء بيختلف من نوع لنوع، فالمادة والتركيز لوحدهم مايكفوش
  const ok = !care && ingredient && id.key && !/mesalaz|mesalam/.test(id.key) && (ROUTE[route]?.test(id.form) || (id.form === 'nebulizer' && route === 'INJECTION')) ? id.key : null;
  return { en, ar, ingredient: title(ingredient), price, key: ok, pack: id.pack, unitPrice: id.unitPrice, sensitive: id.sensitive, controlled: isControlled(ingredient || en), status, care, date: now ? fresh.date : market.price_date };
});
// أصناف كوانيني لكل key. مجموعة فيها فرق أكبر من 8 أضعاف فى سعر الوحدة = بيانات مشكوك فيها ← مابتتربطش
const ourGroups = new Map();
for (const it of items) { const d = identOf(it); if (d.key) { if (!ourGroups.has(d.key)) ourGroups.set(d.key, []); ourGroups.get(d.key).push(it); } }
// الأرخص بسعر الوحدة الأول، واللي من غير سعر وحدة فى الآخر (الصفحة مكتوب فيها «مترتبة من الأرخص»)
for (const its of ourGroups.values()) its.sort((a, b) => (identOf(a).unitPrice || Infinity) - (identOf(b).unitPrice || Infinity) || a.id - b.id);
export const oursFor = (m) => (m.key ? ourGroups.get(m.key) || [] : []);
export const blockedKeys = new Set();
// 🆕 26/12/2026 key ← سعر وحدة شاذ؟ أصناف كوانيني مش بتتحسب شاذة هنا: أسعارها من فواتير حديثة، والشاذ غالبًا سعر قديم فى ملف السوق
export const oddPrice = new Map();
{ const g = new Map();
  for (const m of marketItems) if (m.key && m.unitPrice && !m.status) { // الملغي سعره قديم: مايحكمش على المجموعة
    if (!g.has(m.key)) g.set(m.key, []); g.get(m.key).push(m.unitPrice); }
  for (const [k, u] of g) {
    const all = [...u, ...(ourGroups.get(k) || []).map((it) => identOf(it).unitPrice).filter(Boolean)];
    // مجموعة متشالة من بدايل كوانيني نفسها (أو فيها استبعاد صيدلي) مايصحش ترجع من باب السوق
    const s = priceSpread(all, k, (ourGroups.get(k) || []).map((it) => identOf(it).unitPrice));
    if (s.block) blockedKeys.add(k); else oddPrice.set(k, s.odd);
  }
  for (const [k, its] of ourGroups) if (its.length > 1 && its.some((it) => alternativesOf(it, 999).length < its.length - 1)) blockedKeys.add(k); }
for (const m of marketItems) { if (blockedKeys.has(m.key)) m.key = null; m.odd = !!(m.key && !m.status && oddPrice.get(m.key)?.(m.unitPrice)); } // الشاذ بيعرض البدايل ومابيتعرضش كبديل
// رقم كل مجموعة بدايل، بترتيب الملف — market.json وmarket-more.json لازم يستعملوا نفس الأرقام
export const groupNo = new Map();
for (const m of marketItems) if (m.key && !groupNo.has(m.key)) groupNo.set(m.key, groupNo.size);
