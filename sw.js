// Λειτουργία χωρίς ίντερνετ για το Player
var CACHE = 'garipis-player-v1';
var CDN = /^https:\/\/(cdn\.tailwindcss\.com|fonts\.googleapis\.com|fonts\.gstatic\.com)\//;
var FILES = [
  './player.html',
  'https://cdn.tailwindcss.com/',
  'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap'
];

self.addEventListener('install', function (e) {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return Promise.all(FILES.map(function (u) {
      var req = new Request(u, { mode: u.indexOf('http') === 0 ? 'no-cors' : 'same-origin' });
      return fetch(req).then(function (r) {
        if (r.ok || r.type === 'opaque') return c.put(req, r);
      }).catch(function () {});
    }));
  }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;

  function save(r) {
    if (r.ok || r.type === 'opaque') {
      var copy = r.clone();
      e.waitUntil(caches.open(CACHE).then(function (c) { return c.put(req, copy); }));
    }
    return r;
  }

  if (CDN.test(req.url)) {
    // Εξωτερικά αρχεία: πρώτα από τη μνήμη
    e.respondWith(caches.match(req).then(function (hit) { return hit || fetch(req).then(save); }));
  } else if (req.url.indexOf(self.registration.scope) === 0) {
    // Η εφαρμογή: πρώτα από το ίντερνετ (για να έρχονται οι αλλαγές), αλλιώς από τη μνήμη
    e.respondWith(fetch(req).then(save).catch(function () {
      return caches.match(req, { ignoreSearch: true });
    }));
  }
});
