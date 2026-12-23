// 🆕 23/12/2026 أصناف زيادة للدليل من قايمة موزع أدوية (موافقة الصيدلي على المصدر) ← data/market-more.json
// node tools/build-market-more.mjs <supplier-new.json> <تاريخ الأسعار YYYY-MM-DD>
// مصدر تاني يتضاف على الموجود: node tools/build-market-more.mjs <json> <نفس التاريخ> <بادئة الكود، مثلا i> (أصناف البادئة دي بس بتتبدل، والباقي زي ما هو)
// الدخل: الأصناف اللي اتقارنت ومش موجودة فى كوانيني ولا فى market.json (سكريبتات المقارنة برة الريبو: drug-guide-trial/scripts/supplier-new-*.cjs).
// مابنّقلش وصف المورد ولا أي جرعة: الاسم والسعر والمادة الفعالة بس.
import fs from 'node:fs';
import { items } from '../lib/catalog/data.mjs';
const [, , src, date, prefix = ''] = process.argv;
if (!src || !/^\d{4}-\d\d-\d\d$/.test(date || '')) throw new Error('node tools/build-market-more.mjs <json> <YYYY-MM-DD>');
const FILE = new URL('../data/market-more.json', import.meta.url);
const before = prefix ? JSON.parse(fs.readFileSync(FILE)) : null, kept = before ? before.items.filter((r) => !r[0].startsWith(prefix)) : [];
if (before && before.price_date !== date) throw new Error('الملف فيه تاريخ سعر واحد: ' + before.price_date);
const market = JSON.parse(fs.readFileSync(new URL('../data/market.json', import.meta.url))).items;
const NOISE = new Set(('tab tabs tablet tablets cap caps capsule capsules film coated fct pieces piece amp amps ampoule ampoules vial vials syrup syr susp suspension solution sol soln oral for inj injection infusion powder pwd inf the and with prefilled pref syringe syringes pen pens cartridge cartridges ' +
  'topical spray cream oint ointment gel lotion drops drop eye ear nasal vaginal vag supp supps sachet sachets sach granules dose doses unit units ext rel release odf effervescent eff mg ml gm mcg new').split(' '));
