// إشعار محلي بطلب المستخدم فقط. لا اعتراض للشبكة ولا Push subscription.
self.addEventListener('notificationclick',function(e){
  e.notification.close();
  e.waitUntil(self.clients.openWindow('/favorites'));
});
