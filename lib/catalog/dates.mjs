// 31/12/2026 <lastmod> حقيقي لكل صنف: التاريخ بيتكتب بس لو بيانات الصنف لسه زي ما كانت وقت تسجيله (tools/catalog-dates.mjs).
import { createHash } from 'node:crypto';
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const FIELDS = ['slug', 'name_ar', 'name_en', 'active_ingredient', 'form', 'strength', 'usage', 'price', 'rx'];
export const stampOf = (it) => createHash('sha1').update(JSON.stringify(FIELDS.map((f) => it[f] ?? ''))).digest('hex').slice(0, 8);

const file = join(process.cwd(), 'data', 'catalog-dates.json');
const known = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')).items : {};
export const changedOn = (it) => { const v = known[it.id]; return v && v[0] === stampOf(it) ? v[1] : ''; };
