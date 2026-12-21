// Offline support. Network first (so new versions show up right away), cache as the fallback.
const CACHE = 'barnside-market-v2';
const SHELL = [
  './', 'index.html', 'manifest.webmanifest',
  'js/main.js', 'js/build.js', 'js/assets.js', 'js/audio.js',
  'vendor/three.module.min.js', 'vendor/addons/utils/SkeletonUtils.js',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-180.png',
  "models/barn.jpg",
  "models/barn.json",
  "models/berry_plant.jpg",
  "models/berry_plant.json",
  "models/chicken.jpg",
  "models/chicken.json",
  "models/compost.jpg",
  "models/compost.json",
  "models/coop.jpg",
  "models/coop.json",
  "models/corn_plant.jpg",
  "models/corn_plant.json",
  "models/counter.jpg",
  "models/counter.json",
  "models/cow.jpg",
  "models/cow.json",
  "models/cowshed.jpg",
  "models/cowshed.json",
  "models/customer_a.jpg",
  "models/customer_a.json",
  "models/customer_b.jpg",
  "models/customer_b.json",
  "models/customer_c.jpg",
  "models/customer_c.json",
  "models/farmer.jpg",
  "models/farmer.json",
  "models/item_berry.jpg",
  "models/item_berry.json",
  "models/item_corn.jpg",
  "models/item_corn.json",
  "models/item_egg.jpg",
  "models/item_egg.json",
  "models/item_milk.jpg",
  "models/item_milk.json",
  "models/item_tomato.jpg",
  "models/item_tomato.json",
  "models/item_wheat.jpg",
  "models/item_wheat.json",
  "models/pine.jpg",
  "models/pine.json",
  "models/scarecrow.jpg",
  "models/scarecrow.json",
  "models/stall.jpg",
  "models/stall.json",
  "models/tomato_plant.jpg",
  "models/tomato_plant.json",
  "models/tree.jpg",
  "models/tree.json",
  "models/wheat_plant.jpg",
  "models/wheat_plant.json",
  "models/worker.jpg",
  "models/worker.json",
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    fetch(e.request).then(res => {
      if (res.ok || res.type === 'opaque') { const copy = res.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
      return res;
    }).catch(() => caches.match(e.request, { ignoreSearch: true }))
  );
});
