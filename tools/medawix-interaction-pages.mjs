// 🆕 29/12/2026 صفحات «تداخلات كذا» على Medawix: بيجمع كل كلام النشرات عن المادة (نشرتها + نشرات غيرها) كامل من غير القص بتاع شاشة روشتتي.
// node tools/medawix-interaction-pages.mjs <فولدر الخام>
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { SKIP, evidence } from './medawix-interactions.mjs';
const url = (f) => new URL('../data/' + f, import.meta.url), D = JSON.parse(readFileSync(url('medawix-interactions.json'), 'utf8')), conf = JSON.parse(readFileSync(url('medawix-interaction-pages.json'), 'utf8'));
const dir = process.argv[2], raw = {}; for (const k of D.keys) if (existsSync(`${dir}/${k}.json`)) raw[k] = JSON.parse(readFileSync(`${dir}/${k}.json`, 'utf8'));
const MAX = 620, short = (t) => (t.length <= MAX ? t : t.slice(0, MAX).replace(/\s\S*$/, '') + '…');
const quotes = {};
for (const { key } of conf.pages) { const by = new Map();
  for (const pair of Object.keys(D.pairs)) { const [a, b] = pair.split('|'); if (a !== key && b !== key) continue; const other = a === key ? b : a;
    for (const [from, about] of [[key, other], [other, key]]) { if (!raw[from] || SKIP.has(from + '>' + about)) continue; const e = evidence(raw[from], from, about); if (!e?.q) continue;
      const q = [from, short(e.q), e.title, from === key ? e.by : ''], id = JSON.stringify(q.slice(0, 3)); if (!by.has(id)) by.set(id, { from, q: q[1], title: q[2], with: [] }); by.get(id).with.push(other); } }
  quotes[key] = [...by.values()]; }
writeFileSync(url('medawix-interaction-quotes.json'), JSON.stringify({ source: D.source, license: D.license, built: D.built, quotes }));
for (const k in quotes) console.log(k, 'اقتباسات', quotes[k].length, 'مواد', new Set(quotes[k].flatMap((x) => x.with)).size);
