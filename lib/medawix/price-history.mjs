import {createHash} from 'node:crypto';
// الاستثناء يخص الدفعة المنشورة نفسها في 4995d61 فقط. لا يكفي نسخ تاريخها أو اسم المصدر.
const archive = 'e98434a38935d566fb20a7470f336041ebcf54cdab8c93fc3312e2762dac8446';
// 26/12/2026 الدفعات المنشورة القديمة من مقارنة لقطتين. dated بتقارن الدليل بموزع، فلا تُحسب.
// أي استيراد بزوج هويات لازم يثبت نفس المصدر والكود والتركيز والشكل والعبوة قبل العرض.
const day = s => typeof s==='string' && /^20\d\d-\d\d-\d\d$/.test(s) &&
  Number.isFinite(Date.parse(s)) && new Date(s).toISOString().slice(0,10)===s;
function compatible(x,legacy) {
  if (!('before' in x || 'after' in x)) return legacy;
  return ['source','sku','strength','form','pack'].every(k=>typeof x.before?.[k]==='string' &&
    x.before[k].trim() && x.before[k]===x.after?.[k]);
}
export function observations(batches) {
  const seen=new Map();
  for(const b of batches) {
    if(b.method!=='snapshots'||!b.source||b.measure!=='public_pack_price'||b.unit!=='EGP'||
       ![b.period_start,b.period_end,b.updated_at,b.verified_at].every(day)||
       b.period_start>=b.period_end||b.updated_at<b.period_end||b.verified_at<b.period_end)continue;
    const legacy=createHash('sha256').update(JSON.stringify(b)).digest('hex')===archive;
    for(const x of b.changes) {
      if(!x.slug || !/^[a-z0-9_-]+$/i.test(x.slug) || !x.pack || !compatible(x,legacy) ||
         !['drug','care'].includes(x.group) || ![x.previous,x.current].every(v=>Number.isFinite(v)&&v>0) ||
         Math.round(x.previous*100)===Math.round(x.current*100))continue;
      const key=JSON.stringify([x.slug,b.period_end,b.source,x.before?.source]), prev=seen.get(key);
      if(seen.has(key)){
        if(prev && (prev.pack!==x.pack || prev.previous!==x.previous || prev.current!==x.current))seen.set(key,null);
        continue;
      }
      seen.set(key,{slug:x.slug,pack:x.pack,label:x.label,group:x.group,previous:x.previous,current:x.current,
        from:b.period_start,day:b.period_end,updated:b.updated_at});
    }
  }
  return [...seen.values()].filter(Boolean).sort((a,b)=>b.day.localeCompare(a.day));
}
