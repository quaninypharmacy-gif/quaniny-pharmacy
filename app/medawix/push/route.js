import {sendNotification} from 'web-push';
import {config,subscription,enroll,leave,trial,cairo} from '../../../lib/medawix/push.mjs';
import {update} from '../../../lib/medawix/push-store.mjs';
export const dynamic='force-dynamic';
const reply=(status,body={})=>Response.json(body,{status,headers:{'Cache-Control':'private, no-store'}});
export async function GET(req) {
  const c=config();
  return reply(200,{key:new URL(req.url).hostname==='medawix.com' && c?c.publicKey:null});
}
export async function POST(req) {
  if(new URL(req.url).hostname!=='medawix.com'||req.headers.get('origin')!=='https://medawix.com')return reply(403);
  if(!/^application\/json(;|$)/i.test(req.headers.get('content-type')||''))return reply(415);
  const size=Number(req.headers.get('content-length'));
  if(size<=0 || size>4096)return reply(413);
  if(!config())return reply(503);
  const data=await req.json().catch(()=>null);
  try{
    if(data?.op==='off' && typeof data.token==='string'){
      await update(s=>leave(s,data.token));return reply(200,{ok:true});
    }
    if(data?.op==='trial'){
      const target=await update(s=>trial(s,data.token,cairo()));
      if(!target)return reply(429);
      try{
        await sendNotification(target,'{"kind":"trial"}',{vapidDetails:config(),TTL:120,timeout:7000,urgency:'high',topic:'mw-trial'});
        return reply(200,{ok:true});
      }catch(e){
        if(e.statusCode===404 || e.statusCode===410){
          await update(s=>leave(s,data.token));return reply(410);
        }
        return reply(502);
      }
    }
    const sub=subscription(data?.subscription);
    if(data?.op!=='on'||!sub)return reply(400);
    const ip=(req.headers.get('x-vercel-forwarded-for')||req.headers.get('x-real-ip')||'none').split(',')[0];
    const result=await update(s=>enroll(s,sub,ip,cairo()));
    return reply(result.status,result.token?{token:result.token}:{});
  }catch{return reply(503);}
}
