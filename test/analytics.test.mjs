import assert from 'node:assert/strict';
import { test } from 'node:test';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
function run(href, referrer = '') { // app.js من غير متصفح
  const u = new URL(href), scripts = [], noop = () => {};
  const window = { addEventListener: noop }, document = { referrer, addEventListener: noop, createElement: () => ({}), head: { appendChild: (s) => scripts.push(s.src) }, getElementsByTagName: () => [] };
  const c = vm.createContext({ window, document, location: u, URL, URLSearchParams, localStorage: { getItem: () => null, setItem: noop }, console, setTimeout: noop, fetch: noop });
  vm.runInContext('var dataLayer = [];' , c); window.dataLayer = c.dataLayer; vm.runInContext(src, c);
  return { scripts, calls: () => [...c.dataLayer].map((a) => JSON.parse(JSON.stringify([...a]))), track: c.track };
}
test('العدّاد على quaniny.com بس، والتجربة والمعاينة ساكتين', () => {
  assert.deepEqual(run('https://quaniny.com/').scripts, ['https://www.googletagmanager.com/gtag/js?id=G-SWME72C9TJ']);
  for (const h of ['http://localhost:8128/', 'https://quaniny-git-x.vercel.app/', 'https://notquaniny.com/']) assert.deepEqual(run(h).scripts, [], h);
});
test('العنوان من غير ? و# (اسم الدوا ووضع الروشتة)، وعلامات الحملة بتفضل، والإعلانات الموجهة مقفولة', () => {
  const cfg = (...a) => run(...a).calls().find((x) => x[0] === 'config')[2];
  assert.deepEqual(cfg('https://quaniny.com/drug-guide?q=xanax#x-xanax', 'https://quaniny.com/delivery?mode=contract#a'),
    { page_location: 'https://quaniny.com/drug-guide', page_referrer: 'https://quaniny.com/delivery', allow_google_signals: false, allow_ad_personalization_signals: false });
  assert.equal(cfg('https://quaniny.com/rily-grow?utm_source=facebook&phone=0100&gclid=z').page_location, 'https://quaniny.com/rily-grow?utm_source=facebook&gclid=z');
});
test('رقم طلب الروشتة والتأمين مابيتبعتش، ورقم طلب السلة بيتبعت', () => {
  const r = run('https://quaniny.com/'); r.track('insurance_submit', { transaction_id: 'R1' }); r.track('prescription_submit', { transaction_id: 'R2' }); r.track('purchase', { transaction_id: 'Q1', value: 5 });
  assert.deepEqual(r.calls().filter((x) => x[0] === 'event'), [['event', 'insurance_submit', {}], ['event', 'prescription_submit', {}], ['event', 'purchase', { transaction_id: 'Q1', value: 5 }]]);
});
test('حدث الدليل من غير اسم الصنف، وصفحة الخصوصية موجودة ولينكها فى الفوتر', () => {
  const g = readFileSync(new URL('../public/drug-guide.js', import.meta.url), 'utf8').match(/track\('guide_item', \{([^}]*)\}/)[1]; assert.doesNotMatch(g, /\.(ar|en|slug|ing|cid)\b/);
  assert.match(readFileSync(new URL('../public/privacy.html', import.meta.url), 'utf8'), /Google Analytics/); assert.match(src, /href="\/privacy"/);
});
