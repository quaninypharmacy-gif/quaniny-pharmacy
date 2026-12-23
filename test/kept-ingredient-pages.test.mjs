import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getIngredient } from '../lib/catalog/data.mjs';

// 23/12/2026: تصحيح المواد الفعالة نزّل 10 صفحات منشورة لأقل من 3 أصناف. الروابط دي مفهرسة ولازم تفضل شغالة.
test('published ingredient pages survive the 23/12 ingredient corrections', () => {
  for (const slug of ['rupatadine', 'bromhexine', 'aceclofenac', 'entecavir', 'pentoxifylline', 'cyproheptadine',
    'dioctahedral-smectite', 'cabergoline', 'isosorbide-dinitrate', 'hypromellose']) {
    assert.ok(getIngredient(slug)?.items.length, slug);
  }
});
