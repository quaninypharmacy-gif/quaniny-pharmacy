// 🆕 29/12/2026 الحمل والرضاعة: بيبني data/medawix-pregnancy.json من خانات نشرات FDA (openFDA، CC0).
// node tools/medawix-pregnancy.mjs <فولدر الخام> [--print]
// القاعدة: نص النشرة بالحرف، ومفيش «آمن» ولا حرف A/B/C (FDA لغتها 2015). warn = النشرة نفسها كاتبة ممنوع/اتجنب/وقّف، والجملة دي بتظهر الأول.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
const { keys, names } = JSON.parse(readFileSync(new URL('../data/medawix-interactions.json', import.meta.url), 'utf8'));
// «IQ < 70 … >5%» مش وسم HTML: كانت بتقص 13 ألف حرف من نشرة الفالبروات ومعاهم الرضاعة كلها
const clean = (t) => String(t || '').replace(/<\/?[a-z][a-z0-9]*(\s[^<>]*)?\/?>/gi, ' ').replace(/[\u00ad\ufffd]/g, '').replace(/\[\s*s\s?ee[^\]]*\]/gi, '').replace(/\(\s*(see[^)]*|\d+(\.\d+)?(\s*,\s*\d+(\.\d+)?)*)\s*\)/gi, '').replace(/\[ MODIFIED \]/g, '').replace(/\s+/g, ' ').replace(/ ([.,;:])/g, '$1').replace(/ \($/, '.').replace(/\.\.(?!\.)/g, '.').trim();
const split = (t) => t.replace(/\b(e\.g|i\.e|vs|approx|U\.S|Dr|St)\./g, (m) => m.replace(/\./g, '\u0001')).split(/(?<=[.!?])\s+(?=[A-Z])/).map((s) => s.replace(/\u0001/g, '.').trim()).filter(Boolean);
const HEAD = /^(8\.\d )?(use in )?(pregnancy|lactation|nursing mothers|breast-?feeding)( category [abcdx])?[.:]? ?/i;
const NEXT = /8\.\d{1,2}\s*(Labor|Lactation|Nursing|Females|Pediatric|Geriatric|Renal|Hepatic|Impaired|Patients|Gender|Race|Sex|Use in|Other|CYP|Mild|Asthma|Poor)/; // ساعات لازقة فى اللي قبلها: «condition.8.4Pediatric»
function section(t, from, to) { const i = t.search(from); if (i < 0) return ''; const r = t.slice(i), j = r.slice(12).search(to); return j < 0 ? r : r.slice(0, j + 12); }
function summary(t) { // Risk Summary لوحده لو موجود، من غير نسب «background risk» العامة
  let s = t.replace(HEAD, '').replace(/(Teratogenic Effects[.:]? ?)?Pregnancy Category [ABCDX](?: \([^)]*\))?[.:]? ?/gi, '').replace(/^(Pregnancy )?Teratogenic Effects[.:]? ?/i, '').replace(/^[–-]\s*Teratogenic Effects\s*/i, ''); const m = s.match(/Risk Summary:? /i); if (m) s = s.slice(m.index + m[0].length);
  const end = s.slice(40).search(/\b(Clinical Considerations|Human Data|Animal Data|Data (Human|Animal)|Disease-Associated|Fetal\/Neonatal|Labor or Delivery|Teratogenic Effects Risk)\b|(?<=[.)])\s*Data\s+(?=[A-Z])/); if (end >= 0) s = s.slice(0, end + 40);
  return split(s.trim()).filter((x) => !/background risk|general population|2(%)? to 4%|15(%)? to 20%/i.test(x) && x.length > 15);
}
// الملخص اللي قبل 5.1 نقط لازقة فى بعض (ريفاروكسابان طلع «not recommended» بتاعة صمامات القلب) ← نبدأ من 5.1 ونشيل عنوان الفقرة
const body = (t) => { const i = t.search(/\b5\.1 [A-Z]/); return (i > 0 ? t.slice(i) : t).split(/\s(?=\d{1,2}\.\d{1,2} [A-Z])/).map((x) => x.replace(/^\d{1,2}\.\d{1,2} (Embryo-?\s?fetal Toxicity|Fetal Toxicity) /i, '').replace(/^8 USE IN SPECIFIC POPULATIONS /i, '')); };
// ملخص قسم 8 («Pregnancy: Not recommended.») كل فئة سطر لوحدها، عشان «Avoid» بتاعة الكبد ماتتحسبش على الحمل
const top = (u) => u.slice(0, Math.max(0, u.search(/\b8\.1 Pregnancy/))).replace(/^8 USE IN SPECIFIC POPULATIONS /i, '').replace(/^Refer below subsections /i, '').split(/\s*•\s*|\s(?=(?:Pregnancy|Pregnant patients|Lactation|Nursing Mothers|Pediatrics?|Geriatrics?|Hepatic|Renal|Females|Severe|Moderate)[A-Za-z ,]{0,60}:)/).map((x) => x.trim()).filter(Boolean).map((x) => x.replace(/(?<![.!?])$/, '.'));
const ANIMAL = /\b(animal|rats?|rabbits?|mice|monkeys?)\b/i;
// 3 = ممنوع، 2 = اتجنب/مش مستحسن/وقّف، 1 = ممكن يضر الجنين. جملة عن الحيوانات من غير توصية = صفر
const RULE = { p: [/contraindicated/i, /\bavoid(ed)?\b|not recommended|do not use|not to use|should not be (used|taken|given)|not indicated for use in pregnan|should be discontinued during pregnancy|discontinue[^.]*(as soon as|pregnancy is (recognized|detected))/i, /(can|may) cause (embryo-?\s?)?fetal (harm|toxicity)|may cause harm when administered to a pregnan|increase the risks? (for|of) (fetal|congenital)/i],
  l: [/contraindicated/i, /not recommended|\bavoid(ed)?\b|should not (breast|nurse|be used|be taken)|(instruct|advise)[^.]*not (to )?breast|do not breast|do not use\b[^.]*(nursing|breast)|should stop nursing|discontinue nursing or discontinue|pump(ing)? and discard/i] };
