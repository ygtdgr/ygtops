self.addEventListener("install", function (e) {
  self.skipWaiting();
});
self.addEventListener("activate", function (e) {
  e.waitUntil(self.clients.claim());
});
self.addEventListener("fetch", function (e) {
  var req = e.request;
  if (req.method !== "GET") return;
  if (req.url.indexOf("supabase.co") !== -1) return;
  e.respondWith(
    fetch(req).catch(function () {
      return caches.match(req);
    })
  );
});
self.addEventListener("push", function (event) {
  var data = { title: "YGT OPS", body: "Yeni bildirim var.", url: "https://app.ygtops.com.tr" };
  try {
    if (event.data) data = Object.assign(data, event.data.json());
  } catch (e) {}
  event.waitUntil(
    self.registration.showNotification(data.title || "YGT OPS", {
      body: data.body || "",
      icon: "icon-192.png",
      badge: "icon-192.png",
      data: { url: data.url || "https://app.ygtops.com.tr" },
      vibrate: [180, 90, 180]
    })
  );
});
self.addEventListener("notificationclick", function (event) {
  event.notification.close();
  var targetUrl = (event.notification.data && event.notification.data.url) || "https://app.ygtops.com.tr";
  event.waitUntil(
    clients.matchAll({ type: "window", includeUncontrolled: true }).then(function (list) {
      for (var i = 0; i < list.length; i++) {
        if (list[i].url && list[i].url.indexOf("ygtops") !== -1 && "focus" in list[i]) return list[i].focus();
      }
      return clients.openWindow(targetUrl);
    })
  );
