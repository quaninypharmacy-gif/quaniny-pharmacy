// إشعار عام بعد الاشتراك. لا اعتراض للطلبات ولا اسم صنف على شاشة القفل.
self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()));
self.addEventListener('push',event=>{
  event.waitUntil(self.registration.showNotification('Medawix',{
    body:'اتحدّث رصد سوق الدواء. افتح المفضلة لمراجعة الأصناف اللي بتتابعها.',
    tag:'mw-daily',icon:'/assets/medawix/apple-touch-180.png'
  }));
});
self.addEventListener('notificationclick',function(e){
  e.notification.close();
  e.waitUntil(self.clients.openWindow('/favorites'));
});
