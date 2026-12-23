// Offline support. Network first (so new versions show up right away), cache as the fallback.
const CACHE = 'barnside-market-v4';
const SHELL = [
  './', 'index.html', 'manifest.webmanifest',
  'js/main.js', 'js/build.js', 'js/assets.js', 'js/audio.js', 'js/levels.js', 'js/nav.js', 'js/menu.js',
  'vendor/three.module.min.js', 'vendor/addons/utils/SkeletonUtils.js',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-180.png', 'audio/bgm.mp3',
  "models/bakery.jpg",
  "models/bakery.json",
  "models/barn.jpg",
  "models/barn.json",
  "models/beehive.jpg",
  "models/beehive.json",
  "models/berry_plant.jpg",
  "models/berry_plant.json",
  "models/carrot_plant.jpg",
  "models/carrot_plant.json",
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
  "models/item_bread.jpg",
  "models/item_bread.json",
  "models/item_carrot.jpg",
  "models/item_carrot.json",
  "models/item_corn.jpg",
  "models/item_corn.json",
  "models/item_egg.jpg",
  "models/item_egg.json",
  "models/item_honey.jpg",
  "models/item_honey.json",
  "models/item_milk.jpg",
  "models/item_milk.json",
  "models/item_pie.jpg",
  "models/item_pie.json",
  "models/item_pumpkin.jpg",
  "models/item_pumpkin.json",
  "models/item_sunflower.jpg",
  "models/item_sunflower.json",
  "models/item_tomato.jpg",
  "models/item_tomato.json",
  "models/item_wheat.jpg",
  "models/item_wheat.json",
  "models/item_wool.jpg",
  "models/item_wool.json",
  "models/pie_kitchen.jpg",
  "models/pie_kitchen.json",
  "models/pine.jpg",
  "models/pine.json",
  "models/pumpkin_plant.jpg",
  "models/pumpkin_plant.json",
  "models/scarecrow.jpg",
  "models/scarecrow.json",
  "models/sheep.jpg",
  "models/sheep.json",
  "models/stall.jpg",
  "models/stall.json",
  "models/sunflower_plant.jpg",
  "models/sunflower_plant.json",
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
  const range = e.request.headers.get('range');
  if (range) { // audio is fetched in byte ranges: pass through online, cut the piece from the cached file offline
    e.respondWith(fetch(e.request).catch(() => sliceFromCache(e.request.url, range)));
    return;
  }
  e.respondWith(
    fetch(e.request).then(res => {
      if (res.status === 200 || res.type === 'opaque') { const copy = res.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)).catch(() => {}); }
      return res;
    }).catch(() => caches.match(e.request, { ignoreSearch: true }))
  );
});

async function sliceFromCache(url, range) {
  const hit = await caches.match(url, { ignoreSearch: true });
  if (!hit) return new Response('', { status: 504 });
  const buf = await hit.arrayBuffer();
  const m = /bytes=(\d+)-(\d*)/.exec(range) || [];
  const start = +m[1] || 0, end = m[2] ? Math.min(+m[2], buf.byteLength - 1) : buf.byteLength - 1;
  return new Response(buf.slice(start, end + 1), {
    status: 206,
    headers: { 'Content-Type': hit.headers.get('Content-Type') || 'audio/mpeg', 'Accept-Ranges': 'bytes', 'Content-Range': `bytes ${start}-${end}/${buf.byteLength}` },
  });
}
