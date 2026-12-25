import {test} from 'node:test';
import assert from 'node:assert/strict';
import {runInNewContext} from 'node:vm';
import {readFileSync} from 'node:fs';
import {setImmediate as settle} from 'node:timers/promises';
import {GET} from '../app/products/search-list.json/route.js';
import {GET as legacy} from '../app/products/search-index.json/route.js';
import {listingPage} from '../lib/catalog/listing.mjs';
const rows=await GET().json();
const script=file=>readFileSync(new URL('../public/'+file,import.meta.url),'utf8');
test('صور البحث من نفس الصفحة بدون تغيير فهرس تطبيق العملاء',async()=>{
 const old=await legacy().json();
 assert.equal(rows.length,old.length);
 assert.ok(rows.every((r,i)=>r[0]===old[i][0]&&r[4]===old[i][4]&&(r[5]? !r[7]&&(!r[8]||r[8].includes('/q/')) : r[7]>0&&(!r[8]||r[8].includes('/p/')))));
 assert.match(listingPage(1),/smart-search\.js[^]*catalog\.js/);
});
test('ترتيب بحث كوانيني الفعلي، رقم كامل، حروف متقطعة، عربي وفرانكو',async()=>{
 const handlers={},events={addEventListener(k,fn){handlers[k]=fn}};
 const q={...events,focus(){},closest:()=>events};
 const box={...events,innerHTML:'',insertAdjacentHTML(){this.lastElementChild={}}};
 const document={addEventListener(){},querySelectorAll(){return[]},getElementById:id=>({medq:q,medres:box})[id]};
 const window={innerWidth:900,addEventListener(){}};
 runInNewContext(script('medawix-search.js'),{window});
 runInNewContext(script('catalog.js'),{window,document,WA:'test',clearTimeout(){},setTimeout(fn,delay,...args){fn(...args)},fetch:async url=>({ok:true,json:async()=>url.includes('search-list')?rows:[]})});
 const cases=[['كونكر','concor'],['a g m n 457','augmentin-457'],['c o n g s t l','congestal'],['c t f l m','cataflam'],['Augmentin 1000','augmentin-1'],['bnadol extra','panadol-extra'],['ogmanteen','augmentin'],['زيرتك','zyrtec'],['7ibiotic','hibiotic'],['kataflam','cataflam'],['l p t r 40','lipitor-40'],['اوجمنتين٤٥٧','augmentin-457']];
 cases.push(['Augm','augmentin'],['أوجم','augmentin'],['اوجم','augmentin']);
 const failed=[];
 for(const [query,slug] of cases){
  q.value=query;handlers.input();await settle();
  const first=box.innerHTML.match(/href="\/products\/([^"]+)"/)?.[1]||'';
  if(!first.includes(slug))failed.push([query,first]);
 }
 assert.deepEqual(failed,[]);
 q.value='Panadol 50';handlers.input();await settle();
 assert.doesNotMatch(box.innerHTML,/panadol-500-/);
});
