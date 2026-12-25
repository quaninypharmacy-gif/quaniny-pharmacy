import {observations} from './price-history.mjs';
const date=s=>typeof s==='string' && /^20\d\d-\d\d-\d\d$/.test(s) && Number.isFinite(Date.parse(s)) && new Date(s).toISOString().slice(0,10)===s;
// 26/12/2026 إعادة استخدام الرصد العام فقط. الاستلام المحلي مختلف عن رجوع مخزون الموزع.
export function bulletin(batches,local) {
  const events=[], seen=new Set();
  function add(id,type,day,values=[]) {
    const key=[id,type,day].join('/');
    if(!/^[a-z0-9][a-z0-9_-]{0,249}$/i.test(id||'') || !date(day) || seen.has(key))return;
    seen.add(key);events.push([id,type,day,...values]);
  }
  const prices=observations(batches);
  for(const p of prices)add(p.slug,p.current>p.previous?'up':'down',p.day,[p.previous,p.current]);
  if(date(local.updated_at)){
    for(const x of local.shortages)if(date(x.checked)&&x.since<=x.checked&&x.checked<=local.updated_at)
      add(x.slug,'short',x.since);
    for(const x of local.arrivals)if(date(x.since)&&x.since<x.arrived&&x.arrived<=local.updated_at)
      add(x.slug,'local',x.arrived);
  }
  return {prices:prices[0]?.day||null,local:date(local.updated_at)?local.updated_at:null,
    events:events.sort((a,b)=>b[2].localeCompare(a[2]))};
}
