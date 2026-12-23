// 🆕 23/12/2026 المرحلة 2 من دليل الأدوية (SPEC-drug-guide.md): باقي أدوية السوق من ملف Drug Eye ← data/market.json
// node tools/build-market.mjs <egyptian-drugs.csv> <تاريخ الأسعار YYYY-MM-DD>
// بيشيل: الملغي، غير المتوفر (N/A)، المستورد غير القانوني، الكوزمتكس، اللي من غير مادة، وأي صنف موجود فى كتالوج كوانيني.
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
function sim(a, b) { // Levenshtein ratio
  const m = a.length, n = b.length; if (!m || !n) return 0;
  let p = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) { const c = [i]; for (let j = 1; j <= n; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = c; }
  return 1 - p[n] / Math.max(m, n);
}
const formOk = (a, b) => a === b || a === '?' || b === '?';
const strengthOf = (s) => (String(s || '').toLowerCase().replace(/(\d),(\d{3})\b/g, '$1$2').match(/(\d+(?:\.\d+)?)\s*(?:mg|gm|g|mcg|%|i\.?u)?/) || [])[1] || '';

const BAD_NAME = /cancel|\bn\s*\/\s*a\b|illegal|import|veterin/i;
const COSMETIC = /SKIN|HAIR|SUN ?BLOCK|SUNSCREEN|ORAL CARE|TOOTH|WHITENING|MOISTUR|COSMETIC|MAKE ?UP|SOAP|SHAMPOO|DEODOR|EYE CONTOUR|VAGINAL WASH|SWEETENER|BABY CARE|DIAPER|PERFUM|ANTI-?AG(E|ING)|WEIGHT LOSS|SEXUAL TONIC|MEDICAL DEVICE|HAEMODIALYSIS/i;
const [h, ...raw] = parseCsv(fs.readFileSync(csvPath, 'utf8'));
const rows = raw.filter((r) => r.length === h.length).map((r) => Object.fromEntries(h.map((k, i) => [k, r[i].trim()])));
const why = {}, drop = (k) => { why[k] = (why[k] || 0) + 1; };
const ours = new Map();
for (const it of items) { const p = parse(it.name_en), k = p.brand.slice(0, 2); if (p.brand) { if (!ours.has(k)) ours.set(k, []); ours.get(k).push({ p, st: strengthOf(it.strength) || strengthOf(it.name_en) }); } }
// نفس الدوا بالظبط وأول كلمة فى الاسم واحدة = عندنا، مهما كان باقي الاسم مكتوب إزاي (3 Fly، Chartoreg Co)
const word = (s) => (String(s).toLowerCase().match(/[a-z]{3,}/) || [''])[0];
const oursKeyWord = new Set(items.map((it) => `${identOf(it).key}~${word(it.name_en)}`));
const out = [], seen = new Set();
for (const x of rows) {
  const name = x.commercial_name_en.replace(/\s+/g, ' ').trim(), price = +x.price_egp;
  if (BAD_NAME.test(name)) { drop('ملغي/غير متوفر/مستورد غير قانوني'); continue; }
  if (!x.scientific_name || /^[.\-]+$/.test(x.scientific_name)) { drop('من غير مادة'); continue; }
  if (x.route === 'SOAP' || COSMETIC.test(x.drug_class)) { drop('كوزمتكس/مش دوا'); continue; }
  if (!(price > 0)) { drop('من غير سعر'); continue; }
  const k = marketId(name); if (seen.has(k)) { drop('مكرر'); continue; } seen.add(k);
  const p = parse(name), st = strengthOf(name);
  // نفس الاسم التجاري ونفس الأرقام، أو نفس الاسم ونفس التركيز بعبوة تانية، أو اسم قريب جدًا بنفس الأرقام = عندنا
  const dup = (ours.get(p.brand.slice(0, 2)) || []).some((o) => formOk(o.p.form, p.form) && (o.p.brand === p.brand ? o.p.nums === p.nums || o.st === st || !o.p.nums
    : (o.p.nums && o.p.nums === p.nums && sim(o.p.brand, p.brand) >= 0.82)));
  const key = identify({ type: 'drug', name_en: cleanName(name), active_ingredient: cleanIngredient(x.scientific_name), form: '', strength: '', usage: '', price }).key;
  if (dup || (key && oursKeyWord.has(`${key}~${word(name)}`))) { drop('موجود عندنا'); continue; }
  out.push([name, x.commercial_name_ar, x.scientific_name.replace(/\s+/g, ' '), x.route, price]);
}
out.sort((a, b) => a[0].localeCompare(b[0], 'en'));
fs.writeFileSync(new URL('../data/market.json', import.meta.url), JSON.stringify({ source: 'Drug Eye', price_date: date, fields: ['en', 'ar', 'ingredient', 'route', 'price'], items: out }).replace(/\],\[/g, '],\n['));
console.log('الملف', rows.length, '← اتضاف', out.length, why);
