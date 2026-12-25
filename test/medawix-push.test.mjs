import test from 'node:test';
import assert from 'node:assert/strict';
import {generateVAPIDKeys,generateRequestDetails} from 'web-push';
import {randomBytes} from 'node:crypto';
import {subscription,config,authorized,reserve,empty,leave,trial,enroll,deliver} from '../lib/medawix/push.mjs';
import {update} from '../lib/medawix/push-store.mjs';
import {GET as daily} from '../app/medawix/broadcast/route.js';
import {POST} from '../app/medawix/push/route.js';
const day='2026-12-26', next='2026-12-27';
const device=()=>({endpoint:'https://fcm.googleapis.com/fcm/send/'+randomBytes(24).toString('hex'),
  keys:{p256dh:generateVAPIDKeys().publicKey,auth:randomBytes(16).toString('base64url')}});
test('push is opt-in, no subscription content or drug names exposed',async()=>{
  assert.equal(config({}),null);
  const data=device(), sub=subscription({...data,drugs:['private']});
  assert.ok(sub);assert.ok(!('drugs' in sub));assert.equal(subscription({...data,endpoint:'https://example.com/demo'}),null);
  assert.equal(subscription({...data,expirationTime:1}),null);
  assert.equal((await daily(new Request('https://medawix.com/medawix/broadcast'))).status,401);
  assert.equal((await POST(new Request('https://medawix.com/medawix/push',{method:'POST'}))).status,403);
  assert.ok(!authorized(new Request('https://medawix.com/'),'test'));
});
test('daily release, de-duplication, cancellation and expiry without real push delivery',async()=>{
  const state=empty(),sub=device(),en=enroll(state,sub,'local',day);
  assert.equal(en.status,200);
  assert.equal(reserve(state,[['id','up',day]],day).length,0);
  assert.equal(reserve(state,[],next).length,0);
  const batch=reserve(state,[['id','up',next]],next);
  assert.equal(batch.length,1);assert.equal(reserve(state,[['id','up',next]],next).length,0);
  const vapidDetails={...generateVAPIDKeys(),subject:'https://medawix.com/contact'};
  const out=await deliver(batch,(s,text)=>{
    assert.equal(text,'{"kind":"daily"}');
    const packet=generateRequestDetails(s,text,{vapidDetails});
    assert.ok(packet.body.length>0);throw {statusCode:410};
  });
  assert.equal(out.gone.length,1);assert.equal(leave(state,'wrong'),false);assert.equal(leave(state,en.token),true);
  assert.equal(Object.keys(state.members).length,0);
});
test('private storage uses conditional writes and no write for repeated bulletin',async()=>{
  let n=0,body;
  const storage={get:async(k,opts)=>{assert.equal(opts.useCache,false);return !body?null:{stream:body,blob:{etag:'one'}};},
    put:async(k,v,opts)=>{assert.equal(opts.access,'private');if(n)assert.equal(opts.ifMatch,'one');body=v;n++;}};
  const sub=device();await update(s=>enroll(s,sub,'local',day),storage);
  for(let i=0;i<2;i++)await update(s=>reserve(s,[['id','up',next]],next),storage);
  assert.equal(n,2);
  const s=empty();
  for(let i=0;i<12;i++)assert.equal(enroll(s,device(),'ip',day).status,200);
  assert.equal(enroll(s,device(),'ip',day).status,429);
});
test('trial is limited to the consenting device, once per day, and leaves bulletin state untouched',()=>{
  const state=empty(), a=device(),b=device();
  const first=enroll(state,a,'first',day),other=enroll(state,b,'second',day);
  assert.equal(trial(state,randomBytes(32).toString('base64url'),day),null);
  assert.deepEqual(trial(state,first.token,day),a);
  assert.equal(trial(state,first.token,day),null);
  assert.equal(trial(state,enroll(state,a,'first',day).token,day),null);
  assert.deepEqual(trial(state,other.token,day),b);
  assert.equal(state.lastDay,'');
  assert.equal(reserve(state,[['id','down',next]],next).length,2);
  assert.ok(leave(state,other.token));
  assert.equal(trial(state,other.token,next),null);
});
import {readFileSync} from 'node:fs';
test('schedule preserves the previous refills job and only adds a single daily broadcast',()=>{
 const jobs=JSON.parse(readFileSync('vercel.json','utf8')).crons;
 assert.ok(jobs.some(x=>x.path==='/api/refills' && x.schedule==='0 9 * * *'));
 assert.deepEqual(jobs.filter(x=>x.path==='/medawix/broadcast'),[{path:'/medawix/broadcast',schedule:'0 7 * * *'}]);
});
