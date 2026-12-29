// 🆕 29/12/2026 صفحات «تداخلات كذا» على Medawix: بيجمع كل كلام النشرات عن المادة (نشرتها + نشرات غيرها) كامل من غير القص بتاع شاشة روشتتي.
// نفس أزواج روشتتي المتراجعة بالظبط (نفس الزوج ونفس النشرة)؛ أي زيادة أو نقص بيوقف التوليد.
// node tools/medawix-interaction-pages.mjs <فولدر الخام>
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { SKIP, evidence } from './medawix-interactions.mjs';
const url = (f) => new URL('../data/' + f, import.meta.url), D = JSON.parse(readFileSync(url('medawix-interactions.json'), 'utf8')), conf = JSON.parse(readFileSync(url('medawix-interaction-pages.json'), 'utf8'));
const dir = process.argv[2], raw = {}; for (const k of D.keys) if (existsSync(`${dir}/${k}.json`)) raw[k] = JSON.parse(readFileSync(`${dir}/${k}.json`, 'utf8'));
const MAX = 1300; // أطول من كده = النص المقصوص المتراجع بتاع روشتتي، لأن قص الآخر كان بيشيل اسم الدوا نفسه من القايمة
const texts = [], at = new Map(), idx = (t) => { if (!t) return -1; if (!at.has(t)) { at.set(t, texts.length); texts.push(t); } return at.get(t); };
const quotes = {}, bad = [];
for (const { key } of conf.pages) { const by = new Map();
  for (const [pair, seen] of Object.entries(D.pairs)) { const [a, b] = pair.split('|'); if (a !== key && b !== key) continue; const other = a === key ? b : a;
    for (const [from, about] of [[key, other], [other, key]]) { const known = seen.some((s) => s[0] === from), e = raw[from] && !SKIP.has(from + '>' + about) ? evidence(raw[from], from, about) : null, ok = !!e?.q && !e.neg;
      if (ok !== known) bad.push(`${from}>${about} ${ok ? 'زيادة' : 'ناقص'}`); if (!ok) continue;
      const q = e.q.length <= MAX ? e.q : D.texts[seen.find((s) => s[0] === from)[2]], id = [from, q, e.title].join('|'); if (!by.has(id)) by.set(id, [from, idx(q), idx(e.title), []]); by.get(id)[3].push(other); } }
  quotes[key] = [...by.values()]; }
if (bad.length) { console.error('مختلف عن المتراجع:', bad.length, bad.slice(0, 20)); process.exit(1); }
writeFileSync(url('medawix-interaction-quotes.json'), JSON.stringify({ source: D.source, license: D.license, built: D.built, texts, quotes }));
console.log('صفحات', conf.pages.length, 'اقتباسات', Object.values(quotes).reduce((s, l) => s + l.length, 0), 'نصوص', texts.length);
