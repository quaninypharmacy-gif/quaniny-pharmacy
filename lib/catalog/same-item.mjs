// 🆕 26/12/2026 (طلب الصيدلي) نفس العلبة كانت بتظهر مرتين على Medawix: «AMBEZIM-G 30 F.C. TABS.» من ملف السوق و«Ambezim G 5/5 mg 30 tab» من الكتالوج.
// المكرر المؤكد بس: نفس كلمات الاسم + نفس الشكل + نفس عدد/حجم العبوة + نفس السعر (فرق 2%)، والرقم الزيادة لازم يكون تركيز مكتوب
// فى اسم واحد بس. أي شك = الاتنين يفضلوا ظاهرين (REVI 2 غير Revi، وDepovit 3 غير 5).
import { items, identOf } from './data.mjs';

const RELEASE = /^(sr|xr|er|mr|cr|xl|la|od|odt|odf|retard|long)$/;
const NOISE = /^(tabs?|tablets?|caps?|caplets?|capsules?|fc|fct|film|coated|sc|susp|suspension|syrup|syr|cream|gel|oint|ointment|drops?|dps|amps?|ampoules?|vials?|sachets?|sach|oral|inj|injection|im|iv|sol|solution|soln|inf|infusion|eye|ear|nasal|spray|supp|suppositories|scored|chew|chewable|eff|pd|powder|for|of|the|mg|ml|gm|g|mcg|iu|miu|hard|soft|gelatin|bottle|tube|topical|vag|vaginal|and|unit|units|f|c|dose)$/;
const FORMS = [['eye', /\beye\b|ophth/], ['ear', /\bear\b/], ['nasal', /\bnasal/], ['vag', /\bvag/], ['solid', /\b(tab|cap)(s|lets?|lette?s?|sules?)?\b/], ['sachet', /\bsach/], ['cream', /\bcream\b/], ['oint', /\boint/], ['gel', /\bgel\b/],
  ['spray', /\bspray\b/], ['drops', /\b(drops?|dps)\b/], ['liquid', /\b(syrup|syr|susp\w*|sol|soln|solution)\b/], ['inj', /\b(amps?|ampoules?|vials?|inj\w*)\b/], ['supp', /\bsupp/], ['lotion', /\blotion\b/], ['shampoo', /\bshampoo\b/], ['soap', /\bsoap\b/], ['mouthwash', /mouth ?wash/]];

export function printOf(name) {
  const t = ' ' + String(name).toLowerCase().replace(/(\d),(?=\d{3}\b)/g, '$1').replace(/(\d) (?=000\b)/g, '$1').replace(/\bi\.\s?u\b\.?/g, 'iu').replace(/\b([a-z])\.\s?([a-z])\b\.?/g, ' $1$2 ').replace(/([a-z]{2})(\d)/g, '$1 $2').replace(/(\d)([a-z])/g, '$1 $2').replace(/\s+/g, ' ').trim() + ' ';
  const w = t.replace(/[^a-z0-9]+/g, ' ').trim().split(' ').filter((x) => /[a-z]/.test(x) && !NOISE.test(x));
  const nums = [...t.matchAll(/(\/?)\s*(\d+(?:\.\d+)?)\s*(mg|mcg|gm|g|ml|iu|%|\/)?/g)].map((m) => ({ n: +m[2], u: m[3] || (m[1] ? '/' : '') }));
  // عدد الوحدات قدام الشكل على طول، وإلا الحجم
  const c = t.match(/(\d+)\s*(?:(?:fct?|sc|sr|xr|film|coated|hard|soft|gelatin|gelatine|chew\w*|scored|eff\w*|oro-?dispersible|orodispersible|vag\w*|rectal|,)\s*){0,3}(?:tab|cap|amp|vial|sach|supp|films?\b)/);
  const v = [...t.replace(/\d+(?:\.\d+)?\s*(?:mg|mcg|gm|g|iu|%)?\s*\/\s*\d*(?:\.\d+)?\s*(?:ml|g|gm)\b/g, ' ').matchAll(/(\d+(?:\.\d+)?)\s*(?:ml|gm|g)\b/g)].map((m) => +m[1]);
  return { words: w.filter((x) => !RELEASE.test(x)).join(''), release: w.filter((x) => RELEASE.test(x)).sort().join(), form: (FORMS.find(([, r]) => r.test(t)) || [''])[0], nums, pack: c ? 'n' + +c[1] : v.length ? 'v' + v[v.length - 1] : '' };
}
const list = (p) => p.nums.map((x) => x.n).sort((a, b) => a - b);
const extraIsStrength = (big, small) => { const left = list(small); return big.nums.every((x) => { const i = left.indexOf(x.n); if (i >= 0) { left.splice(i, 1); return true; } return !!x.u && x.u !== 'ml'; }) && !left.length; };
export function samePack(a, b) { // a و b من printOf
  if (!a.words || a.words !== b.words || a.release !== b.release || !a.form || a.form !== b.form || !a.pack || a.pack !== b.pack) return false;
  return list(a).join() === list(b).join() || extraIsStrength(a, b) || extraIsStrength(b, a);
}
const ours = new Map();
for (const it of items) { if (identOf(it).displayOnlyKey) continue; const p = printOf(it.name_en); if (!p.words) continue; if (!ours.has(p.words)) ours.set(p.words, []); ours.get(p.words).push([p, it]); }
/** صنف الكتالوج اللي هو نفس العلبة، أو null لو مفيش أو لو أكتر من واحد ينفع */
export function sameItem(name, price, status = 0) {
  if (status || !(price > 0)) return null;
  const p = printOf(name), hit = (ours.get(p.words) || []).filter(([o, it]) => it.price > 0 && Math.max(price, it.price) / Math.min(price, it.price) <= 1.02 && samePack(p, o));
  return hit.length === 1 ? hit[0][1] : null;
}
