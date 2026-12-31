// 31/12/2026 سيو كوانيني: عناوين كاملة، صور فى خريطة الموقع، وروابط بين الصفحات.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { items } from '../lib/catalog/data.mjs';
import { imgOf } from '../lib/catalog/images.mjs';
import { relatedCare } from '../lib/catalog/related.mjs';
import { listingPage } from '../lib/catalog/listing.mjs';
import { GET as product } from '../app/products/[slug]/route.js';
import { GET as sitemap } from '../app/products-sitemap.xml/route.js';
import { GET as guide } from '../app/guides/[slug]/route.js';
import { GET as ingredient } from '../app/products/ingredient/[slug]/route.js';

const html = async (GET, slug) => (await GET(null, { params: Promise.resolve({ slug }) })).text();

test('every product title keeps the full Arabic name and the pharmacy name', async () => {
  for (const it of items) {
    if (it.slug === 'rily-grow-120-ml-serum') continue; // عنوانه مخصوص بموافقة الصيدلي
    const title = (await html(product, it.slug)).match(/<title>(.*?)<\/title>/)[1].replace(/&quot;/g, '"').replace(/&amp;/g, '&');
    assert.ok(title.startsWith(it.name_ar || it.name_en) && title.endsWith(' | صيدلية كوانيني'), title);
  }
});

test('listing pages do not share one description', () => {
  const of = (n) => listingPage(n).match(/name="description" content="(.*?)"/)[1];
  assert.notEqual(of(2), of(3)); assert.doesNotMatch(of(1), /صفحة/);
});

test('sitemap ties each product photo to its page', async () => {
  const xml = await sitemap().text(), it = items.find(imgOf);
  assert.ok(xml.includes(`/products/${it.slug}</loc><image:image><image:loc>${imgOf(it).l.replace(/&/g, '&amp;')}<`));
});

test('related products never touch medicines or infant food', () => {
  for (const it of items) for (const r of relatedCare(it)) {
    assert.ok(it.type !== 'drug' && r.type !== 'drug' && r !== it && !r.rx);
    assert.doesNotMatch(`${r.category} ${r.name_en} ${r.name_ar} ${r.active_ingredient}`, /infant|formula|milk|لبن|حليب/i);
  }
  assert.ok(items.some((it) => relatedCare(it).length === 4));
});

test('guides carry an image, and the paracetamol pages link to their guide', async () => {
  const g = await html(guide, 'paracetamol');
  assert.match(g, /"@type":"Article"[^<]*"image":\["https:/); assert.doesNotMatch(g, /og:image" content="[^"]*logo\.webp/);
  assert.match(await html(ingredient, 'paracetamol'), /href="\/guides\/paracetamol"/);
});
