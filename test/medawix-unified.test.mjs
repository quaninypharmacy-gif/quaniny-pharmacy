import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {runInNewContext} from 'node:vm';
import sharp from 'sharp';
import {companies} from '../lib/medawix/companies.mjs';
import {GET as manifest} from '../app/medawix/manifest.webmanifest/route.js';

test('Medawix unified routes and install identity', async()=>{
  const paths=['/','/calculator','/notebook','/insights','/shortages','/arrivals','/favorites','/indicators','/alternatives','/interactions'];
  const config=(await import('../next.config.mjs')).default;
  const rewrites=await config.rewrites();
  for(const path of paths){
    const h=await (await import('../app/medawix'+(path==='/'?'':path)+'/route.js')).GET().text();
    const nav=h.match(/<nav class="mi-tabs".*?<\/nav>/)[0];
    assert.deepEqual(Array.from(nav.matchAll(/href="(.*?)"/g),m=>m[1]),paths);
    assert.equal(nav.match(/aria-current/g).length,1);
    assert.ok(nav.includes('href="'+path+'" aria-current="page"'));
    assert.doesNotMatch(h,/شيل|>الكشكول</);
    assert.ok(Object.values(rewrites).flat().some(x=>x.source===path && x.destination.startsWith('/medawix')),path);
  }
  const m=await manifest().json();
  assert.equal(m.id,'/'); assert.equal(m.start_url,'/');assert.equal(m.scope,'/');
  for(const purpose of ['any','maskable'])for(const size of [192,512]){
    const icon=m.icons.find(x=>x.sizes===size+'x'+size && x.purpose===purpose);
    const {data,info}=await sharp('public'+icon.src).removeAlpha().raw().toBuffer({resolveWithObject:true});
    assert.equal(info.width,size);assert.equal(info.height,size);
    let pixels=0;
    for(let y=0;y<size;y++)for(let x=0;x<size;x++){
      if(data[(y*size+x)*3]>230)continue;
      pixels++;
      if(purpose==='maskable')assert.ok(Math.hypot(x+.5-size/2,y+.5-size/2)<size*.4);
    }
    assert.ok(pixels>size*size*.08);
  }
});

