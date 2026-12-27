// 26/12/2026 فحص كل المصادر في وقت البناء. الواجهة تطلب الفهرس العام عند فتح أداة المقارنة فقط.
import {items,meta,identOf,alternativesOf} from '../catalog/data.mjs';
import {marketItems,MARKET,freshDate,blockedKeys} from '../catalog/market.mjs';
import {moreItems,moreDate} from '../catalog/market-more.mjs';
import {marketId,isControlled} from '../catalog/market-clean.mjs';
import {sameItem} from '../catalog/same-item.mjs';
import {signature} from './signature.mjs';

export function buildIndex(){
  const groups=new Map(), ids=new Set(), duplicates=new Set(), rows=[];
  function add(id,ar,en,price,day,origin,identity,it){
    if(ids.has(id))duplicates.add(id);
    ids.add(id);
    if(!identity || !identity.key || !identity.pack || identity.sensitive || identity.controlled ||
       blockedKeys.has(identity.key) || !en || !day || !Number.isFinite(price) || price<=0 ||
       isControlled(identity.key+' '+en) || !Number.isInteger(identity.pack.n) || identity.pack.n<1)return;
    const sig=signature(it||{name_en:en,active_ingredient:identity.ingredient},identity);
    if(!sig)return;
    const {n,unit}=identity.pack;
    const key=JSON.stringify([identity.key,unit,...sig]);
    if(!groups.has(key))groups.set(key,[]);
    groups.get(key).push({id,ar,en,n,unit,price,day,origin,form:sig[0],label:sig[1],it});
  }
  for(const x of items) if(x.type==='drug'&&!x.rx)
    add(x.slug,x.name_ar,x.name_en,x.price,meta.price_updated_at,'كتالوج صيدلية محلية',identOf(x),x);
  if(MARKET){
    for(const x of marketItems)if(!x.status&&!x.care&&!x.odd&&!sameItem(x.en,x.price,x.status)) // 26/12/2026 نفس العلبة مرة واحدة، والسعر البعيد مايقفلش المجموعة
      add(marketId(x.en),x.ar,x.en,x.price,x.date,x.date===freshDate?'قائمة موزّع':'دليل أسعار السوق',x);
    for(const x of moreItems)if(!x.old && x.medicine && !sameItem(x.en,x.price,0))
      add('s-'+x.code,x.ar,x.en,x.price,moreDate,'قائمة موزّع',x);
  }
  for(const group of groups.values()){
    const clean=group.filter(x=>!duplicates.has(x.id));
    if(clean.length<2)continue;
    const unit=clean.map(x=>x.price/x.n);
    if(Math.max(...unit)>8*Math.min(...unit))continue;
    const local=clean.filter(x=>x.it);
    if(local.some(x=>local.some(y=>x!==y && !alternativesOf(x.it,Infinity).includes(y.it))))continue;
    const {form,label}=clean[0];
    rows.push({form,label,products:clean.map(({it,form,label,...p})=>p).sort((a,b)=>a.price/a.n-b.price/b.n || a.id.localeCompare(b.id))});
  }
  return rows;
}
export const index=buildIndex();
export const comparisonCount=index.reduce((s,g)=>s+g.products.length,0);
