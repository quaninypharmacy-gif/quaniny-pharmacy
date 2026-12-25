// 26/12/2026 فحص الملف المحلي بنفس قواعد فهرس السوق، من غير قصر الأهلية على علامات بعينها.
import {signature} from './signature.mjs';
export function profile(item,ident) {
  if(item.type!=='drug'||!Number.isFinite(item.price)||item.price<=0||
     !Number.isInteger(ident?.pack?.n)||ident.pack.n<=0)return null;
  return signature(item,ident)?.[1]||null;
}

export function comparisons(items,identOf,alternativesOf) {
  const eligible=new Map(), result={};
  for(const x of items){
    const identity=profile(x,identOf(x));
    if(identity)eligible.set(x.id,identity);
  }
  for(const x of items) {
    const identity=eligible.get(x.id);
    if(!identity)continue;
    const peers=alternativesOf(x,Infinity).filter(y=>eligible.get(y.id)===identity);
    if(peers.length)result[x.id]=[identity,peers.map(y=>y.id)];
  }
  return result;
}
