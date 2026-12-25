/* 26/12/2026 Medawix Watch. القائمة لا تخرج من المتصفح. رصد عند فتح الموقع أو الرجوع له. */
(function(){
  'use strict';
  var key='mwWatch1', alerts='mwAlerts1', last='mwLastAlert1', feed=null, pending=null, failed=false, checked=0;
  var kinds={up:'زيادة السعر',down:'انخفاض السعر',short:'نقص محلي',local:'وصول لصيدلية بعد نقص'};
  var fav=window.mwFav, box=document.getElementById('mw-watch'), link=document.getElementById('mw-favlink');
  function read(k){try{return localStorage.getItem(k);}catch(e){return null;}}
  function store(k,val){
    try {if(val)localStorage.setItem(k,val);else localStorage.removeItem(k);return true;}
    catch(e){var note=document.getElementById('mw-fav-note');note.textContent='المتصفح ماقدرش يحفظ اختيار المراقبة.';note.hidden=false;return false;}
  }
  function today(){
    return new Intl.DateTimeFormat('sv-SE',{timeZone:'Africa/Cairo',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
  }
  function config(){
    var data=Object.create(null), ids=fav.list();
    try {
      JSON.parse(read(key)||'[]').forEach(function(row){
        if(Array.isArray(row)&&ids.indexOf(row[0])!==-1 && Object.prototype.hasOwnProperty.call(kinds,row[1]) &&
           /^20\d\d-\d\d-\d\d$/.test(row[2])){
          if(!data[row[0]])data[row[0]]=Object.create(null);
          data[row[0]][row[1]]=row[2];
        }
      });
    }catch(e){}
    return data;
  }
  function save(data){
    var rows=[];
    Object.keys(data).forEach(function(id){Object.keys(data[id]).forEach(function(k){rows.push([id,k,data[id][k]]);});});
    if(!store(key,rows.length?JSON.stringify(rows):null))return false;
    if(!rows.length){store(alerts,null);store(last,null);}
    return true;
  }
  function fmt(d){return d?d.split('-').reverse().join('/'):'غير متاح';}
  function stale(d){return !d || Date.parse(today())-Date.parse(d)>7*86400000;}
  function recent(data){
    var day=today();
    return feed?feed.events.filter(function(x){
      var from=data[x[0]] && data[x[0]][x[1]];
      return from && x[2]>from && x[2]<=day;
    }):[];
  }
  function description(x){
    var price=x[1]==='up'||x[1]==='down';
    return kinds[x[1]]+' · '+fmt(x[2])+(price?' · من '+x[3]+' إلى '+x[4]+' جنيه في قائمة موزّع':' · رصد صيدلية واحدة');
  }
  function supported(){return window.isSecureContext && 'Notification' in window && 'serviceWorker' in navigator;}
  function enabled(){return supported() && Notification.permission==='granted' && read(alerts)==='1';}
  async function register(){
    var reg=await navigator.serviceWorker.register('/medawix-alerts.js',{scope:'/medawix/alerts/'});
    if(!reg.active && reg.installing)await new Promise(function(resolve,reject){
      var worker=reg.installing;
      worker.addEventListener('statechange',function(){
        if(worker.state==='activated')resolve();
        if(worker.state==='redundant')reject(Error());
      });
    });
    if(!reg.active)throw Error();
    return reg;
  }
  var warning='';
  function paint(){
    var data=config(), hits=recent(data), count=Object.keys(data).length;
    if(link){
      link.classList.toggle('mw-unread',!!hits.length);
      if(hits.length)link.setAttribute('aria-label','المفضلة · تحديثات جديدة '+hits.length);
      else link.setAttribute('aria-label','المفضلة ('+fav.list().length+')');
    }
    if(!box)return;
    var now=today();
    var status=box.querySelector('[role=status]'), toggle=box.querySelector('[data-notify]');
    toggle.hidden=!count || !supported();
    toggle.textContent=enabled()?'أوقف إشعارات الزيارة':'فعّل إشعارات الزيارة';
    toggle.setAttribute('aria-pressed',String(enabled()));
    box.querySelector('[data-seen]').hidden=!hits.length;
    box.querySelector('[data-refresh]').hidden=!fav.list().length;
    status.textContent=warning || (failed?'تعذّر تحديث الرصد. اختياراتك محفوظة.':
      !feed && pending?'بنراجع آخر رصد…':!count?'اختار «راقب الدواء» تحت أي صنف محفوظ.':
      'بتراقب '+count+' صنف · '+(hits.length?'عندك '+hits.length+' تحديث جديد':'مفيش تحديث جديد مرصود بعد بدء المتابعة.'));
    var stamp=box.querySelector('[data-stamp]');
    stamp.textContent=feed?'آخر رصد للأسعار '+fmt(feed.prices)+' · محلي '+fmt(feed.local)+
      (stale(feed.prices)||stale(feed.local)?' · بعض البيانات قديمة أو غير متاحة.':''):'';
    box.querySelector('[data-support]').textContent=count&&!supported()?'إشعارات الجهاز مش متاحة في المتصفح ده. التحديثات هتظهر هنا.':'';
    document.querySelectorAll('#dgfav [data-monitor]').forEach(function(el){
      var id=el.dataset.monitor, prefs=data[id]||{}, active=Object.keys(prefs).length;
      el.querySelector('summary').textContent=active?'المراقبة مفعّلة · تعديل':'راقب الدواء';
      el.querySelectorAll('input').forEach(function(input){input.checked=!!prefs[input.value];});
      el.querySelector('[data-stop]').hidden=!active;
      var log=el.parentNode.querySelector('.mw-log');
      log.textContent='';
      hits.filter(function(x){return x[0]===id;}).forEach(function(x){
        var row=document.createElement('p');row.textContent=description(x);log.appendChild(row);
      });
      var prev=!log.childElementCount && feed && feed.events.find(function(x){return x[0]===id && x[2]<=now;});
      el.querySelector('[data-previous]').textContent=prev?'آخر رصد مسجّل · '+description(prev):'';
    });
  }
  async function notify(){
    if(!enabled() || failed || !feed)return;
    var newest=recent(config()).find(function(x){return !stale(x[2]);});
    if(!newest || (read(last)||'')>=today())return;
    try{
      var reg=await register();
      if(!enabled() || (read(last)||'')>=today() || !recent(config()).length || !store(last,today()))return;
      await reg.showNotification('Medawix',{body:'فيه تحديثات جديدة في المفضلة.',tag:'mw-update',icon:'/assets/medawix/favicon-48.png'});
    }catch(e){store(alerts,null);warning='إشعار الجهاز ماوصلش. التحديثات متاحة هنا.';paint();}
  }
  function refresh(force){
    if(!fav.list().length || (!box && !read(key)) || pending || (!force && Date.now()-checked<300000))return;
    checked=Date.now();failed=false;
    pending=fetch('/medawix/watch.json',{cache:'no-cache',credentials:'omit',referrerPolicy:'no-referrer'})
      .then(function(r){if(!r.ok)throw Error();return r.json();})
      .then(function(j){if(!Array.isArray(j.events))throw Error();feed=j;})
      .catch(function(){failed=true;})
      .then(function(){pending=null;paint();notify();});
    paint();
  }
  function seen(data){
    Object.keys(data).forEach(function(id){Object.keys(data[id]).forEach(function(k){
      data[id][k]=today();
    });});
    save(data);paint();
  }
  if(box){
    document.addEventListener('change',function(e){
      var input=e.target, el=input.closest('[data-monitor]');
      if(!el || !Object.prototype.hasOwnProperty.call(kinds,input.value))return;
      var id=el.dataset.monitor,data=config();
      if(!fav.has(id))return;
      if(!data[id])data[id]=Object.create(null);
      if(input.checked)data[id][input.value]=today();else delete data[id][input.value];
      warning='';save(data);paint();refresh();
    });
    document.addEventListener('click',async function(e){
      var btn=e.target.closest('button');if(!btn)return;
      warning='';
      if(btn.hasAttribute('data-stop')){
        var el=btn.closest('[data-monitor]'),data=config();delete data[el.dataset.monitor];save(data);
        el.open=false;el.querySelector('summary').focus();
      }else if(btn.hasAttribute('data-seen'))seen(config());
      else if(btn.hasAttribute('data-refresh'))refresh(true);
      else if(btn.hasAttribute('data-notify')){
        if(enabled())store(alerts,null);
        else {
          try{
            var perm=await Notification.requestPermission();
            if(perm!=='granted')warning='الإذن مش متاح. تقدر تتابع هنا أو تراجعه من إعدادات المتصفح.';
            else {await register();if(Object.keys(config()).length && store(alerts,'1'))store(last,today());}
          }catch(err){warning='المتصفح ماقدرش يفعّل الإشعارات. تابع هنا.';}
        }
      }else return;
      paint();
    });
  }
  function sync(){
    if(read(alerts) && !enabled())store(alerts,null);
    paint();refresh();
  }
  window.mwWatch={
    row:function(id){
      return '<section class="mw-follow"><div class="mw-log"></div><details data-monitor="'+id+'"><summary>راقب الدواء</summary>'+
        '<fieldset><legend>نبّهني من بكرة عند رصد</legend>'+Object.keys(kinds).map(function(k){
          return '<label><input type="checkbox" value="'+k+'">'+kinds[k]+'</label>';
        }).join('')+'</fieldset><p data-previous></p><button type="button" data-stop hidden>إيقاف مراقبة الصنف</button></details></section>';
    },paint:paint,
    changed:function(){if(read(key))save(config());sync();window.dispatchEvent(new Event('mw-favorites'));}
  };
  window.addEventListener('storage',function(e){if(!e.key||[key,alerts,'mwFav1'].includes(e.key))sync();});
  document.addEventListener('visibilitychange',function(){if(!document.hidden)sync();});
  window.addEventListener('pageshow',sync);
  sync();
})();
