// 🆕 31/12/2026 أوصاف أطول لصفحات الأصناف (طلب الصيدلي: «طوّل أوصاف الأصناف»).
// data/descriptions.json بالـ slug، مكتوب بالإيد فوق تصدير الكتالوج، فإعادة التصدير متمسحوش.
// مفيش جرعات خالص (قرار 8/11، SPEC سؤال 3). الوصف اللي reviewed ≠ true مسودة: بيظهر فى معاينة Vercel
// (VERCEL_ENV=preview) ومحليًا بـ QUANINY_DRAFTS=1 بس — على الإنتاج مبيظهرش لحد ما الصيدلي يراجعه.
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const file = join(process.cwd(), 'data', 'descriptions.json');
const bySlug = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')).by_slug || {} : {};
const SHOW_DRAFTS = process.env.QUANINY_DRAFTS === '1' || process.env.VERCEL_ENV === 'preview';
const ok = (x) => x && Array.isArray(x.about) && x.about.length > 0;

export const descriptionOf = (slug) => {
  const x = bySlug[slug];
  if (!ok(x) || !(x.reviewed === true || SHOW_DRAFTS)) return null;
  return { about: x.about, notes: Array.isArray(x.notes) ? x.notes : [], draft: x.reviewed !== true };
};
