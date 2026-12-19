'use strict';
const namePrefix = 'shiva-cutlab-' + self.registration.scope;
const cacheName = namePrefix + 'v2';
const home = new URL('./index.html', self.location.href).href;

self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache => cache.add(home)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys
    .filter(k => k.startsWith(namePrefix) && k !== cacheName)
    .map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  url.search = '';
  if (event.request.mode !== 'navigate' || ![home, self.registration.scope].includes(url.href)) return;
  event.respondWith((async () => {
    const cache = await caches.open(cacheName);
    try {
      const response = await fetch(home, {cache:'no-cache'});
      if (response.ok) {
        await cache.put(home, response.clone()).catch(() => {});
        return response;
      }
      return await cache.match(home) || response;
    } catch {
      return await cache.match(home) || Response.error();
    }
  })());
});
