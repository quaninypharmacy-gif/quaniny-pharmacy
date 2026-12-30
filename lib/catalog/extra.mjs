// 🆕 24/12/2026 أصناف السوق اللي ليها صفحة على quaniny.com/products (قرار الصيدلي: كوانيني للمرضى وجوجل، وMedawix أداة الصيادلة).
// الدفعة الأولى: صنف شغال ليه صورة + مادة فعالة + سعر. مش أصناف كوانيني: من غير سلة ولا «متوفر»، والسعر تقريبي بتاريخه، والطلب «اسأل عنه».
// الإخفاء: QUANINY_EXTRA=0 (يشيل الصفحات والبحث، ويسيب /products بأصناف كوانيني).
import { items, identOf, ingSlug, getIngredient, getItem } from './data.mjs';
import { marketItems, oursFor, priceDate as marketDate } from './market.mjs';
import { moreItems, moreDate } from './market-more.mjs';
import { marketImg, moreImg } from './guide-images.mjs';
import { cleanIngredient } from './market-clean.mjs';
import careList from '../../data/care-extra.json' with { type: 'json' };
import noPhoto from '../../data/nophoto-extra.json' with { type: 'json' };

// 🆕 25/12/2026 من غير صورة: بيدخل بس اللي فى data/nophoto-extra.json (مادة فعالة + موجود عند مورد). ask = سعره مش مؤكد ← «اسأل عن السعر»
const NP = new Set([...noPhoto.codes.map((c) => 'c' + c), ...noPhoto.names.map((n) => 'n' + n)]), ASK = new Set(noPhoto.ask), RENAME = { ...careList.rename, ...noPhoto.rename };
const keyOf = (m) => (m.code ? 'c' + m.code : 'n' + m.en);

// 🆕 25/12/2026 العناية والمستلزمات طبيعي مالهاش مادة فعالة: بتدخل بصورة وسعر بس لو متراجعة فى data/care-extra.json (قرار الصيدلي).
const CARE = new Set([...careList.codes.map((c) => 'c' + c), ...careList.foods.map((c) => 'c' + c), ...careList.names.map((n) => 'n' + n)]);
const isCare = (m) => m.care && CARE.has(keyOf(m));
// «VICHYCAPITAL SOLEIL»، «CERAVECERAVE SA» فى قايمة المورد ← الاسم والرابط بيتكتبوا مظبوط من الأول
const fixBrand = (s) => s.replace(/\b(CERAVE|DERCOS)\1\b/gi, '$1').replace(/\bVICHY(?=[A-Z])/g, 'VICHY ').replace(/\bLa Roche Posay(?=[A-Z])/g, 'La Roche Posay ').replace(/\b(GLOSS|Spray|Granzia)(?=[A-Z])/g, '$1 ').replace(/TTAge(?=Correct)/, 'TT Age ').replace(/\?+/g, ' ').replace(/\s+/g, ' ').trim();

