// بيضيف دفعة صفحات عبوات جديدة لـ data/medawix-packs.json. التشغيل من جذر الريبو: node tools/medawix-packs.mjs 400
// القديم مابيتلمسش ولا بيترتب تاني: الروابط المنشورة ثابتة. الدفعة = الأغنى بالبدايل من اللي لسه مالوش صفحة.
import { readFileSync, writeFileSync } from 'node:fs';
import conf from '../data/medawix-alternatives.json' with { type: 'json' };
import { identOf, items } from '../lib/catalog/data.mjs';
import { isControlled } from '../lib/catalog/market-clean.mjs';
import { richness, unsure } from '../lib/medawix/packs.mjs';
const n = +process.argv[2]; if (!(n > 0 && n <= 500)) throw new Error('عدد الدفعة من 1 لـ 500');
const at = 'data/medawix-packs.json', file = JSON.parse(readFileSync(at, 'utf8')), done = new Set(file.batches.flatMap((b) => b.slugs)), base = new Set(conf.pages.map((p) => p.id));
const list = items.filter((it) => !done.has(it.slug) && !base.has(it.id) && !conf.skip.includes(it.id) && it.price > 0 && identOf(it).unitPrice && !unsure.has(it.id) && !identOf(it).sensitive && !isControlled(`${it.active_ingredient} ${it.name_en}`) && !/^inj/.test(identOf(it).form || ''))
  .map((it) => [it, richness(it)]).sort((a, b) => b[1] - a[1] || a[0].id - b[0].id).slice(0, n);
file.batches.push({ slugs: list.map(([it]) => it.slug) }); writeFileSync(at, JSON.stringify(file, null, 1) + '\n');
console.log(`${list.length} عبوة، أقل عدد بدايل ${list.at(-1)[1]}`);
