/* YGT OPS service worker - v11.3 */
var APP_URL = self.registration.scope;

var OFFLINE_HTML = '<!doctype html><html lang="tr"><head><meta charset="utf-8">' +
  '<meta name="viewport" content="width=device-width, initial-scale=1"><title>YGT OPS</title></head>' +
  '<body style="margin:0;min-height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;background:#121116;color:#fff;font:16px/1.5 system-ui,sans-serif;text-align:center;padding:24px;box-sizing:border-box">' +
  '<strong style="font-size:20px">\u0130nternet ba\u011flant\u0131s\u0131 yok</strong>' +
  '<span>Ba\u011flant\u0131n\u0131 kontrol edip tekrar dene.</span>' +
  '<button onclick="location.reload()" style="min-height:48px;padding:0 24px;border:0;border-radius:12px;background:#d80a0a;color:#fff;font:700 16px system-ui,sans-serif">Tekrar dene</button>' +
  '</body></html>';

self.addEventListener("install", function () {
  self.skipWaiting();
});

self.addEventListener("activate", function (e) {
  e.waitUntil(self.clients.claim());
});

// Sayfa once sunucudan sorulur. Ag 5 saniye cevap vermezse telefondaki son kopya acilir, beyaz ekran kalmaz.
var STORE = "ygt-sayfa-1", LIB = /\/@supabase\/supabase-js@[\d.]+\/dist\/umd\/supabase\.min\.js$/;

function openPage(e) {
  var url = e.request.url, isApp = url.split(/[?#]/)[0].replace(/index\.html$/, "") === APP_URL;
  var net = fetch(url, { cache: "no-cache", credentials: "same-origin" }).then(function (r) {
    if (r.ok && isApp) { var c = r.clone(); e.waitUntil(caches.open(STORE).then(function (s) { return s.put(APP_URL, c); }).catch(function () {})); }
    return r;
  });
  e.waitUntil(net.catch(function () {}));
  var old = isApp ? caches.match(APP_URL).catch(function () {}) : Promise.resolve();
  return old.then(function (o) {
    if (!o) return net;
    return Promise.race([net.then(function (r) { return r.status >= 500 ? o : r; }), new Promise(function (y) { setTimeout(function () { y(o); }, 5000); })]).catch(function () { return o; });
  }).catch(function () {
    return new Response(OFFLINE_HTML, { headers: { "Content-Type": "text/html; charset=utf-8" } });
  });
}
// Surumu adresinde yazili kutuphane hic degismez, bir kere inince telefonda kalir
function openLib(e) {
  return caches.match(e.request.url).catch(function () {}).then(function (o) {
    return o || fetch(e.request.url, { mode: "cors", credentials: "omit" }).then(function (r) {
      if (r.ok) { var c = r.clone(); e.waitUntil(caches.open(STORE).then(function (s) { return s.put(e.request.url, c); }).catch(function () {})); }
      return r;
    });
  });
}
self.addEventListener("fetch", function (e) {
  if (e.request.mode === "navigate") return e.respondWith(openPage(e));
  if (e.request.method === "GET" && LIB.test(e.request.url)) e.respondWith(openLib(e));
});

self.addEventListener("push", function (e) {
  var data = { title: "YGT OPS", body: "Yeni bildirim var.", url: APP_URL };
  try {
    if (e.data) data = Object.assign(data, e.data.json());
  } catch (err) {}
  e.waitUntil(
    self.registration.showNotification(data.title || "YGT OPS", {
      body: data.body || "",
      icon: "icon-192.png",
      badge: "badge-96.png",
      data: { url: data.url || APP_URL },
      vibrate: [180, 90, 180]
    })
  );
});

self.addEventListener("notificationclick", function (e) {
  e.notification.close();
  var target = (e.notification.data && e.notification.data.url) || APP_URL;
  e.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(function (list) {
      for (var i = 0; i < list.length; i++) {
        if (list[i].url.indexOf(APP_URL) === 0 && "focus" in list[i]) return list[i].focus();
      }
      return self.clients.openWindow(target);
    })
  );
});
