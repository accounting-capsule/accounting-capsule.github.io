/* Accounting Capsule service worker. Network-first, versioned cache, never caches downloads. */
const VERSION = 'ac-v1';
const CACHE = VERSION + '-pages';
const MAX_ENTRIES = 80;
const OFFLINE_URL = '/offline.html';
const PRECACHE = [OFFLINE_URL, '/assets/icons/icon-192.png', '/favicon.svg'];
const FILE_EXT = /\.(xlsx|xlsm|xls|csv|zip|rar|7z|pdf|docx?|pptx?|ics|mp4|mov|mp3|apk|exe)$/i;
const SKIP_PREFIX = ['/downloads/', '/assets/studies/', '/assets/uploads/', '/assets/downloads/'];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(PRECACHE); }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k.indexOf('ac-') === 0 && k !== CACHE; }).map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

function isDownload(url, req) {
  if (FILE_EXT.test(url.pathname)) return true;
  for (var i = 0; i < SKIP_PREFIX.length; i++) if (url.pathname.indexOf(SKIP_PREFIX[i]) === 0) return true;
  if (req.headers.has('range')) return true;
  return false;
}

function trim(cache) {
  return cache.keys().then(function (keys) {
    if (keys.length <= MAX_ENTRIES) return;
    var extra = keys.length - MAX_ENTRIES;
    return Promise.all(keys.filter(function (k) { return PRECACHE.indexOf(new URL(k.url).pathname) === -1; }).slice(0, extra).map(function (k) { return cache.delete(k); }));
  });
}

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname === '/sw.js') return;
  if (isDownload(url, req)) return;

  var isNav = req.mode === 'navigate';
  e.respondWith(
    fetch(req).then(function (res) {
      if (res && res.status === 200 && res.type === 'basic') {
        var copy = res.clone();
        caches.open(CACHE).then(function (c) { return c.put(req, copy).then(function () { return trim(c); }); });
      }
      return res;
    }).catch(function () {
      return caches.match(req, { ignoreSearch: isNav }).then(function (hit) {
        if (hit) return hit;
        if (isNav) return caches.match(OFFLINE_URL);
        return Response.error();
      });
    })
  );
});
