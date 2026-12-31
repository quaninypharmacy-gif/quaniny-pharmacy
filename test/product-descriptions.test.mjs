// 🆕 31/12/2026 الأوصاف الأطول (data/descriptions.json): كل slug صنف موجود، مفيش جرعات (قرار 8/11)،
// والمسودة (reviewed ≠ true) مبتظهرش على الإنتاج — بتظهر فى معاينة Vercel ومحليًا بـ QUANINY_DRAFTS=1 بس.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const D = JSON.parse(readFileSync('data/descriptions.json', 'utf8')).by_slug;
const C = JSON.parse(readFileSync('data/catalog.json', 'utf8')).items;
const slugs = new Set(C.map((it) => it.slug));

test('كل وصف لصنف موجود فى الكتالوج، وفيه فقرة واحدة على الأقل', () => {
  for (const [slug, x] of Object.entries(D)) {
    assert.ok(slugs.has(slug), `${slug} مش فى catalog.json`);
    assert.ok(Array.isArray(x.about) && x.about.length > 0, `${slug}: about فاضي`);
    assert.equal(typeof x.reviewed, 'boolean', `${slug}: reviewed لازم true أو false`);
  }
});

test('مفيش جرعة ولا عدد مرات ولا مدة علاج فى أي وصف', () => {
  const DOSE = /(\d+|واحد|اتنين|تلات)\s*(مرة|مرات|مرتين)|كل\s*\d+\s*ساع|\d+\s*(قرص|كبسول\S*|معلق\S*|ملعق\S*|نقط\S*)\s*(فى|في|كل)\s|مرتين\s*(فى|في)\s*اليوم|مرة\s*(فى|في)\s*اليوم/;
  for (const [slug, x] of Object.entries(D)) for (const t of [...x.about, ...(x.notes || [])]) assert.doesNotMatch(t, DOSE, `${slug}: «${t}»`);
});

test('الإنتاج: المسودة مبتظهرش، والمعاينة بتظهرها بعلامة مسودة', async () => {
  delete process.env.QUANINY_DRAFTS; delete process.env.VERCEL_ENV;
  const prod = await import('../lib/catalog/descriptions.mjs?prod');
  for (const [slug, x] of Object.entries(D)) assert.equal(!!prod.descriptionOf(slug), x.reviewed === true, slug);
  process.env.VERCEL_ENV = 'preview';
  const prev = await import('../lib/catalog/descriptions.mjs?preview');
  for (const [slug, x] of Object.entries(D)) assert.equal(prev.descriptionOf(slug).draft, x.reviewed !== true, slug);
  delete process.env.VERCEL_ENV;
});
