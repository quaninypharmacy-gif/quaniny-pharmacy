// إشعار عام بعد الاشتراك. لا اعتراض للطلبات ولا اسم صنف على شاشة القفل.
self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()));
self.addEventListener('push',event=>{
  var trial=false;
  try{trial=event.data && event.data.json().kind==='trial';}catch(e){}
  event.waitUntil(self.registration.showNotification('Medawix',{
    body:trial?'إشعار تجريبي من ميداويكس. إشعارات الخلفية شغالة على الجهاز ده.':'اتحدّث رصد سوق الدواء. افتح المفضلة لمراجعة الأصناف اللي بتتابعها.',
    tag:trial?'mw-trial':'mw-daily',icon:'/assets/medawix/apple-touch-180.png'
  }));
});
self.addEventListener('notificationclick',function(e){
  e.notification.close();
  e.waitUntil(self.clients.openWindow('/favorites'));
});
