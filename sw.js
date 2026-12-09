/* Offline play for Super Mario 64 Plus Web (and the other versions on this site).
 *
 * - Pages (HTML) and game/manifest.json: network first, so updates arrive as soon as
 *   you're online; the saved copy is used when you're offline.
 * - Files with a version in their address (?v=...): saved once and reused. When a newer
 *   version of the same file is saved, the older copies are deleted.
 * - Everything else on this site (images, fonts, other versions' game files): the saved
 *   copy is shown right away and quietly refreshed in the background.
 *
 * The locked game files are the same for everyone (useless without a ROM); the ROM itself
 * never goes through here, it stays in the browser's own storage.
 */
var CACHE = 'sm64web-v1';

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE)
      .then(function (cache) { return cache.addAll(['./', 'manifest.webmanifest']); })
      .catch(function () {})
      .then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys()
      .then(function (keys) {
        return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
      })
      .then(function () { return self.clients.claim(); })
  );
});

function cacheable(response) {
  return response && response.status === 200 && response.type === 'basic';
}

// Saves a response; for versioned files, drops older versions of the same file
function put(request, response) {
  var url = new URL(request.url);
  return caches.open(CACHE).then(function (cache) {
    var done = cache.put(request, response);
    if (!url.searchParams.has('v')) return done;
    return done.then(function () {
      return cache.keys().then(function (keys) {
        return Promise.all(keys.map(function (k) {
          var u = new URL(k.url);
          if (u.pathname === url.pathname && u.search !== url.search) return cache.delete(k);
        }));
      });
    });
  });
}

function networkFirst(request) {
  return fetch(request).then(function (response) {
    if (cacheable(response)) put(request, response.clone());
    return response;
  }).catch(function () {
    return caches.match(request, { ignoreSearch: request.mode === 'navigate' }).then(function (hit) {
      return hit || caches.match('./');
    });
  });
}

function cacheFirst(request) {
  return caches.match(request).then(function (hit) {
    return hit || fetch(request).then(function (response) {
      if (cacheable(response)) put(request, response.clone());
      return response;
    });
  });
}

function staleWhileRevalidate(request, event) {
  return caches.match(request).then(function (hit) {
    var refresh = fetch(request).then(function (response) {
      if (cacheable(response)) put(request, response.clone());
      return response;
    });
    if (hit) { event.waitUntil(refresh.catch(function () {})); return hit; }
    return refresh;
  });
}

self.addEventListener('fetch', function (event) {
  var request = event.request;
  if (request.method !== 'GET' || request.headers.has('range')) return;
  var url = new URL(request.url);
  if (url.origin !== self.location.origin) return; // other sites (GitHub, etc.) aren't touched
  if (url.pathname.indexOf('/feedback/') !== -1) return;
  if (url.pathname.indexOf('/Music/') !== -1) return; // insert screen music streams; too big to keep offline
  if (/\/version\.txt$/.test(url.pathname)) return; // the "new version" check always asks the site

  if (request.mode === 'navigate' || /\/manifest\.json$/.test(url.pathname)) {
    event.respondWith(networkFirst(request));
  } else if (url.searchParams.has('v')) {
    event.respondWith(cacheFirst(request));
  } else {
    event.respondWith(staleWhileRevalidate(request, event));
  }
});

// The page sends the files it already loaded (before this worker took over) so they're
// saved too, and the game works offline from the very next visit
self.addEventListener('message', function (event) {
  var data = event.data || {};
  if (data.type !== 'cache-urls' || !Array.isArray(data.urls)) return;
  event.waitUntil(caches.open(CACHE).then(function (cache) {
    return Promise.all(data.urls.map(function (u) {
      var url = new URL(u, self.location.href);
      if (url.origin !== self.location.origin) return;
      return cache.match(url.href).then(function (hit) {
        if (hit) return;
        return fetch(url.href).then(function (response) {
          if (cacheable(response)) return put(new Request(url.href), response);
        }).catch(function () {});
      });
    })).then(function () {
      if (event.source) event.source.postMessage({ type: 'cached' });
    });
  }));
});
