// Shop service worker: makes the shop installable and shows a friendly page
// when offline. Shop pages are never stored on the device, so nothing a
// customer looked at is left behind and prices are always current.
const OFFLINE_URL = "/offline.html";
const PREFIX = "shop-offline-";
const CACHE = PREFIX + "v1";

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.add(OFFLINE_URL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  // Only this worker's old caches: the admin app keeps its own.
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith(PREFIX) && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  if (event.request.mode !== "navigate") return;
  event.respondWith(fetch(event.request).catch(() => caches.match(OFFLINE_URL)));
});