const core = (s) => [...new Set((String(s).toLowerCase().match(/[a-z]{2,}/g) || []).filter((w) => w.length > 2 && !NOISE.has(w)))].sort().join(' ');
// 🩹 23/12/2026 للمادة بس: «Co-Aprovel» مش «Aprovel» و«Elica-M» مش «Elica» ← الحروف القصيرة جزء من الاسم، ماعدا الوحدات وطريقة الإعطاء
const SHORT = new Set('mg ml gm gr mcg iu im iv sc fc cr sr xr mr er xl la dr ec eg cc sd pd gs ge usp bp ph no of to in at by or mm cm pc st nd rd kg lt oz'.split(' '));
const ingKey = (n) => { const c = core(n), x = [...new Set((String(n).toLowerCase().replace(/\d+(\.\d+)?\s*(mg|ml|gm|g|l|mcg|iu|%)\b/g, ' ').replace(/\b[a-z]\.\s?[a-z]\.([a-z]\.?)?/g, ' ').match(/(?<![a-z])[a-z]{1,2}(?![a-z])/g) || []).filter((w) => !SHORT.has(w)))].sort().join(' '); return c && x ? `${c}|${x}` : c; };
// المادة من صنف بنفس الاسم التجاري بالظبط (تركيز أو عبوة تانية)، بشرط كل اللي بنفس الاسم متفقين على مادة واحدة. أي خلاف = فاضية
const ingOf = new Map();
const put = (n, ing) => { const k = ingKey(n); if (!k || !ing) return; if (!ingOf.has(k)) ingOf.set(k, new Set()); ingOf.get(k).add(ing.toLowerCase().replace(/\([^)]*\)|\d+(\.\d+)?\s*(mg|mcg|gm|%|iu)/g, '').replace(/[^a-z+]+/g, ' ').trim()); };
const raw = new Map();
for (const [en, , ing] of market) { put(en, ing); if (ing) raw.set(ingKey(en), ing); }
for (const it of items) if (it.type === 'drug' && /^[\x20-\x7e]+$/.test(it.active_ingredient || '')) { put(it.name_en, it.active_ingredient); if (!raw.has(ingKey(it.name_en))) raw.set(ingKey(it.name_en), it.active_ingredient); }
const tidyAr = (s) => s.replace(/[\u200b-\u200f\u202a-\u202e\u0640]/g, '').replace(/لا ?يرتجع|نقد[يى]( موزع)?|(ب)?سعر جديد|شكل جديد|-?\s*new look/gi, ' ').replace(/(\d)([ء-ي])/g, '$1 $2').replace(/([ء-ي])(\d)/g, '$1 $2').replace(/\s+/g, ' ').replace(/^[\s\-.]+|[\s\-(]+$/g, '');
const tidyEn = (s) => { let t = s.replace(/[ء-ي]+/g, ' ').replace(/\s+/g, ' ').trim(); if (s.length >= 39) t = t.replace(/\s\S*$/, '').replace(/[\s\d(+\-,.&]+$/, ''); return /[a-z]{2}/i.test(t) ? t : ''; }; // اسم المورد الإنجليزي بيتقص عند 40 حرف
const CARE = /shampoo|hair|soap|deo|wash|sun|spf|perfum|whiten|moistur|brush|mascara|lip|diaper|wipe|serum|scrub|toner|cleans|lash|contour|gummies|jelly|biotin|protein|creatin|panthen|retinol|body|facial|omega|collagen|vitamin|milk|protein|cereal|cerelac|hero|mask|glove|syringe|bandage|plaster|condom|strip|device|now food|limitless/i;
const isMed = (o) => o.u ? o.u === 'Medicines' : !CARE.test(o.n) && (/\d\s*(mg|mcg|iu|i\.u|%)|vial|\bamp|supp\b|eye|nasal|inhal|ophth|vag|\binj|\bi\.?[mv]\b|susp\b|infusion|\binf\b/i.test(o.n) || (ingOf.get(ingKey(o.n))?.size === 1));
// اسم البوابة فيه أكواد جملة وفرع (*48، WS، MEAP، Booth) ولام-ألف متوصلة، والعربي أحيانًا مقلوب أو مش اسم ← نعرض الإنجليزي
const cleanP = (o) => {
  const n = o.n.normalize('NFKC').replace(/((?:ml|ct|gm|g|pcs)\)?)\s+\d{5,6}\s*$/i, '$1').replace(/\(discount\)/i, ' ').replace(/\((k|mt|n|bc|booth|amazon|lm|local|cc)\)/gi, ' ').replace(/(ml|gm|gr|g|l|pcs|litre|sh|mg)\s*\*\s*(6|8|12|18|20|24|30|36|48|60|72|96)\s*$/i, '$1').replace(/([a-zء-ي)])\s*\*\s*(12|24|36|48|72|96|288)\s*$/i, '$1').replace(/\b(0?0?\d{7,})\b|\b(ws|meap?|mena|psp|fg|eg)\b\s*$/gi, ' ').replace(/\{[^}]*\}?|booth\s*$/gi, ' ').replace(/\s+/g, ' ').replace(/^[\s.,\-*]+|[\s.,\-*(]+$/g, '').replace(/\b(ws|meap?|mena)$/i, '').trim().replace(/((?:ml|ct|gm|g|pcs)\)?)\s+\d{5,6}$/i, '$1');
  const arOnly = /[ء-ي]{2}/.test(n), raw = arOnly ? o.n : /^.{29,30}$/.test(o.a) ? o.a.replace(/\s\S*$/, '') : o.a; // العربي بيتقص عند 30 حرف
  let a = raw.replace(/([\ufef5-\ufefc]) /g, '$1').normalize('NFKC').replace(/^\s*1\s+(?=[ء-ي])/, '').replace(/\s*\*\s*(12|24|36|48|72|96|288)\s*$/, '').replace(/\(?(booth|mt|k|n)\)?\s*$/i, '').replace(/\s+/g, ' ').replace(/^[\s.,\-*]+|[\s.,\-*(]+$/g, '').trim();
  if (!arOnly && (a.length < 4 || !/^[ء-ي]{2}/.test(a) || /[a-z]\)?[ء-ي]|[ء-ي][a-z]/i.test(a))) a = '';
  // العربي مقلوب أو ناقص العلامة: «5.228» = 228.5، «100/150» = 150/100، «9%» = 0.9%، «2 مجم» = 2 GM ← الرقم من الإنجليزي
  const en = n.replace(/(\d),(\d)/g, '$1.$2').replace(/(^|[^\d])\.(\d)/g, '$10.$2'), has = (x) => new RegExp('(?<![\\d.])' + x.replace(/\./g, '\\.') + '(?![\\d]|\\.\\d)').test(en);
  if (!arOnly) a = a.replace(/(\d+)([./])(\d+)/g, (m, p, d, q) => (!has(m) && has(q + d + p) ? q + d + p : m)).replace(/(?<![\d.])(\d+)\s*%/g, (m, p) => (!has(p) && has('0.' + p) ? '0.' + p + '%' : m));
  if (!arOnly && /\d\s*(gm|g|gr)\b/i.test(n) && !/mg|mcg/i.test(n)) a = a.replace(/(\d\s*)(مجم|ملج|مج)(?![ء-ي])/g, '$1جم');
  const cnt = /(\d+)(\s*(?:tab|cap|قرص|اقراص|أقراص|كبسول))/i, ce = n.match(cnt), ca = a.match(cnt); // عدد القرص فى العربي غير الإنجليزي (رومانتيجرا 4 و8)
  if (!arOnly && ce && ca && ce[1] !== ca[1] && /\d\s*mg/i.test(n) && !/stra?i?p/i.test(n)) a = a.replace(cnt, `${ce[1]}$2`);
  return { ...o, n: arOnly ? '' : n, a };
};
const why = {}, drop = (k) => { why[k] = (why[k] || 0) + 1; };
const out = [], seen = new Set();
for (const o0 of JSON.parse(fs.readFileSync(src, 'utf8')).fresh) {
  const o = prefix ? cleanP(o0) : o0;
  if (!(o.pr > 1)) { drop('سعر رمزي'); continue; }
  if (/^\s*%/.test(o.a)) { drop('عرض خصم'); continue; }
  const swap = !prefix && !/[ء-ي]{2}/.test(o.a) && /[ء-ي]{2}/.test(o.n);
  const en = swap ? o.a : prefix ? o.n : tidyEn(o.n), ar = tidyAr(swap ? o.n : o.a) || (prefix ? (en || o.n) : ''), med = isMed(o) ? 1 : 0;
  if (prefix && !/[a-zء-ي]{3}/i.test(ar)) { drop('اسم مش مفهوم'); continue; }
  const k = `${ar.replace(/\s/g, '')}|${o.pr}${prefix ? '|' + en.replace(/\W/g, '') : ''}`; if (seen.has(k)) { drop('مكرر عند المورد'); continue; } seen.add(k);
  const c = ingKey(o.n), ing = med && !(prefix && /^(extra|plus|forte|super|baby|kids|new|night|cold|max|zinc|omega|now|eva|vit|vitamin)\b[^a-z]*$/.test(c)) && ingOf.get(c)?.size === 1 ? raw.get(c) || '' : '';
  out.push([prefix + String(o.code).replace(/^0+/, ''), ar, en, ing.toUpperCase(), o.pr, med]); drop(med ? (ing ? 'أدوية بمادة' : 'أدوية من غير مادة') : 'عناية ومكملات ومستلزمات');
}
const added = out.length; out.push(...kept);
out.sort((a, b) => a[1].localeCompare(b[1], 'ar'));
if (new Set(out.map((r) => r[0])).size !== out.length) throw new Error('كود مكرر');
fs.writeFileSync(FILE, JSON.stringify({ price_date: date, fields: ['code', 'ar', 'en', 'ingredient', 'price', 'medicine'], items: out }).replace(/\],\[/g, '],\n['));
console.log('اتضاف', added, 'والإجمالي', out.length, why);
