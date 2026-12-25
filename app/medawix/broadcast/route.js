import {sendNotification} from 'web-push';
import {config,authorized,reserve,cairo,deliver} from '../../../lib/medawix/push.mjs';
import {update} from '../../../lib/medawix/push-store.mjs';
export const dynamic='force-dynamic';
export const maxDuration=180;
export async function GET(req){
  const keys=config();
  if(!keys || !authorized(req,process.env.CRON_SECRET))return new Response(null,{status:401});
  try{
    const r=await fetch('https://medawix.com/medawix/watch.json',{cache:'no-store',redirect:'error',signal:AbortSignal.timeout(8000)});
    if(!r.ok)throw Error();
    const {events}=await r.json();
    const batch=await update(s=>reserve(s,events,cairo()));
    const {ok,failed,gone}=await deliver(batch,(sub,text)=>sendNotification(sub,text,{
      vapidDetails:keys,TTL:21600,timeout:4500,urgency:'normal',topic:'medawix-daily'
    }));
    if(gone.length)await update(s=>{
      for(const [id,token] of gone)if(s.members[id]?.token===token)delete s.members[id];
    });
    return Response.json({ok,failed,expired:gone.length},{headers:{'Cache-Control':'no-store'}});
  }catch{return new Response(null,{status:503});}
}