// «ADOL 500MG 24 F.C.TABS.» ← «Adol 500 mg 24 tab» (نفس شكل أسماء كتالوجنا)
const UNIT = { mg: 'mg', ml: 'mL', gm: 'g', g: 'g', mcg: 'mcg', iu: 'IU', miu: 'MIU', kg: 'kg' };
export function niceName(s) {
  return String(s).toLowerCase()
    .replace(/\bi\.\s?u\b\.?/g, 'iu').replace(/\bf\.\s?c\.?\s*t?\.?(?=\s|tab|cap|$)/g, ' ').replace(/\bfct\b\.?/g, 'tab').replace(/\b([a-z])\.([a-z])\.(?:([a-z])\.)?/g, (_, a, b, c) => ` ${a}${b}${c || ''} `.toUpperCase())
    .replace(/(\d)\s*(mg|ml|gm|g|mcg|iu|miu|kg)\b\.?/gi, (_, d, u) => `${d} ${UNIT[u.toLowerCase()]}`).replace(/\/\s*(ml|gm|mg|g|mcg)\b/gi, (_, u) => '/' + UNIT[u.toLowerCase()])
    .replace(/\b(tab|cap|amp|vial|sachet|supp)(?:let|sule|oule)?s?\b\.?/gi, (_, w) => w.toLowerCase()).replace(/\bdps\b\.?/gi, 'drops').replace(/\b(susp|sol|inj|inf|oint|syr|pd|eff|chew)\b\.?/gi, (_, w) => w.toLowerCase())
    .replace(/(\d)(?=(?:tab|cap|amp|vial|sachet|supp|drops)\b)/gi, '$1 ').replace(/(?:\s\/)+(?=\s|inf|$)/g, ' ').replace(/\b(xr|sr|xl|cr|mr|er|la|xm)\b/gi, (w) => w.toUpperCase()).replace(/\bsoln\b\.?/gi, 'solution').replace(/\(\s+/g, '(').replace(/\s+\)/g, ')').replace(/\s+\.(?=\s|$)/g, ' ').replace(/\s+/g, ' ').trim()
    .replace(/(^|[\s+(-])([a-z])/g, (m, a, b, i, all) => (/^(mg|mL|g|mcg|tab|cap|amp|vial|sachet|supp|susp|sol|inj|inf|oint|syrup|drops|cream|gel|eye|ear|nasal|oral|spray|eff|chew|scored|vaginal|lotion|solution|powder|pd)\b/.test(all.slice(i + a.length)) && i > 0 ? m : a + b.toUpperCase()));
}

// نفس الصنف عندنا بكتابة تانية («ADOL 500MG 24 CAPLETS» = «Adol 500 mg 24 cap») ← صفحتنا كفاية
const NOISE = /^(tabs?|tablets?|caps?|caplets?|capsules?|f|c|fc|film|coated|susp|suspension|syrup|cream|gel|oint|ointment|drops?|dps|amps?|ampoules?|vials?|sachets?|oral|inj|im|iv|sc|sol|solution|inf|eye|ear|nasal|spray|supp|scored|chew|chewable|eff|pd|powder|for|of|the|mg|ml|gm|g|mcg|iu|miu|pct|r|s|e|hard|soft|gelatin|bottle|tube|pfs|pen|and)$/;
const print = (s) => { const t = String(s).toLowerCase().replace(/%/g, ' pct ').replace(/(\d)([a-z])/g, '$1 $2').replace(/([a-z]{2})(\d)/g, '$1 $2').replace(/[^a-z0-9.]+/g, ' ').replace(/(^|\s)\.|\.(\s|$)/g, ' ').trim().split(/\s+/);
  return { w: t.filter((x) => /[a-z]/.test(x) && !NOISE.test(x)).sort().join(''), n: t.filter((x) => /^\d/.test(x)).map(Number).sort((a, b) => a - b) }; };
// شكلين مختلفين بنفس الاسم (كريم/مرهم، أكياس/كبسول) = صنفين، مش مكرر. القرص والكبسول بيتكتبوا مكان بعض.
const FORMS = [[/\b(tab|cap)/, 'solid'], [/sachet/, 'sachet'], [/cream/, 'cream'], [/oint/, 'oint'], [/\bgel\b/, 'gel'], [/spray/, 'spray'], [/drop|dps/, 'drops'], [/syrup|susp|\bsol/, 'liquid'], [/amp|vial|inj/, 'inj'], [/supp/, 'supp'], [/lotion/, 'lotion'], [/powder/, 'powder']];
const formOf = (s) => (FORMS.find(([r]) => r.test(String(s).toLowerCase())) || [])[1];
const ourPrints = new Map();
for (const it of items) { const p = print(it.name_en); if (!p.w) continue; if (!ourPrints.has(p.w)) ourPrints.set(p.w, []); ourPrints.get(p.w).push({ n: p.n, it }); }
const within = (a, b) => a.every((x) => b.includes(x));
export function sameAsOurs(en, price) {
  const p = print(en), f = formOf(en); if (!p.w) return null;
  const hit = (ourPrints.get(p.w) || []).find((o) => { const of = formOf(o.it.name_en); if (f && of && f !== of) return false; const r = price && o.it.price ? Math.max(price, o.it.price) / Math.min(price, o.it.price) : 99;
    return o.n.join() === p.n.join() ? r <= 1.5 : (within(o.n, p.n) || within(p.n, o.n)) && r <= 1.02; });
  return hit ? hit.it : null;
}

const median = (a) => [...a].sort((x, y) => x - y)[a.length >> 1];
const ON = process.env.QUANINY_EXTRA !== '0';
const raw = !ON ? [] : [
  ...marketItems.map((m) => { const now = oursFor(m).map((it) => identOf(it).unitPrice).filter(Boolean);
    return { ...m, name_ar: '', find_ar: m.ar, img: marketImg(m.en), old: !!(m.unitPrice && now.length && m.unitPrice < 0.6 * median(now)) }; }), // عربي ملف السوق كتابة آلية («كوغ ريست ن») ← للبحث بس، مابيتعرضش
  // byBrand (30/12/2026): مادته متكمّلة من الاسم التجاري لبدايل Medawix بس، ومابيفتحش صفحة جديدة هنا
  ...moreItems.map((m) => (m.byBrand ? { ...m, ingredient: '', key: null, medicine: m.flag, controlled: false } : m)).map((m) => ({ ...m, en: m.en || m.ar, name_ar: m.ar, find_ar: '', img: moreImg(m.code) === 1 ? m.code : moreImg(m.code), date: moreDate, care: !m.medicine, status: 0 })),
];
export const duplicates = [], extras = [], rest = [];
const bySlug = new Map();
for (const r of raw) {
  const fix = r.code && RENAME[r.code], np = !r.img && NP.has(keyOf(r)), ask = np && ASK.has(String(r.code || r.en));
  const m = fix || np ? { ...r, en: fix || r.en, ...(np ? { old: r.old || ask, date: r.date > marketDate ? r.date : noPhoto.date } : {}) } : r;
  const same = sameAsOurs(m.en, m.price);
  if (same) { duplicates.push([m.en, same]); continue; }
  const care = !m.ingredient && isCare(m), en = care ? fixBrand(m.en) : m.en, slug = ingSlug(en);
  if (m.status || !(m.img || np) || !(m.ingredient || care) || !m.price || !slug || getItem(slug) || bySlug.has(slug)) { rest.push(m); continue; }
  const it = { ...m, slug, name: niceName(en), ing: m.ingredient ? getIngredient(ingSlug(cleanIngredient(m.ingredient))) : null, ours: oursFor(m) };
  bySlug.set(slug, it); extras.push(it);
}
// اللي ليه صورة الأول، فصفحات القوايم القديمة بتفضل زي ما هي
extras.sort((a, b) => !a.img - !b.img || a.name.localeCompare(b.name, 'en', { sensitivity: 'base' }) || (a.slug < b.slug ? -1 : 1));
export const getExtra = (slug) => bySlug.get(slug) || null;
// أصناف تانية من السوق بنفس المجموعة (نفس المادة والتركيز والشكل)
const byKey = new Map();
for (const it of extras) if (it.key) { if (!byKey.has(it.key)) byKey.set(it.key, []); byKey.get(it.key).push(it); }
export const siblings = (it, max = 8) => (byKey.get(it.key) || []).filter((x) => x !== it && !x.odd).slice(0, max);
const byIng = new Map();
for (const it of extras) if (it.ing) { if (!byIng.has(it.ing.slug)) byIng.set(it.ing.slug, []); byIng.get(it.ing.slug).push(it); }
export const extrasOfIngredient = (slug) => byIng.get(slug) || [];
