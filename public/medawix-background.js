// 26/12/2026 الاشتراك بالإشعار العام منفصل عن تنبيهات الزيارة. ممنوع إرسال قائمة متابعة.
(function(){
  'use strict';
  var box=document.getElementById('mw-push'), btn=document.getElementById('mw-subscribe'), msg=document.getElementById('mw-push-state');
  if(!box || !window.isSecureContext || !('Notification' in window) || !('serviceWorker' in navigator) || !('PushManager' in window))return;
  var trial=document.getElementById('mw-trial');
  var storage='mwPushCancel1',key='',reg=null,busy=false;
  function token(){try{return localStorage.getItem(storage);}catch(e){return '';}}
  function display(){
    box.hidden=!token() && (!key || !window.mwFav.list().length);
    btn.disabled=busy;
    trial.hidden=!token();
    trial.disabled=busy;
    btn.textContent=busy?'لحظة…':token()?'إلغاء إشعار الخلفية العام':'فعّل إشعار الخلفية العام';
    btn.setAttribute('aria-pressed',String(!!token()));
  }
  async function send(body){
    var r=await fetch('/medawix/push',{method:'POST',headers:{'Content-Type':'application/json'},credentials:'omit',
      referrerPolicy:'no-referrer',body:JSON.stringify(body)});
    if(!r.ok)throw Object.assign(Error(),{status:r.status});
    return r.json();
  }
  async function worker(){
    if(reg?.active)return reg;
    reg=await navigator.serviceWorker.register('/medawix-alerts.js',{scope:'/medawix/alerts/',updateViaCache:'none'});
    if(!reg.active)await new Promise(function(resolve,reject){
      var w=reg.installing||reg.waiting;
      if(!w)return reject(Error());
      var timer=setTimeout(reject,12000);
      function check(){if(w.state==='activated'){clearTimeout(timer);resolve();}}
      w.addEventListener('statechange',check);check();
    });
    return reg;
  }
  async function cancel(){
    if(!token()||busy)return;
    busy=true;display();
    try{
      var old=await navigator.serviceWorker.getRegistration('/medawix/alerts/');
      if(old && old.scope===location.origin+'/medawix/alerts/'){
        var sub=await old.pushManager.getSubscription();
        if(sub)await sub.unsubscribe();
      }
      await send({op:'off',token:token()});
      localStorage.removeItem(storage);
      msg.textContent='اتلغى إشعار الخلفية.';
    }catch(e){msg.textContent='تعذّر تأكيد الحذف من الخادم. جرّب الإلغاء تاني.';}
    finally{busy=false;display();}
  }
  async function optIn(){
    if(busy||!key)return;
    busy=true;msg.textContent='';display();
    var sub,receipt;
    try{
      localStorage.setItem('mwPushTest','1');localStorage.removeItem('mwPushTest');
      var permission=await Notification.requestPermission();
      if(permission!=='granted'){msg.textContent='الإذن مش متاح. راجع إعدادات الإشعارات في المتصفح.';return;}
      var active=await worker();
      var raw=atob(key.replace(/-/g,'+').replace(/_/g,'/')+'='.repeat((4-key.length%4)%4));
      sub=await active.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:Uint8Array.from(raw,function(c){return c.charCodeAt(0);})});
      receipt=await send({op:'on',subscription:sub.toJSON()});
      if(!receipt.token)throw Error();
      localStorage.setItem(storage,receipt.token);
      msg.textContent='اشتراكك في إشعار الخلفية العام اتفعّل.';
    }catch(e){
      if(sub)await sub.unsubscribe().catch(function(){});
      if(receipt?.token)await send({op:'off',token:receipt.token}).catch(function(){});
      msg.textContent='تعذّر تفعيل إشعار الخلفية. تقدر تتابع هنا أو تجرب تاني.';
    }finally{busy=false;display();}
  }
  trial.onclick=async function(){
    if(!token()||busy)return;
    busy=true;display();
    try{
      await send({op:'trial',token:token()});
      msg.textContent='خدمة المتصفح استلمت الإشعار التجريبي. لو مظهرش، راجع إعدادات الجهاز.';
    }catch(e){
      if(e.status===410){localStorage.removeItem(storage);msg.textContent='الاشتراك انتهى. فعّله من جديد.';}
      else msg.textContent=e.status===429?'التجربة متاحة مرة في اليوم لكل اشتراك.':'تعذّر إرسال التجربة.';
    }finally{busy=false;display();}
  };
  btn.onclick=function(){return token()?cancel():optIn();};
  async function reconcile(){
    display();
    if(token()&&!busy){
      var old=await navigator.serviceWorker.getRegistration('/medawix/alerts/');
      var sub=old && await old.pushManager.getSubscription();
      if(!sub || Notification.permission!=='granted' || (sub.expirationTime && sub.expirationTime<=Date.now()))await cancel();
    }
  }
  function check(){reconcile().catch(function(){msg.textContent='تعذّر التأكد من اشتراك الجهاز.';});}
  window.addEventListener('mw-favorites',check);
  window.addEventListener('storage',display);
  document.addEventListener('visibilitychange',function(){if(!document.hidden)check();});
  fetch('/medawix/push',{credentials:'omit',referrerPolicy:'no-referrer'}).then(function(r){return r.json();})
    .then(function(j){key=j.key||'';return reconcile();}).catch(display);
})();
