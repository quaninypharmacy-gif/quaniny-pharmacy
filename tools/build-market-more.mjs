// 🆕 23/12/2026 أصناف زيادة للدليل من قايمة موزع أدوية (موافقة الصيدلي على المصدر) ← data/market-more.json
// node tools/build-market-more.mjs <supplier-new.json> <تاريخ الأسعار YYYY-MM-DD>
// الدخل: الأصناف اللي اتقارنت ومش موجودة فى كوانيني ولا فى market.json (سكريبتات المقارنة برة الريبو: drug-guide-trial/scripts/supplier-new-*.cjs).
// مابنّقلش وصف المورد ولا أي جرعة: الاسم والسعر والمادة الفعالة بس.
import fs from 'node:fs';
import { items } from '../lib/catalog/data.mjs';
const [, , src, date] = process.argv;
if (!src || !/^\d{4}-\d\d-\d\d$/.test(date || '')) throw new Error('node tools/build-market-more.mjs <json> <YYYY-MM-DD>');
const market = JSON.parse(fs.readFileSync(new URL('../data/market.json', import.meta.url))).items;
const NOISE = new Set(('tab tabs tablet tablets cap caps capsule capsules film coated fct pieces piece amp amps ampoule ampoules vial vials syrup syr susp suspension solution sol soln oral for inj injection infusion powder pwd inf the and with prefilled pref syringe syringes pen pens cartridge cartridges ' +
  'topical spray cream oint ointment gel lotion drops drop eye ear nasal vaginal vag supp supps sachet sachets sach granules dose doses unit units ext rel release odf effervescent eff mg ml gm mcg new').split(' '));
const core = (s) => [...new Set((String(s).toLowerCase().match(/[a-z]{2,}/g) || []).filter((w) => w.length > 2 && !NOISE.has(w)))].sort().join(' ');
// المادة من صنف بنفس الاسم التجاري بالظبط (تركيز أو عبوة تانية)، بشرط كل اللي بنفس الاسم متفقين على مادة واحدة. أي خلاف = فاضية
const ingOf = new Map();
const put = (n, ing) => { const k = core(n); if (!k || !ing) return; if (!ingOf.has(k)) ingOf.set(k, new Set()); ingOf.get(k).add(ing.toLowerCase().replace(/\([^)]*\)|\d+(\.\d+)?\s*(mg|mcg|gm|%|iu)/g, '').replace(/[^a-z+]+/g, ' ').trim()); };
const raw = new Map();
for (const [en, , ing] of market) { put(en, ing); if (ing) raw.set(core(en), ing); }
for (const it of items) if (it.type === 'drug' && /^[\x20-\x7e]+$/.test(it.active_ingredient || '')) { put(it.name_en, it.active_ingredient); if (!raw.has(core(it.name_en))) raw.set(core(it.name_en), it.active_ingredient); }
const tidyAr = (s) => s.replace(/[\u200b-\u200f\u202a-\u202e\u0640]/g, '').replace(/لا ?يرتجع|نقد[يى]( موزع)?|(ب)?سعر جديد|شكل جديد|-?\s*new look/gi, ' ').replace(/(\d)([ء-ي])/g, '$1 $2').replace(/([ء-ي])(\d)/g, '$1 $2').replace(/\s+/g, ' ').replace(/^[\s\-.]+|[\s\-(]+$/g, '');
const tidyEn = (s) => { let t = s.replace(/[ء-ي]+/g, ' ').replace(/\s+/g, ' ').trim(); if (s.length >= 39) t = t.replace(/\s\S*$/, '').replace(/[\s\d(+\-,.&]+$/, ''); return /[a-z]{2}/i.test(t) ? t : ''; }; // اسم المورد الإنجليزي بيتقص عند 40 حرف
const why = {}, drop = (k) => { why[k] = (why[k] || 0) + 1; };
const out = [], seen = new Set();
for (const o of JSON.parse(fs.readFileSync(src, 'utf8')).fresh) {
  if (!(o.pr > 1)) { drop('سعر رمزي'); continue; }
  if (/^\s*%/.test(o.a)) { drop('عرض خصم'); continue; }
  const swap = !/[ء-ي]{2}/.test(o.a) && /[ء-ي]{2}/.test(o.n);
  const ar = tidyAr(swap ? o.n : o.a), en = swap ? o.a : tidyEn(o.n), med = o.u === 'Medicines' ? 1 : 0;
  const k = `${ar.replace(/\s/g, '')}|${o.pr}`; if (seen.has(k)) { drop('مكرر عند المورد'); continue; } seen.add(k);
  const c = core(o.n), ing = med && ingOf.get(c)?.size === 1 ? raw.get(c) || '' : '';
  out.push([String(o.code).replace(/^0+/, ''), ar, en, ing.toUpperCase(), o.pr, med]); drop(med ? (ing ? 'أدوية بمادة' : 'أدوية من غير مادة') : 'عناية ومكملات ومستلزمات');
}
out.sort((a, b) => a[1].localeCompare(b[1], 'ar'));
if (new Set(out.map((r) => r[0])).size !== out.length) throw new Error('كود مكرر');
fs.writeFileSync(new URL('../data/market-more.json', import.meta.url), JSON.stringify({ price_date: date, fields: ['code', 'ar', 'en', 'ingredient', 'price', 'medicine'], items: out }).replace(/\],\[/g, '],\n['));
console.log('اتضاف', out.length, why);
