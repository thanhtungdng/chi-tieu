// Giữ bản giao diện gần nhất trên máy để mất mạng vẫn mở được app. Có mạng thì luôn lấy bản mới; số liệu không đi qua đây.
var CACHE = 'giao-dien', WAIT = 4000;
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(['./', 'config.js', 'manifest.webmanifest', 'apple-touch-icon.png'].map(function (u) { return new Request(u, { cache: 'reload' }); })); }));
  self.skipWaiting();
});
self.addEventListener('activate', function (e) { e.waitUntil(self.clients.claim()); });
self.addEventListener('fetch', function (e) {
  var r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  var key = r.mode === 'navigate' ? './' : r;
  var net = fetch(r.mode === 'navigate' ? r.url : r, { cache: 'no-cache' }).then(function (res) {
    if (!res.ok) return res;
    var copy = res.clone();
    return caches.open(CACHE).then(function (c) { return c.put(key, copy); }).then(function () { return res; }, function () { return res; });
  });
  var kept = function () { return caches.match(key, { ignoreSearch: true }); };
  e.waitUntil(net.catch(function () {}));
  // Mạng quá chậm: hiện bản đã giữ, lần mở sau sẽ là bản mới
  var slow = new Promise(function (ok) { setTimeout(ok, WAIT); }).then(kept).then(function (x) { return x || net; });
  e.respondWith(Promise.race([net.catch(function (err) { return kept().then(function (x) { if (x) return x; throw err; }); }), slow]));
});
