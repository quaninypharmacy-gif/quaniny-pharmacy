// 31/12/2026 تاريخ آخر تغيير حقيقي لكل صنف ← <lastmod> فى products-sitemap.xml (data/catalog-dates.json).
// التشغيل بعد أي تعديل فى data/catalog.json أو catalog-overrides.json:  node tools/catalog-dates.mjs
//   أول مرة أو لإعادة البناء من تاريخ git كله (محتاج clone كامل):       node tools/catalog-dates.mjs --history
// كل صنف متسجل ببصمة بياناته + تاريخها. لو حد عدّل صنف ونسي يشغّل الأداة، البصمة مش هتطابق والخريطة هتسيبه من غير تاريخ، مش بتاريخ غلط.
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { stampOf } from '../lib/catalog/dates.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..'), OUT = join(ROOT, 'data/catalog-dates.json');
const FILES = ['data/catalog.json', 'data/catalog-overrides.json'];
const day = (d) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo' }).format(new Date(d));
const git = (...a) => execFileSync('git', a, { cwd: ROOT, maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'ignore'] }).toString();
const merge = (cat, ov) => { const by = (ov && ov.by_id) || {}; return cat.items.map((it) => (by[it.id] ? { ...it, ...by[it.id] } : it)); };

const dates = new Map(); // id → [بصمة، تاريخ]
const apply = (items, date) => { for (const it of items) { const s = stampOf(it), old = dates.get(it.id); if (!old || old[0] !== s) dates.set(it.id, [s, date]); } };

if (process.argv.includes('--history')) {
  const log = git('log', '--first-parent', '--reverse', '--format=%H %cI', '--', ...FILES).trim().split('\n');
  for (const line of log) {
    const [sha, at] = line.split(' ');
    const read = (f) => { try { return JSON.parse(git('show', `${sha}:${f}`)); } catch { return null; } };
    const cat = read(FILES[0]); if (cat) apply(merge(cat, read(FILES[1])), day(at));
  }
} else if (existsSync(OUT)) for (const [id, v] of Object.entries(JSON.parse(readFileSync(OUT, 'utf8')).items)) dates.set(+id, v);

const now = merge(...FILES.map((f) => JSON.parse(readFileSync(join(ROOT, f), 'utf8'))));
apply(now, day(Date.now()));
const items = Object.fromEntries(now.map((it) => [it.id, dates.get(it.id)]));
writeFileSync(OUT, JSON.stringify({ _doc: 'بيطلع من tools/catalog-dates.mjs — ماتعدلش بالإيد', items }).replace(/\],/g, '],\n') + '\n');
const by = {}; for (const [, d] of Object.values(items)) by[d] = (by[d] || 0) + 1;
console.log(now.length, by);
