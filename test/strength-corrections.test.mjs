// 23/12/2026 تصحيح تركيز 3 أصناف (كان متسجل تركيز العبوة التانية) — الاسم والرابط كانوا صح
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { items, identOf, alternativesOf } from '../lib/catalog/data.mjs';
const by = (id) => items.find((x) => x.id === id);
test('Napibradine/Procoralan 7.5 وNexirozova 10: التركيز زي الاسم وماتتخلطش بالتركيز التاني', () => {
  for (const [id, strength, key, other] of [[1915, '7.5 mg', 'ivabradine|tab|7500mcg', 1914], [2266, '7.5 mg', 'ivabradine|tab|7500mcg', 2265], [3237, '10 mg', 'rosuvastatin|tab|10000mcg', 3023]]) {
    assert.equal(by(id).strength, strength);
    assert.equal(identOf(by(id)).key, key);
    assert.ok(!alternativesOf(by(id), 99).some((x) => x.id === other));
  }
  assert.ok(alternativesOf(by(1915), 99).some((x) => x.id === 2266));
});
