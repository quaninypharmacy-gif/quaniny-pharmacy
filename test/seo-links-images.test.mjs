// 31/12/2026 سيو كوانيني: عناوين كاملة، صور فى خريطة الموقع، وروابط بين الصفحات.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { items, ingredients, getIngredient, alternativesOf, INGREDIENT_REDIRECTS } from '../lib/catalog/data.mjs';
import { extras } from '../lib/catalog/extra.mjs';
import { extraPage } from '../lib/catalog/extra-page.mjs';
import { otherStrengths } from '../lib/catalog/same-ingredient.mjs';
import { changedOn } from '../lib/catalog/dates.mjs';
import { price } from '../lib/catalog/html.mjs';
import { imgOf } from '../lib/catalog/images.mjs';
import { relatedCare } from '../lib/catalog/related.mjs';
import { listingPage } from '../lib/catalog/listing.mjs';
import { GET as product } from '../app/products/[slug]/route.js';
import { GET as sitemap } from '../app/products-sitemap.xml/route.js';
import { GET as guide } from '../app/guides/[slug]/route.js';
import { GET as ingredient } from '../app/products/ingredient/[slug]/route.js';

const html = async (GET, slug) => (await GET(null, { params: Promise.resolve({ slug }) })).text();

const titleOf = (h) => h.match(/<title>(.*?)<\/title>/)[1].replace(/&quot;/g, '"').replace(/&amp;/g, '&');
test('product titles keep the full name, show the price and are never cut', async () => {
  for (const it of items) {
    if (it.slug === 'rily-grow-120-ml-serum') continue; // عنوانه مخصوص بموافقة الصيدلي
    const title = titleOf(await html(product, it.slug));
    assert.ok(title.startsWith(it.name_ar || it.name_en) && title.includes(`السعر ${price(it.price)}`) && !title.includes('…'), title);
  }
  for (const it of extras) { const t = titleOf(extraPage(it)); assert.ok(t.startsWith(it.name_ar || it.name) && !t.endsWith('…') && (it.old ? !/\d جنيه/.test(t) : t.includes('حوالي')), t); }
});

test('one page per ingredient set, old addresses lead to it, and no page is lost', () => {
  const keys = ingredients.map((g) => g.name.toLowerCase().split(/\s*\+\s*/).sort().join('+'));
  assert.equal(new Set(keys).size, keys.length); assert.equal(new Set(ingredients.map((g) => g.slug)).size, ingredients.length);
  for (const [from, to] of Object.entries(INGREDIENT_REDIRECTS)) assert.ok(getIngredient(from) && getIngredient(from) === getIngredient(to) && getIngredient(to).slug === to, from);
  assert.equal(getIngredient('paracetamol-pseudoephedrine-chlorpheniramine').items.length, 15);
});

test('other strengths are never mixed with alternatives or excluded pairs', () => {
  for (const it of items) { const alts = new Set(alternativesOf(it, 999).map((x) => x.id));
    for (const x of otherStrengths(it)) assert.ok(!alts.has(x.id) && x.id !== it.id && x.type === 'drug' && !it.alternative_exclude_ids?.includes(x.id)); }
});

test('sitemap dates belong to the product record, never to a changed one', async () => {
  const xml = await sitemap().text(); assert.doesNotMatch(xml, /products\/page\//);
  const locs = [...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]); assert.equal(new Set(locs).size, locs.length);
  const it = items.find((x) => changedOn(x)); assert.match(changedOn(it), /^20\d\d-\d\d-\d\d$/); assert.equal(changedOn({ ...it, price: it.price + 1 }), '');
});

test('listing pages do not share one description', () => {
  const of = (n) => listingPage(n).match(/name="description" content="(.*?)"/)[1];
  assert.notEqual(of(2), of(3)); assert.doesNotMatch(of(1), /صفحة/);
});

test('sitemap ties each product photo to its page', async () => {
  const xml = await sitemap().text(), it = items.find(imgOf);
  assert.ok(xml.includes(`/products/${it.slug}</loc>${changedOn(it) ? `<lastmod>${changedOn(it)}</lastmod>` : ''}<image:image><image:loc>${imgOf(it).l.replace(/&/g, '&amp;')}<`));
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
