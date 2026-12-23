import assert from 'node:assert/strict';
import { test } from 'node:test';
import { FONTS_HEAD, FONTS_URL } from '../lib/catalog/fonts.mjs';
import { page } from '../lib/catalog/html.mjs';

// 23/12/2026: stylesheet الخط المباشر كان بيهز الصفحة (CLS 0.27). يفضل جوه noscript بس.
test('catalog pages install the brand fonts together, with a stylesheet only for no-JS', () => {
  const html = page({ path: '/products/x', title: 't', description: 'd', body: '<h1>x</h1>' });
  assert.ok(html.includes(FONTS_HEAD));
  assert.ok(!/<link[^>]+fonts\.googleapis\.com\/css2/.test(html.replace(/<noscript>[\s\S]*?<\/noscript>/g, '')));
  assert.match(FONTS_URL, /family=Cairo.*family=Tajawal/);
  const js = FONTS_HEAD.match(/<script>([\s\S]*?)<\/script>/)[1];
  assert.doesNotThrow(() => new Function(js));
});
