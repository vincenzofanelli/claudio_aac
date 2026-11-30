var CACHE = 'claudio-aac-v35';

self.addEventListener('install', function(e) {
  e.waitUntil(
    caches.open(CACHE).then(function(c) {
      return c.addAll(['./']);
    }).catch(function() {})
  );
  self.skipWaiting(); // attiva subito il nuovo SW senza aspettare che le tab esistenti si chiudano
});

self.addEventListener('activate', function(e) {
  e.waitUntil(
    caches.keys().then(function(ks) {
      return Promise.all(ks.filter(function(k) { return k !== CACHE; }).map(function(k) { return caches.delete(k); }));
    })
  );
  self.clients.claim();
});

self.addEventListener('fetch', function(e) {
  // Navigazione (documento HTML principale): network-first → fallback cache
  if (e.request.mode === 'navigate') {
    e.respondWith(
      fetch(e.request).then(function(nr) {
        if (nr && nr.status === 200) {
          var cr = nr.clone();
          caches.open(CACHE).then(function(c) { c.put(e.request, cr); });
        }
        return nr;
      }).catch(function() {
        return caches.match('./');
      })
    );
    return;
  }
  // Tutte le altre risorse: cache-first → network → errore pulito
  e.respondWith(
    caches.match(e.request).then(function(r) {
      return r || fetch(e.request).then(function(nr) {
        if (nr && nr.status === 200) {
          var cr = nr.clone();
          caches.open(CACHE).then(function(c) { c.put(e.request, cr); });
        }
        return nr;
      }).catch(function() {
        return Response.error();
      });
    })
  );
});

self.addEventListener('message', function(e) {
  if (e.data === 'skipWaiting') self.skipWaiting();
});
