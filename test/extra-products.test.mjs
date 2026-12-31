// 🆕 24/12/2026 أصناف السوق على quaniny.com/products: صفحة معلومات من غير سلة، ومفيش أي لينك أو تحويل لـ Medawix
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { extras, duplicates, rest, getExtra, niceName, sameAsOurs } from '../lib/catalog/extra.mjs';
import { extraPage, extraCard } from '../lib/catalog/extra-page.mjs';
import { items, getItem, pageCount } from '../lib/catalog/data.mjs';
import { marketItems } from '../lib/catalog/market.mjs';
import { moreItems } from '../lib/catalog/market-more.mjs';
import { listingPage, allPages } from '../lib/catalog/listing.mjs';
import { GET as searchGet } from '../app/products/search-index.json/route.js';
import { GET as moreGet } from '../app/products/search-more.json/route.js';
import { GET as mapGet } from '../app/products-sitemap.xml/route.js';

test('كل صنف فى مكان واحد: صفحة، أو بحث بس، أو مكرر مع صنفنا', () => {
  assert.equal(extras.length + duplicates.length + rest.length, marketItems.length + moreItems.length);
  assert.ok(extras.length > 9000 && extras.length < 10000, String(extras.length));
  assert.equal(new Set(extras.map((x) => x.slug)).size, extras.length);
  for (const x of extras) { assert.equal(getItem(x.slug), null, x.slug); assert.ok((x.img || x.ingredient) && (x.ingredient || x.care) && x.price && !x.status, x.slug); assert.match(x.slug, /^[a-z0-9]+(-[a-z0-9]+)*$/); }
});
// 25/12/2026 «مش دوا» فى قايمة المورد جواها أدوية ومكملات: من غير مادة فعالة مايدخلش غير اللي متراجع فى data/care-extra.json
test('العناية من غير مادة فعالة: المتراجع بس، ومفيش دوا ولا مكمل ولا لبن أطفال', () => {
  const list = JSON.parse(readFileSync(new URL('../data/care-extra.json', import.meta.url))), foods = new Set(list.foods), ok = new Set([...list.codes, ...list.names, ...list.foods]), c = extras.filter((x) => !x.ingredient);
  assert.ok(c.length > 1700, String(c.length));
  for (const x of c) { assert.ok(ok.has(x.code ? String(x.code) : x.en), x.en); assert.equal(x.controlled, false, x.en); assert.equal(x.ours.length, 0, x.en);
    if (foods.has(String(x.code))) assert.doesNotMatch(x.en, /aptamil|bebelac|s-26|\bnan \d|similac|liptomil|winilac|kidzo|vitamin [a-z]\b|melatonin|collagen|\b(tab|cap)s?\b/i, x.en);
    else if (!/^(Corega|Victadint)|cream|shampoo|mask/i.test(x.en)) assert.doesNotMatch(x.en, /\b(tabs?|tablets?|caps?|capsules?|syrup|infusion|softgels?|sachets?)\b|aprovel|propofol|voluven|juvederm|aptamil|bebelac|s-26|\bnan \d/i, x.en); }
  for (const x of c) assert.doesNotMatch(x.en, /\bpills\b|hiro|gratitude/i, x.en); // ترجمة المورد الغلط (8 pills = 8 حبوب)
  assert.equal(c.filter((x) => foods.has(String(x.code))).length, foods.size);
  const h = extraPage(c[0]); assert.doesNotMatch(h.replace(/<script[\s\S]*?<\/script>/g, ''), /المكونات|undefined|>null/); assert.match(h, /<title>[^<]*السعر حوالي [\d.,]+ جنيه/);
  for (const n of ['APROVEL 300MG 28 TAB.', 'PROPOFOL 2% MCT 50 ML']) assert.ok(rest.some((m) => m.en === n), n);
});
// 25/12/2026 قرار الصيدلي: من غير صورة برضه، المرحلة 1 = موجود عند مورد
test('من غير صورة: القايمة المتراجعة بس، بمادة فعالة، ومن غير تخدير ولا أدوية مستشفيات', () => {
  const list = JSON.parse(readFileSync(new URL('../data/nophoto-extra.json', import.meta.url))), ok = new Set([...list.codes, ...list.names]), ask = new Set(list.ask), c = extras.filter((x) => !x.img), k = (x) => (x.code ? String(x.code) : x.en);
  assert.ok(c.length > 2100, String(c.length)); assert.equal(extras.findIndex((x) => !x.img), extras.length - c.length);
  for (const x of c) { assert.ok(ok.has(k(x)), x.en); assert.ok(x.ingredient, x.en); assert.ok(!ask.has(k(x)) || x.old, x.en); assert.ok(x.old || x.date >= '2026-12-23', x.en);
    assert.doesNotMatch(`${x.en} ${x.ingredient}`, /\(army\)|propofol|thiopental|halothane|oxytocin|midazolam|rocuronium/i, x.en); }
  for (const x of c.filter((_, i) => i % 30 === 0)) { const h = extraPage(x); assert.match(h, /med-thumb/); assert.doesNotMatch(h, /\/undefined\.webp|\/null\.webp|"image":/, x.slug); if (ask.has(k(x))) assert.doesNotMatch(h.slice(h.indexOf('<aside'), h.indexOf('</aside>')), /حوالي/, x.slug); }
});
test('المكرر: نفس الصنف بكتابة تانية بيتشال، والشكل أو التركيز المختلف لأ', () => {
  assert.equal(sameAsOurs('ADOL 500MG 24 CAPLETS', 32)?.name_en, 'Adol 500 mg 24 caplet');
  assert.equal(sameAsOurs('BEPANTHEN OINTMENT 30 GM', 193), null); assert.equal(sameAsOurs('ABILIFY 15 MG 10 TABS.', 330.5), null);
});
test('الأسماء', () => {
  assert.equal(niceName('LISITENS 20/12.5MG 30 F.C.TABS.'), 'Lisitens 20/12.5 mg 30 tab'); assert.equal(niceName('GLUCOPHAGE XR 500MG 30 TABS.'), 'Glucophage XR 500 mg 30 tab');
  assert.equal(niceName('IVY EXTRACT SYRUP 120 ML'), 'Ivy Extract syrup 120 mL');
});
test('صفحة الصنف: من غير سلة لنفسه ولا «متوفر» ولا Offer، والسعر تقريبي بتاريخ', () => {
  for (const x of extras.filter((_, i) => i % 40 === 0).concat(extras.filter((x) => x.old).slice(0, 5), extras.filter((x) => x.controlled).slice(0, 5))) {
    const h = extraPage(x), buy = h.slice(h.indexOf('<aside class="med-buy">'), h.indexOf('</aside>'));
    assert.doesNotMatch(buy, /data-med|stock-flag|أضف للسلة/, x.slug); assert.doesNotMatch(h, /"@type":"(Offer|Product)"|undefined|medawix/i, x.slug); assert.doesNotMatch(h, /\bNaN\b/, x.slug);
    assert.match(buy, x.controlled ? /اطلبه بروشتة/ : /اسأل عنه على واتساب/, x.slug); assert.match(buy, x.old ? /اسأل عن السعر/ : /سعر تقريبي بتاريخ \d+\/\d+\/\d{4}/, x.slug);
    assert.match(h, new RegExp(`canonical" href="https://quaniny\\.com/products/${x.slug}"`)); assert.doesNotMatch(extraCard(x), /data-med/);
    for (const o of x.ours) assert.ok(h.includes(`/products/${o.slug}`) || x.ours.length > 8);
  }
});
test('القوايم: صفحات أصنافنا زي ما هي، والسوق بعدها', () => {
  assert.equal(allPages, pageCount + Math.ceil(extras.length / 48));
  assert.doesNotMatch(listingPage(pageCount), /حوالي/); assert.doesNotMatch(listingPage(pageCount + 1), /data-med/);
  assert.match(listingPage(allPages), new RegExp(`/products/${extras.at(-1).slug}"`)); assert.doesNotMatch(listingPage(1), /medawix/i);
});
test('البحث وخريطة جوجل', async () => {
  const rows = await searchGet().json(); assert.equal(rows.length, items.length + extras.length); assert.equal(rows[0][5], undefined); assert.equal(rows.at(-1)[5], 1);
  const more = await moreGet().json(); assert.equal(more.length, rest.length); for (const r of more) assert.ok(r[0] && r.length === 5 && r[4] >> 2 <= 4);
  const xml = await mapGet().text(); for (const x of [extras[0], extras.at(-1)]) assert.ok(xml.includes(`/products/${x.slug}<`)); assert.ok(xml.match(/<url>/g).length < 50000);
  assert.ok(getExtra(extras[0].slug));
});
test('مفيش لينك لـ Medawix على كوانيني', () => {
  for (const f of ['public/app.js', 'public/privacy.html', 'public/index.html', 'lib/catalog/listing.mjs']) assert.doesNotMatch(readFileSync(f, 'utf8').replace(/^.*GA_ID.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, ''), /medawix\.com|Medawix/, f);
});
