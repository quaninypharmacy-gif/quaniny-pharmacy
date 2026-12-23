// 🆕 23/12/2026 المرحلة 2 من دليل الأدوية (SPEC-drug-guide.md): باقي أدوية السوق من ملف Drug Eye ← data/market.json
// node tools/build-market.mjs <egyptian-drugs.csv> <تاريخ الأسعار YYYY-MM-DD>
// 🆕 24/12/2026 قرار الصيدلي: الدليل فيه كل حاجة (اللي بيدوّر ومايلاقيش بيفقد الثقة). الملغي/غير المتوفر/المستورد غير المسجل بحالته ومن غير سلة،
// والعناية واللي من غير مادة من غير بدائل. بيتشال بس الموجود فى كتالوج كوانيني والمكرر.
import fs from 'node:fs';
import { items, identOf } from '../lib/catalog/data.mjs';
import { identify } from '../lib/catalog/alternatives.mjs';
import { cleanName, cleanIngredient, marketId } from '../lib/catalog/market-clean.mjs';
const [, , csvPath, date] = process.argv;
if (!csvPath || !/^\d{4}-\d\d-\d\d$/.test(date || '')) throw new Error('node tools/build-market.mjs <csv> <YYYY-MM-DD>');

function parseCsv(t) {
  const rows = []; let r = [], f = '', q = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (q) { if (c === '"') { if (t[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
    else if (c === '"') q = true;
    else if (c === ',') { r.push(f); f = ''; }
    else if (c === '\n') { r.push(f.replace(/\r$/, '')); rows.push(r); r = []; f = ''; }
    else f += c;
  }
  if (f || r.length) { r.push(f); rows.push(r); }
  return rows;
}
const FORMS = [
  ['supp', /\bsupp\w*/], ['vag', /\b(vag\w*|pessar\w*|ovul\w*)/], ['eye', /\b(eye|ophth?\w*|ear|otic)\b/], ['nasal', /\bnasal\b/],
  ['sach', /\b(sach\w*|granules?|effer\w*|eff)\b/], ['inj', /\b(vials?|amp\w*|inj\w*|syringes?|pens?|cartridges?|infusion|i\.?v|i\.?m)\b/],
  ['cream', /\bcream\b/], ['oint', /\boint\w*/], ['gel', /\bgel\b/], ['spray', /\b(spray|inhal\w*|aerosol)\b/], ['shampoo', /\bshampoo\b/],
  ['lotion', /\b(lotion|solution|sol)\b/], ['liq', /\b(syrup|syr|susp\w*|elixir|drops?)\b/], ['cap', /\b(cap\w*|softgel\w*)\b/], ['tab', /\b(tabs?|tablets?|f\.?c\.?t|pieces?|caplets?|lozenges?|orodisp\w*|odf|films?)\b/],
];
const NOISE = new Set(('tab tabs tablet tablets cap caps capsule capsules f c fc fct ft t s r sr xr er mr cr e ec o d od odt film films coated scored scor chewable chew eff effervescent effer orodispersible disp ' +
  'orodispersable dispersable dispersible pieces piece plaster topical unit softgel softgels soft gelatin gel hard syrup syr susp suspension oral powder pd for solution sol iv im sc inj injection infusion vial vials amp amps ampoule ampoules prefilled pre filled syringe syringes pen pens cartridge ' +
  'cream oint ointment lotion spray nasal eye ear drops drop ophthalmic topical vaginal vag supp suppositories supps sachet sachets sach granules gran mg gm g mcg ug ml l iu i u meq mmol per dose doses the and of with n a new old').split(' '));
const conv = (n, u) => {
  n = parseFloat(n); u = (u || '').toLowerCase();
  if (/^(g|gm|gms|gram)$/.test(u)) return n * 1000;
  return n;
};
function parse(name) {
  let s = String(name || '').toLowerCase().replace(/(\d),(\d{3})\b/g, '$1$2').replace(/i\.\s?u\.?/g, 'iu').replace(/m\.\s?u\.?/g, 'mu');
  s = s.replace(/\b([hs])\.\s?g\.?/g, ' ').replace(/f\.\s?c\.(\s?t\.)?/g, ' fc ').replace(/\bi\.\s?[mv]\.?/g, ' inj ').replace(/\b10\.000\b/g, '10000');
  const form = (FORMS.find(([, re]) => re.test(s.replace(/(\d)([a-z])/g, '$1 $2'))) || ['?'])[0];
  const nums = [];
  s = s.replace(/(\d+(?:\.\d+)?)\s*(mg|gms|gm|g|mcg|ug|ml|iu|%)?/g, (m, n, u) => { nums.push(+conv(n, u).toFixed(4)); return ' '; });
  const brand = s.replace(/[^a-z\s]/g, ' ').split(/\s+/).filter((w) => w && !NOISE.has(w));
  return { form, nums: [...new Set(nums)].filter((x) => x !== 1).sort((a, b) => a - b).join('|'), brand: brand.join(''), first: brand[0] || '' };
}
const formOk = (a, b) => a === b || a === '?' || b === '?';
const strengthOf = (s) => (String(s || '').toLowerCase().replace(/(\d),(\d{3})\b/g, '$1$2').match(/(\d+(?:\.\d+)?)\s*(?:mg|gm|g|mcg|%|i\.?u)?/) || [])[1] || '';

// الحالة مكتوبة فى آخر الاسم. 1 غير متوفر · 2 لسه مانزلش · 3 ملغي · 4 مستورد غير مسجل
const STATUS = [[/\(\s*n\s*\/\s*a\s*yet\s*\)/i, 2], [/\(\s*n\s*\/\s*a\s*\)/i, 1], [/\(\s*cancel\w*\s*\)/i, 3], [/\(\s*illegal\s*import\s*\)/i, 4]];
// أدوية حقيقية الملف مصنفها «منشط» أو «شعر» أو «تخسيس»: دوا عادي مش عناية
const MEDICINE = /SILDENAFIL|TADALAFIL|VARDENAFIL|AVANAFIL|UDENAFIL|DAPOXETINE|ORLISTAT|MINOXIDIL|FINASTERIDE|DUTASTERIDE/i;
const COSMETIC = /SKIN|HAIR|SUN ?BLOCK|SUNSCREEN|ORAL CARE|TOOTH|WHITENING|MOISTUR|COSMETIC|MAKE ?UP|SOAP|SHAMPOO|DEODOR|EYE CONTOUR|VAGINAL WASH|SWEETENER|BABY CARE|DIAPER|PERFUM|ANTI-?AG(E|ING)|WEIGHT LOSS|SEXUAL TONIC|MEDICAL DEVICE|HAEMODIALYSIS/i;
const [h, ...raw] = parseCsv(fs.readFileSync(csvPath, 'utf8'));
const rows = raw.filter((r) => r.length === h.length).map((r) => Object.fromEntries(h.map((k, i) => [k, r[i].trim()])));
const why = {}, drop = (k) => { why[k] = (why[k] || 0) + 1; };
const ours = new Map();
for (const it of items) { const p = parse(it.name_en), k = p.brand.slice(0, 2); if (p.brand) { if (!ours.has(k)) ours.set(k, []); ours.get(k).push({ p, powder: /powder/i.test(it.name_en) && !/susp|syrup|oral/i.test(it.name_en), st: strengthOf(it.strength) || strengthOf(it.name_en) }); } }
// نفس الدوا بالظبط وأول كلمة فى الاسم واحدة = عندنا، مهما كان باقي الاسم مكتوب إزاي (3 Fly، Chartoreg Co)
const word = (s) => (String(s).toLowerCase().match(/[a-z]{3,}/) || [''])[0];
const oursKeyWord = new Set(items.map((it) => `${identOf(it).key}~${word(it.name_en)}`));
const out = [], seen = new Set();
const statusOf = (n) => (STATUS.find(([re]) => re.test(n)) || [])[1] || 0;
rows.sort((a, b) => !!statusOf(a.commercial_name_en) - !!statusOf(b.commercial_name_en)); // المتوفر الأول: لو نفس الاسم متوفر وملغي، المتوفر يكسب
for (const x of rows) {
  const status = statusOf(x.commercial_name_en), price = +x.price_egp;
  const name = STATUS.reduce((s, [re]) => s.replace(re, ' '), x.commercial_name_en).replace(/\s+/g, ' ').trim();
  const ingredient = /^[.\-\s]*$/.test(x.scientific_name) ? '' : x.scientific_name.replace(/\s+/g, ' ');
  const care = (x.route === 'SOAP' || COSMETIC.test(x.drug_class)) && !MEDICINE.test(ingredient) ? 1 : 0;
  if (!(price > 0)) { drop('من غير سعر'); continue; }
  const k = marketId(name); if (seen.has(k)) { drop('مكرر'); continue; } seen.add(k);
  const p = parse(name), st = strengthOf(name);
  // نفس الاسم التجاري (ونفس الأرقام أو التركيز) = عندنا. الاسم «القريب» مايكفيش: Cefazone غير Cefaxone، ومين يدوّر عليه لازم يلاقيه
  const dup = (ours.get(p.brand.slice(0, 2)) || []).some((o) => o.p.brand === p.brand && formOk(o.p.form, p.form) && o.powder === /topical powder|dusting/i.test(name) && (o.p.nums === p.nums || o.st === st || !o.p.nums));
  const key = identify({ type: 'drug', name_en: cleanName(name), active_ingredient: cleanIngredient(ingredient), form: '', strength: '', usage: '', price }).key;
  if (dup || (key && oursKeyWord.has(`${key}~${word(name)}`))) { drop('موجود عندنا'); continue; }
  drop(['متاح', 'غير متوفر', 'لسه مانزلش', 'ملغي', 'مستورد غير مسجل'][status] + (care ? ' (عناية)' : ingredient ? '' : ' (من غير مادة)'));
  out.push([name, x.commercial_name_ar, ingredient, x.route, price, status, care]);
}
out.sort((a, b) => a[0].localeCompare(b[0], 'en'));
fs.writeFileSync(new URL('../data/market.json', import.meta.url), JSON.stringify({ source: 'Drug Eye', price_date: date, fields: ['en', 'ar', 'ingredient', 'route', 'price', 'status', 'care'], items: out }).replace(/\],\[/g, '],\n['));
console.log('الملف', rows.length, '← اتضاف', out.length, why);