test('Original 4:3 hero is responsive and company example is absent',async()=>{
  const home=await (await import('../app/medawix/route.js')).GET().text();
  const indicators=await (await import('../app/medawix/indicators/route.js')).GET().text();
  assert.doesNotMatch(indicators,/<meter|<img[^>]*infographic|22\.821|Example [AB]|6\.2%/);
  assert.match(indicators,/غير متاحة حاليًا/);
  assert.match(home,/<picture class="mw-art">/);
  assert.match(home,/width="640" height="480" alt="الدوا بكام/);
  assert.doesNotMatch(home,/guide\.svg|data:image|hero.*\.pdf/i);
  for(const width of [400,640,960,1280])for(const format of ['webp','avif']){
    const url='/assets/medawix/hero-'+width+'.'+format;
    assert.ok(home.includes(url+' '+width+'w'));
    const meta=await sharp('public'+url).metadata();
    assert.equal(meta.width,width);assert.equal(meta.height,width*3/4);
    assert.ok(fs.statSync('public'+url).size<75000);
  }
});

test('Company rankings require dated authorized data, numeric shares and sales',()=>{
  const d={verified_at:'2026-12-26',measure:'sales_value',unit:'EGP_billion',companies:[{name:'Example A',sales:1,share:5},{name:'Example B',sales:2,share:10}]};
  assert.doesNotMatch(companies(d),/<meter/);
  d.reuse_reference='test only';
  const chart=companies(d);assert.match(chart,/<meter/);assert.ok(chart.indexOf('Example B')<chart.indexOf('Example A'));
  assert.doesNotMatch(companies({...d,measure:'packs'}),/<meter/);
  d.companies[0].sales=0;
  assert.doesNotMatch(companies(d),/<meter/);
});

// 28/12/2026 البحث يبقى جزء من الصفحة. catalog.css المشترك بيفرض قائمة عايمة بارتفاع محدود.
test('Medawix search results flow below the field and scroll with the page', () => {
  const css = fs.readFileSync('public/medawix.css', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  const rules = [...css.matchAll(/([^{}]+)\{([^{}]+)\}/g)]
    .filter(([, selector]) => selector.includes('.med-results'));
  const props = selector => rules.filter(([, s]) => s.trim() === selector).map(([, , body]) => body).join(';');
  assert.match(props('.mw .dg-search .med-results'), /position:\s*static\b/);
  assert.match(props('.mw .med-results ul'), /max-height:\s*none\b/);
  assert.match(props('.mw .med-results ul'), /overflow:\s*visible\b/);
  for (const [rule] of rules) assert.doesNotMatch(rule, /max-height:\s*(?!\s*none\b)\S|overflow(?:-y)?:\s*(auto|scroll|hidden)|overscroll-behavior:\s*contain/);
});

// 28/12/2026 نفس خانة البحث تفضل في المتناول أثناء سحب الصفحة، من غير تكرار الحقل أو تثبيت النتائج.
test('Medawix keeps one search field pinned past the results, through drug details and saved lists', async () => {
  const css = fs.readFileSync('public/medawix.css', 'utf8');
  // 29/12/2026 التثبيت بعد اختيار صنف لازم يشتغل حتى لما النتائج تفضى.
  assert.match(css, /\.mw-search-slot\.mw-pinned > \.mw-search-bar\s*\{[^}]*position:\s*fixed\b[^}]*top:\s*0\b/);
  assert.match(css, /\.mw \.dg-item\s*\{[^}]*scroll-margin-top:\s*var\(--mw-search-offset\)/);
  for (const path of ['', '/calculator', '/notebook', '/favorites']) {
    const page = await (await import('../app/medawix' + path + '/route.js')).GET().text();
    assert.equal((page.match(/id="dgq"/g) || []).length, 1, path);
    assert.match(page, /id="mw-clear" aria-label="مسح البحث"[\s\S]*?id="mw-find"/);
    assert.equal((page.match(/id="mw-clear"/g) || []).length, 1, path);
    assert.match(page, /class="mw-search-slot"><div class="mw-search-bar">\s*<div class="mw-field"><input id="dgq"[^>]*aria-controls="dgres">[\s\S]*?id="mw-find"[\s\S]*?<\/button><\/div><\/div><\/div>\s*(?:<p id="mw-heard"[^>]*><\/p>\s*)?<div id="dgres"/);
  }
});

test('An empty results list still allows the field to pin and return to its original place', () => {
  let bottom = 130, onScroll, pinned;
  const el = {addEventListener() {}};
  const label = {getBoundingClientRect: () => ({bottom})};
  const slot = {classList: {toggle(name, on) { assert.equal(name, 'mw-pinned'); pinned = on; }}};
  const area = {...el, querySelector: () => label};
  const dgq = {...el, closest: s => ({'.mw-search-slot':slot, '.dg-search':area})[s]};
  const document = {...el, getElementById: id => ({dgq, dgres:el, dgitem:el})[id]};
  const window = {...el, document, MwSearch:{create() {}}, mwRx:{read: () => []}};
  window.IntersectionObserver = class {
    constructor(fn) { onScroll = fn; }
    observe(target) { assert.equal(target, label); }
  };
  runInNewContext(fs.readFileSync('public/drug-guide.js','utf8'), {
    document, window, location:{hash:''}, navigator:{connection:{saveData:true}},
    IntersectionObserver:window.IntersectionObserver
  });
  assert.equal(pinned, false);
  bottom = -800;
  onScroll();
  assert.equal(pinned, true);
  bottom = 100;
  onScroll();
  assert.equal(pinned, false);
});
