import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cleanIngredient, cleanName } from '../lib/catalog/market-clean.mjs';
import { marketItems, oursFor } from '../lib/catalog/market.mjs';
import { identOf } from '../lib/catalog/data.mjs';

// 23/12/2026: قرار الصيدلي إن الدليل يبقى فيه كل حاجة، والملغي بحالته ومن غير سلة
test('كل أصناف الملف موجودة: الحالة منفصلة عن الاسم، ومفيش ملغي بيتباع ولا بيتعرض كبديل', async () => {
  assert.ok(marketItems.length > 21000); const { catalogPrice } = await import('../lib/api/prices.mjs'); const { marketId } = await import('../lib/catalog/market-clean.mjs');
  for (const m of marketItems) { assert.ok(!/cancel|\bn\s*\/\s*a\b|illegal/i.test(m.en), m.en); assert.ok(m.price > 0, m.en); if (m.status) assert.equal(catalogPrice(marketId(m.en)), null, m.en); if (m.care || !m.ingredient) assert.equal(m.key, null, m.en); }
  const n = (s) => marketItems.filter((m) => m.status === s).length; assert.ok(n(1) > 800 && n(2) > 50 && n(3) > 150 && n(4) > 50);
  assert.ok(marketItems.some((m) => m.status && m.key), 'الملغي بيعرض بدايله');
  const ed = marketItems.filter((m) => /TADALAFIL|ORLISTAT|MINOXIDIL/i.test(m.ingredient)); assert.ok(ed.length > 60 && ed.every((m) => !m.care), String(ed.length));
});
test('اسم شبه اسم عندنا بس دوا تاني لازم يتلاقي', () => { for (const n of ['CEFAZONE 2 GM VIAL', 'HEPATIC FORTE 30 SOFT GELATIN CAPS.']) assert.ok(marketItems.some((m) => m.en === n), n); });
// 26/12/2026 كان الشرط 8 أضعاف بين أي اتنين، فالأصلي الغالي كان بيقفل المجموعة. دلوقتي القياس على نص المجموعة (test/alternatives-core.test.mjs)
test('الربط بأصناف كوانيني: نفس المفتاح بالظبط، والسعر الشاذ متعلّم', () => {
  let links = 0;
  for (const m of marketItems) for (const it of oursFor(m)) {
    links++; assert.equal(identOf(it).key, m.key);
    const u = identOf(it).unitPrice; if (u && m.unitPrice && !m.status && !m.odd) assert.ok(Math.max(u, m.unitPrice) / Math.min(u, m.unitPrice) <= 60, `${m.en} ${m.unitPrice} / ${it.name_en} ${u}`);
  }
  assert.ok(links > 1000);
});
test('الممتد مش بديل للعادي، والمادة اللي «equivalent» مابتتحسمش', () => {
  assert.match(cleanName('X S.R. 100 MG 10 TABS.'), /\bsr\b/); assert.match(cleanName('PEROLEAD 10 MG 10 ORAL DIS. TABS.'), /orodispersible/);
  assert.equal(cleanIngredient('RUPATADINE FUMARATE 12.8 MG EQUIVALENT TO RUPATADINE 10 MG'), ''); assert.equal(cleanIngredient('PARACETAMOL(ACETAMINOPHEN)+CAFFEINE 30 MG'), 'paracetamol + caffeine');
  for (const m of marketItems) if (m.key && /\b[SMXEC]\.?R\b|RETARD|PROLONGED|CONTINUS|\bLONG\b|\bSLOW/.test(m.en) && /\|(tab|cap)\|/.test(m.key)) assert.fail(m.en + ' ' + m.key);
});
test('أصناف كوانيني جوه كارت السوق مترتبة من الأرخص بسعر الوحدة', () => {
  const m = marketItems.find((x) => x.en === 'MOXEN 15 MG 20 TABS.'), u = oursFor(m).map((it) => identOf(it).unitPrice);
  assert.ok(u.length > 2); assert.deepEqual(u, [...u].sort((a, b) => a - b));
});
