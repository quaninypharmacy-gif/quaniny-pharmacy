import assert from 'node:assert/strict';
import { test } from 'node:test';
import { alternativesOf, getIngredient, items } from '../lib/catalog/data.mjs';

// 23/12/2026: تصحيح المواد الفعالة نزّل 10 صفحات منشورة لأقل من 3 أصناف. الروابط دي مفهرسة ولازم تفضل شغالة.
test('published ingredient pages survive the 23/12 ingredient corrections', () => {
  for (const slug of ['rupatadine', 'bromhexine', 'aceclofenac', 'entecavir', 'pentoxifylline', 'cyproheptadine',
    'dioctahedral-smectite', 'cabergoline', 'isosorbide-dinitrate', 'hypromellose', 'policresulen-cinchocaine']) {
    assert.ok(getIngredient(slug)?.items.length, slug);
  }
});

// 23/12/2026: نفس المادة والرقم بس طريق الاستعمال مختلف (لصقة/كبسول)، أو لبن أطفال محتاج رأي الصيدلي.
test('same-ingredient items that are not interchangeable are never offered as alternatives', () => {
  for (const [a, b] of [[1986, 1988], [1905, 3118], [1905, 3196], [3118, 3196]]) {
    for (const [x, y] of [[a, b], [b, a]]) {
      const it = items.find((i) => i.id === x);
      assert.ok(it, String(x));
      assert.ok(!alternativesOf(it, 99).some((i) => i.id === y), `${x} -> ${y}`);
    }
  }
});