function level(k, x) { if (SOFT.test(x)) return 0; for (let i = 0; i < RULE[k].length; i++) if (RULE[k][i].test(x) && !(i === 2 && ANIMAL.test(x) && !/based on|pregnant wom/i.test(x))) return 3 - i; return 0; }
const ADVICE = /\bcaution\b|\bshould (be|only|not)\b|\bmonitor\b|\badvise\b|consider (alternative|discontinu|pump)|justifies the potential risk|may (choose|consider)/i;
const SOFT = /decision should be made|whether to discontinue|\bweigh\b|taking into account|not necessarily|alcohol|not pregnant and do not use|preoperative|have not (established|found|identified)|not established|unknown whether/i;
export function build(raw) {
  const u = clean(raw.use_in_specific_populations?.[0]), out = {};
  let P = section(u, /\b8\.1 Pregnancy/, NEXT) || clean(raw.pregnancy?.[0]);
  let L = section(u, /\b8\.2 Lactation/, NEXT) || section(u, /\b8\.3 Nursing Mothers/, NEXT) || clean(raw.nursing_mothers?.[0]);
  const nm = P.search(/Nursing Mothers/i); if (nm > 40) { L = L || P.slice(nm); P = P.slice(0, nm); } // نشرات قديمة حاطة الاتنين فى خانة واحدة
  if (!L) L = (P.match(/If pregnant or breast-?feeding, [^.]*\./i) || [''])[0]; // نشرات OTC: جملة واحدة للاتنين (أسبرين، ديفينهيدرامين)
  const both = clean(raw.pregnancy_or_breast_feeding?.[0]);
  for (const [k, t] of [['p', P], ['l', L]]) {
    let s = t ? summary(t) : both ? split(both.replace(/^if pregnant/i, 'If pregnant')) : []; if (!s.length) continue;
    const word = k === 'p' ? /pregnan|fetal|fetus/i : /breast|nursing|lactat|milk/i;
    const extra = (t ? [raw.boxed_warning, raw.contraindications] : []).flatMap((x) => split(clean(x?.[0]))).filter((x) => word.test(x) && level(k, x) && x.length < 420);
    // نشرات قديمة: خانة الحمل من غير تحذير، والتحذير نفسه فى Warnings (دوكسيسيكلين، أتينولول)
    if (t && (s.join(' ').length < 150 || ![...s, ...extra].some((x) => level(k, x)))) extra.push(...[raw.warnings?.[0], raw.warnings_and_cautions?.[0]].flatMap((x) => body(clean(x))).concat(top(u)).flatMap(split).filter((x) => (k === 'p' ? word : /breast-?\s?(feed|fed|milk)|nursing|lactating/i).test(x) && level(k, x) && x.length < 420).slice(0, 3));
    const strong = [...s, ...extra].map((x, n) => [level(k, x), -n, x]).filter((x) => x[0]).sort((x, y) => y[0] - x[0] || y[1] - x[1]).map((x) => x[2]);
    const at = strong.length ? s.indexOf(strong[0]) : -1, first = strong.length ? [...(at > 0 && /^(because of (this|these)|therefore|alternatively|in addition|however)/i.test(strong[0]) ? [s[at - 1]] : []), strong[0]] : []; // «Because of these risks» من غير الجملة اللي قبلها مالهاش معنى
    const rest = s.filter((x) => !first.includes(x) && !/^See WARNINGS/i.test(x)); let q = [...first], n = q.join(' ').length;
    while (rest.length && (n < 60 || n + rest[0].length <= 560)) { q.push(rest[0]); n += rest.shift().length; }
    // جملة فيها نصيحة (استعمله بحذر، راقب، وقّفه قبل الولادة) ماتستخباش تحت «باقي الكلام»
    const tip = rest.filter((x) => ADVICE.test(x) && !/benefits of breast-?feeding should/i.test(x)); let main = q.join(' '); if (tip.length) main += (rest[0] === tip[0] ? ' ' : ' … ') + tip.join(' … ');
    // «راقبي الرضيع لكذا» مكتوبة تحت Clinical Considerations، وهي أهم سطر عملي للمرضعة ← لازم تبان
    const cc = k === 'l' && t ? split((t.match(/Clinical Considerations:?\s*(.*?)(?=\bData\s+[A-Z]|$)/) || ['', ''])[1]).map((x) => x.replace(/^Monitoring for adverse reactions /i, '')).filter((x) => /infant|neonat|milk|breast/i.test(x) && /monitor|pump and discard|should be discontinued|withdrawal symptoms/i.test(x) && !main.includes(x)) : [];
    if (cc.length) main += ' … ' + cc.join(' ');
    out[k] = { q: main, more: rest.filter((x) => !tip.includes(x)).join(' ').slice(0, 2600), warn: !!strong.length };
  }
  return out;
}
if (process.argv[1]?.endsWith('medawix-pregnancy.mjs')) {
  const dir = process.argv[2], items = {};
  for (const k of keys) { if (!existsSync(`${dir}/${k}.json`)) continue; const raw = JSON.parse(readFileSync(`${dir}/${k}.json`, 'utf8')), r = build(raw); if (r.p || r.l) items[k] = { d: raw.effective_time, id: raw.set_id, ...(raw.route && !raw.route.includes('ORAL') ? { inj: 1 } : {}), ...r }; }
  const o = { source: 'openFDA drug labels', license: 'CC0 1.0', built: new Date().toISOString().slice(0, 10), keys, names, items };
  writeFileSync(new URL('../data/medawix-pregnancy.json', import.meta.url), JSON.stringify(o));
  const V = Object.values(items); console.log('حمل', V.filter((x) => x.p).length, 'تحذير', V.filter((x) => x.p?.warn).length, '| رضاعة', V.filter((x) => x.l).length, 'تحذير', V.filter((x) => x.l?.warn).length, '| حجم', JSON.stringify(o).length);
  if (process.argv.includes('--print')) for (const k in items) for (const f of ['p', 'l']) if (items[k][f]) console.log((f === 'p' ? 'P ' : 'L ') + (items[k][f].warn ? '⛔ ' : '   ') + k + ': ' + items[k][f].q + (items[k][f].more ? ' …(+' + items[k][f].more.length + ')' : ''));
}
