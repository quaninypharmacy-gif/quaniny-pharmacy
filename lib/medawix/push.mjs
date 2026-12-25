// 26/12/2026 إشعار عام فقط. لا نرسل معرّف صنف أو اسم دواء لخادم الإشعارات.
import {createHash,randomBytes,timingSafeEqual} from 'node:crypto';
const hash=v=>createHash('sha256').update(v).digest('hex');
const cleanKey=(s,n)=>typeof s==='string' && /^[A-Za-z0-9_-]+$/.test(s) && Buffer.from(s,'base64url').length===n;
export function config(env=process.env) {
  if(!env.BLOB_READ_WRITE_TOKEN || !env.CRON_SECRET || env.CRON_SECRET.length<32 ||
     !cleanKey(env.MW_VAPID_PUBLIC,65) || !cleanKey(env.MW_VAPID_PRIVATE,32))return null;
  return {publicKey:env.MW_VAPID_PUBLIC,privateKey:env.MW_VAPID_PRIVATE,subject:'https://medawix.com/contact'};
}
export function authorized(req,secret){
  const header=req.headers.get('authorization')||'';
  return !!secret && timingSafeEqual(Buffer.from(hash(header)),Buffer.from(hash('Bearer '+secret)));
}
// لا روابط خارج نطاق خدمات الإشعار المعروفة، ولا نحتفظ بأي حقول إضافية من العميل.
export function subscription(input) {
  const {endpoint,keys,expirationTime}=input||{};
  if(typeof endpoint!=='string' || endpoint.length>1800 || !cleanKey(keys?.p256dh,65) ||
     !cleanKey(keys?.auth,16) || Buffer.from(keys.p256dh,'base64url')[0]!==4)return null;
  if(!/^https:\/\/(?:fcm\.googleapis\.com\/(?:fcm\/send|wp)\/|updates\.push\.services\.mozilla\.com\/wpush\/v[12]\/|web\.push\.apple\.com\/Q|[a-z0-9-]+\.notify\.windows\.com\/w\/)[a-zA-Z0-9_=:%/?&+.-]{16,}$/.test(endpoint))return null;
  if(expirationTime!=null && (!Number.isSafeInteger(expirationTime) || expirationTime<=Date.now()))return null;
  return {endpoint,keys:{auth:keys.auth,p256dh:keys.p256dh},expirationTime:expirationTime||null};
}
export const empty=()=>({members:{},rates:{},lastDay:''});
export const cairo=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Africa/Cairo'}).format(new Date());
export function enroll(state,sub,ip,day){
  const id=hash(sub.endpoint);
  const prev=state.members[id];
  if(prev && prev.sub.keys.auth!==sub.keys.auth)return {status:409};
  if(!prev && Object.keys(state.members).length>=300)return {status:429};
  if(state.rateDay!==day){state.rateDay=day;state.rates={};}
  const code=hash(day+'/'+ip);
  if((state.rates[code]||0)>=12)return {status:429};
  state.rates[code]=(state.rates[code]||0)+1;
  const token=randomBytes(32).toString('base64url');
  state.members[id]={sub,token:hash(token),start:prev?.start||day,trialDay:prev?.trialDay||''};
  return {status:200,token};
}
// الاختبار متاح مرة يوميًا لصاحب الاشتراك نفسه فقط، من غير تغيير تاريخ الرصد.
export function trial(state,token,day){
  if(!cleanKey(token,32))return null;
  const digest=hash(token);
  const row=Object.values(state.members).find(x=>x.token===digest);
  if(!row || row.trialDay===day)return null;
  row.trialDay=day;
  return row.sub;
}
export function leave(state,token){
  if(!cleanKey(token,32))return false;
  for(const [id,row] of Object.entries(state.members)){
    if(row.token===hash(token)){delete state.members[id];return true;}
  }
  return false;
}
// رصد جديد في السجل العام فقط. لا تنبيه من مجرد نشر نسخة أو من حذف بيانات.
export function reserve(state,events,day){
  const batch=[];
  if(state.lastDay>=day)return batch;
  const recent=events.filter(e=>e[2]<=day && Date.parse(day)-Date.parse(e[2])<=7*86400000);
  const latest=recent.map(e=>e[2]).sort().pop();
  if(!latest)return batch;
  for(const [id,row] of Object.entries(state.members)){
    if(row.sub.expirationTime && row.sub.expirationTime<=Date.now()){delete state.members[id];continue;}
    if(row.start>=latest)continue;
    row.start=latest;
    batch.push([id,row]);
  }
  if(batch.length)state.lastDay=day;
  return batch;
}
export async function deliver(batch,send) {
  const gone=[];
  let ok=0,failed=0;
  const payload=JSON.stringify({kind:'daily'});
  for(let i=0;i<batch.length;i+=12){
    await Promise.all(batch.slice(i,i+12).map(async ([id,row])=>{
      try{
        await send(row.sub,payload);ok++;
      }catch(e){
        if([404,410].includes(e.statusCode))gone.push([id,row.token]);else failed++;
      }
    }));
  }
  return {ok,failed,gone};
}
