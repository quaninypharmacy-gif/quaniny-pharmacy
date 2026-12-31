// بيانات الكتالوج وقت البناء بس — data/catalog.json بيطلع من Quaniny (tools/export-public-catalog.js على PC1)
// ومفيش فيه غير الحقول المسموحة. ممنوع يتحمّل فى المتصفح كله (قياس dd498c6: 4000 صنف فى ملف مشترك = الرئيسية أبطأ 9 مرات).
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { identify } from './alternatives.mjs';

const catalog = JSON.parse(readFileSync(join(process.cwd(), 'data', 'catalog.json'), 'utf8'));

export const PER_PAGE = 48;
// تصحيحات الموقع (data/catalog-overrides.json): بتتطبق بالـ id فوق التصدير، فإعادة التصدير من PC1 متمسحهاش.
const ovFile = join(process.cwd(), 'data', 'catalog-overrides.json');
const overrides = existsSync(ovFile) ? JSON.parse(readFileSync(ovFile, 'utf8')).by_id || {} : {};
export const items = catalog.items.map((it) => (overrides[it.id] ? { ...it, ...overrides[it.id] } : it));
export const meta = { generated_at: catalog.generated_at, price_updated_at: catalog.price_updated_at, count: items.length };

const bySlug = new Map(items.map((it) => [it.slug, it]));
export const getItem = (slug) => bySlug.get(slug) || null;

// ترتيب الفهرس: بالاسم الإنجليزي (ثابت بين التصديرات، فالصفحات متتنقلش من صفحة لصفحة من غير سبب)
export const sorted = [...items].sort((a, b) => a.name_en.localeCompare(b.name_en, 'en', { sensitivity: 'base' }) || a.id - b.id);
export const pageCount = Math.max(1, Math.ceil(sorted.length / PER_PAGE));
// 🆕 24/12/2026 أصناف السوق ليها صفحات بعد صفحات أصنافنا (listing.mjs)
export const pageItems = (n) => sorted.slice((n - 1) * PER_PAGE, n * PER_PAGE);

// صفحة المادة الفعالة: للمواد المكتوبة بالإنجليزي اللي ليها 3 أصناف أو أكتر (SPEC §5.4)
const ingKey = (s) => String(s || '').toLowerCase().replace(/\s+/g, ' ').trim();
export const ingSlug = (s) => ingKey(s).replace(/%/g, ' pct ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
// 31/12/2026 نفس المواد بترتيب تاني كان ليها صفحتين (9 أصناف و6). القديم ← الصفحة الموحدة، وnext.config بيحوّل الرابط القديم 308.
export const INGREDIENT_REDIRECTS = JSON.parse(readFileSync(join(process.cwd(), 'data', 'ingredient-redirects.json'), 'utf8'));
const pageSlug = (s) => { const slug = ingSlug(s); return INGREDIENT_REDIRECTS[slug] || slug; };
const groups = new Map();
for (const it of items) {
  if (it.type !== 'drug' || !/^[a-z]/i.test(it.active_ingredient)) continue;
  // بالرابط مش بالنص: «Alpha Amylase» و«Alpha-amylase» كانوا مجموعتين على نفس الرابط، فنص الأصناف ماكانتش بتظهر
  const k = pageSlug(it.active_ingredient);
  if (!groups.has(k)) groups.set(k, { name: it.active_ingredient, slug: k, items: [] });
  if (ingSlug(it.active_ingredient) === k && ingSlug(groups.get(k).name) !== k) groups.get(k).name = it.active_ingredient;
  groups.get(k).items.push(it);
}
// 23/12/2026: صفحات منشورة كان فيها صنف مادته غلط واتصحح، ففضل فيها صنفين بس. الرابط يفضل شغال بدل 404.
const KEEP_INGREDIENT_SLUGS = new Set(['rupatadine', 'bromhexine', 'aceclofenac', 'entecavir', 'pentoxifylline', 'cyproheptadine',
  'dioctahedral-smectite', 'cabergoline', 'isosorbide-dinitrate', 'hypromellose', 'policresulen-cinchocaine', 'fluticasone', 'melatonin']);
export const ingredients = [...groups.values()].filter((g) => g.slug && (g.items.length >= 3 || KEEP_INGREDIENT_SLUGS.has(g.slug)))
  .map((g) => ({ ...g, items: g.items.sort((a, b) => a.name_en.localeCompare(b.name_en, 'en')) }));
const ingBySlug = new Map(ingredients.map((g) => [g.slug, g]));
export const getIngredient = (slug) => ingBySlug.get(INGREDIENT_REDIRECTS[slug] || slug) || null;
export const ingredientOf = (it) => (it.active_ingredient ? getIngredient(ingSlug(it.active_ingredient)) : null);

// 🆕 23/12/2026 البدائل: نفس المادة + التركيز الفعلي + الشكل (lib/catalog/alternatives.mjs)، مرتبة بسعر الوحدة (قرص/مل/جم).
const ident = new Map(items.map((it) => [it.id, identify(it)]));
export const identOf = (it) => ident.get(it.id);
const altGroups = new Map();
for (const it of items) { const k = identOf(it).key; if (k) { if (!altGroups.has(k)) altGroups.set(k, []); altGroups.get(k).push(it); } }
// فرق أكتر من 8 أضعاف فى سعر الوحدة بين «نفس الدوا» = غالبًا مادة أو عبوة متسجلة غلط ← المجموعة كلها ماتتعرضش لحد ما تتراجع
export const suspectGroups = [];
for (const [k, g] of altGroups) {
  const u = g.map((it) => identOf(it).unitPrice).filter(Boolean);
  if (u.length > 1 && Math.max(...u) / Math.min(...u) > 8) { suspectGroups.push([k, g]); altGroups.delete(k); }
}
const unitSort = (a, b) => (identOf(a).unitPrice ?? Infinity) - (identOf(b).unitPrice ?? Infinity) || a.price - b.price || a.id - b.id;
export function alternativesOf(it, max = 8) {
  return (altGroups.get(identOf(it).key) || []).filter((x) => x.id !== it.id
    // A pharmacist-reviewed mismatch is excluded in both directions, before applying the display limit.
    && !it.alternative_exclude_ids?.includes(x.id)
    && !x.alternative_exclude_ids?.includes(it.id)).sort(unitSort).slice(0, max);
}
