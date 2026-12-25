// 26/12/2026 مقارنة التكلفة أضيق من البحث عن البدائل. قوالب الأقراص الفموية فقط.
// كل بند بالترتيب نفسه للمادة والتركيز لكل قرص. لا نوزّع تركيزًا إجماليًا على مادتين.
// أي شكل أو إطلاق أو جهاز جديد محتاج قالب مستقل بعد مراجعة بيانات العبوة.
const tablets = [
  ['Metformin','1000','IR','Immediate-release film-coated tablet',/^(Cidophage|Glucophage)$/i],
  ['Metformin','1000','XR','Extended-release tablet',/^(Glucophage|Maxophage|Mepaphage|Metformin Eva)$/i],
  ['Dapagliflozin + Metformin','10/1000','XR','Tab',/^(Dapablix Met|Dapaglif Plus|Dexiglofozin Plus)$/i],
  ['Mirabegron','50','XR','Tab',/^(Bladogra|Uribladon)$/i],
  ['Trimetazidine','35','MR','Tab',/^(Metacardia|Spaniela|Vastarel)$/i],
  ['Pentoxifylline','400','SR','Tab',/^(Pental|Trental)$/i],
];
const norm = v=>String(v||'').trim().toLowerCase().replace(/\s+/g,' ');
export function profile(item,ident) {
  if (!ident?.key || ident.sensitive || item.rx || item.type!=='drug' ||
      !Number.isFinite(item.price) || item.price<=0 || ident.pack?.unit!=='قرص' ||
      !Number.isInteger(ident.pack.n) || ident.pack.n<1 || ident.pack.n>400 ||
      (item.route && norm(item.route)!=='oral') || item.device) return null;
  const m=norm(item.name_en).match(/^([a-z ]+?)(?: (xr|sr|mr|ir))? (\d+(?:\/\d+)*) mg (\d+) tab$/);
  if(!m || +m[4]!==ident.pack.n)return null;
  for(const [ingredients,strength,release,form,brands] of tablets) {
    if(!brands.test(m[1]) || norm(item.form)!==norm(form) || norm(item.active_ingredient)!==norm(ingredients) ||
       (m[2]||'ir')!==release.toLowerCase() || (item.release && norm(item.release)!==release.toLowerCase()) ||
       strength!==m[3] || norm(item.strength).replace(/ /g,'')!==strength+'mg') continue;
    const parts=ingredients.split(' + '), doses=strength.split('/');
    if(parts.length!==doses.length)return null;
    return parts.map((x,i)=>x+' '+doses[i]+' mg').join(' + ')+' · '+release;
  }
  return null;
}

// أعِد فحص الاستثناءات الطبية الثنائية على المجموعة كلها قبل عرض أي صف.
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
