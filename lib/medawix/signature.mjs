// لا نعتبر نتيجة البحث أو مفتاح البديل دليلًا على تطابق طريق الإعطاء أو التحرّر.
// نحتفظ بالأملاح ومقامات التركيز كما هي. التركيبات غير المسندة لكل مكوّن لا تدخل هنا.
const norm=s=>String(s||'').trim().toLowerCase().replace(/\s+/g,' ');
const exclude=/mesala[zm]|warfarin|heparin|apixaban|dabigatran|rivaroxaban|edoxaban|methotrex|tacrolimus|ciclosporin|cyclosporin|lithium|digoxin|insulin|levothyrox|epoetin|clozapine|phenytoin|valpro|carbamaz|theophylline|immunoglobulin|^.*mab\b|potassium chloride|colchicine|amiodarone|fentanyl|morphine|retinoic acid|isotretinoin/;
const device=/\b(pen|kit|inj|infusion|vials?|ampoules?|amps?|needle|aerosol|pump|dis[ck]us|inhal\w*|syringe|implant|cartridge|transdermal|nebul\w*|depot|metered|spray|patch|unit dose|single dose|prefill\w*|applicator|prefilled|ophthalmic insert)\b/;
const special=/\b(enteric|gastro.resistant|ec|dr|slow|long|depo|chrono|duo|contin\w*|prolonged|retard|xl|la|modified|extended|delayed|sustained|controlled|immediate|release|gradumet|orodispersible|chew\w*|efferv\w*|eff|dispersible|sublingual|subling|lozenge\w*|buccal|disint\w*|odt|mr|ir|xr|er|sr|cr)\b/;
const modes=[
 ['syrup',/\b(syrup|syr)\b/,'شراب بالفم','مل'],
 ['suspension',/\bsusp(ension)?\b/,'معلّق بالفم','مل'],
 ['solution',/\boral sol(ution|n)?\b/,'محلول بالفم','مل']
];
function release(t){
  const codes=[...t.matchAll(/\b([smxeci])\.?\s*r\b/g)].map(m=>m[1]+'r');
  for(const [token,code] of [['sustained','sr'],['extended','xr'],['immediate','ir'],['modified','mr'],['controlled','cr'],['delayed','dr']]){
    if(t.includes(token+' release'))codes.push(code);
  }
  return new Set(codes).size===1?codes[0].toUpperCase():null;
}
const surfaces={
  cream:['كريم جلدي','جم'],ointment:['مرهم جلدي','جم'],oint:['مرهم جلدي','جم'],gel:['جل جلدي','جم'],
  'eye-oint':['مرهم للعين','جم'],'eye-gel':['جل للعين','جم'],'oral-drops':['نقط بالفم','مل'],
  'eye-drops':['نقط للعين','مل'],'ear-drops':['نقط للأذن','مل'],'nasal-drops':['نقط للأنف','مل'],
  'vaginal-cream':['كريم مهبلي','جم'],'vaginal-gel':['جل مهبلي','جم'],'mouth-gel':['جل للفم','جم'],
  'vaginal-supp':['لبوس مهبلي','لبوسة'],supp:['لبوس شرجي','لبوسة']
};
export function signature(item,id){
  if(!id?.key || !id.pack || id.sensitive || id.controlled || item.device || item.rx || item.release || item.route)return null;
  const [parts,form,amount]=id.key.split('|'), raw=norm(item.active_ingredient);
  const text=norm(item.name_en+' '+(item.form||'')).replace(/-/g,' ');
  // لا تُستنتج نسبة التركيبة من ترتيب الأسماء المستوردة أو مجموع الجرعتين.
  if(parts==='dapagliflozin+metformin' && raw==='dapagliflozin + metformin' && form==='tab-er' &&
      id.pack.unit==='قرص' && norm(item.form)==='tab' && norm(item.strength)==='10/1000 mg' &&
      / xr 10\/1000 mg \d+ tab$/.test(text.replace(/ tab$/,'')) && release(text)==='XR' && !device.test(text))
    return ['أقراص بالفم','dapagliflozin 10 mg + metformin 1000 mg · XR'];
  if(!parts || !amount || !raw || parts.includes('+') || /[+,&;/()،]|equiv|combination/.test(raw) ||
      !/^[a-z][a-z -]+$/.test(parts) || exclude.test(parts) || !/^[\d.]+(?:mcg|iu|%)(?:\/ml)?$/.test(amount) ||
      !(parseFloat(amount)>0) || device.test(text) || /\b(otic ophthalmic|ear.*eye|eye.*ear|vaginal.*rectal|oral.*topical|vaginal.*oral)\b/.test(text))return null;
  if(/\d+\s*[x*]\s*\d+/.test(text)||/\b(vaginal|otic|ophth\w*|eye|ear|nasal|sublingual|rectal|topical|dermal)\b/.test(text)&&/^(tab|cap|eff|od-)/.test(form))return null;
  // الاسم والخانة لا يتعارضان، والمقادير المركّبة لا تُختزل إلى تركيز واحد.
  if(/\d\s*(?:mg|g|mcg|%)?\s*[+\/]\s*\d+\s*(mg|mcg|%)/i.test(text))return null;
  const concentration=amount.replace(/^([\d.]+)mcg/,(_,v)=>+v>=1000?(+v/1000)+' mg':v+' mcg').replace('iu',' IU');
  const label=parts+' '+concentration;
  const only=(name,unit,extra='')=>unit===id.pack.unit?[name,label+extra]:null;
  if(/^(tab|cap)(-er)?$/.test(form)){
    const mode=release(text);
    if(!mode || /\b(chew\w*|dispersible|sublingual|vaginal|buccal|eff|inhal\w*|enteric|retard|gastro|orodispersible)\b/.test(text))return null;
    const coating=/\bsoft\b/.test(text)?'soft':/\bhard\b/.test(text)?'hard':/\b(f\.?\s?c|film coated)\b/.test(text)?'film-coated':'';
    const extra=' · '+mode+(coating?' · '+coating:'');
    return form.startsWith('cap')?only('كبسولات بالفم','كبسولة',extra):only('أقراص بالفم','قرص',extra);
  }
  if(/\b(dry|powder for|powd|pdr|reconstitut\w*)\b/.test(text)&&form==='oral-liquid')return null;
  if(special.test(text)&&!['eff','od-tab','od-film'].includes(form))return null;
  if(form==='oral-liquid'){
    if(!amount.endsWith('/ml') || /\b(eye|ear|nasal|inj|nebulizer|topical|vaginal)\b/.test(text))return null;
    const hits=modes.filter(x=>x[1].test(text));
    if(hits.length!==1)return null;
    return only(hits[0][2],hits[0][3]);
  }
  if(form==='eff' && /\btab(lets?|s)?\b/.test(text))return only('أقراص فوّارة','قرص');
  if(form==='od-tab' && /orodisp|disinteg|\bodt\b/.test(text))return only('أقراص تتفكك بالفم','قرص');
  if(form==='od-film' && /orodisp|oral film|\bodf\b/.test(text))return only('أفلام تذوب بالفم','فيلم');
  if(form==='sachet' && /\boral\b/.test(text) && /powder|granules/.test(text))return only(/powder/.test(text)?'مسحوق بالفم':'حبيبات بالفم','كيس');
  if(!Object.hasOwn(surfaces,form))return null;
  if(form.endsWith('drops') && /\b(ear|otic)\b/.test(text) && /\b(eye|ophth\w*)\b/.test(text))return null;
  if(form.endsWith('drops') && (!amount.endsWith('/ml') || !/\b(oral|eye|ophth\w*|ear|otic|nasal)\b/.test(text)))return null;
  if(form==='supp' && !/rectal/.test(text))return null;
  if(/^(cream|gel|oint)$/.test(form)&&!/\b(topical|cutaneous|dermal|skin|external)\b/.test(text))return null;
  if(surfaces[form][1]==='جم' && !amount.endsWith('%'))return null;
  const detail=/\bsusp/.test(text)?' · suspension':/\bsol(ution|n)?\b/.test(text)?' · solution':'';
  return only(...surfaces[form],detail);
}
