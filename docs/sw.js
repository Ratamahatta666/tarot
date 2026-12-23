// Tarot – offline režim. Při změně aplikace zvyš číslo verze.
const CACHE = 'tarot-v16';
const FILES = ['./', 'index.html', 'app.js', 'ai.js', 'cards.js', 'lessons.js', 'manifest.json', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png',
  'img/back.webp', 'img/c01.webp', 'img/c02.webp', 'img/c03.webp', 'img/c04.webp', 'img/c05.webp', 'img/c06.webp', 'img/c07.webp', 'img/c08.webp', 'img/c09.webp', 'img/c10.webp', 'img/c11.webp', 'img/c12.webp', 'img/c13.webp', 'img/c14.webp', 'img/m00.webp', 'img/m01.webp', 'img/m02.webp', 'img/m03.webp', 'img/m04.webp', 'img/m05.webp', 'img/m06.webp', 'img/m07.webp', 'img/m08.webp', 'img/m09.webp', 'img/m10.webp', 'img/m11.webp', 'img/m12.webp', 'img/m13.webp', 'img/m14.webp', 'img/m15.webp', 'img/m16.webp', 'img/m17.webp', 'img/m18.webp', 'img/m19.webp', 'img/m20.webp', 'img/m21.webp', 'img/p01.webp', 'img/p02.webp', 'img/p03.webp', 'img/p04.webp', 'img/p05.webp', 'img/p06.webp', 'img/p07.webp', 'img/p08.webp', 'img/p09.webp', 'img/p10.webp', 'img/p11.webp', 'img/p12.webp', 'img/p13.webp', 'img/p14.webp', 'img/s01.webp', 'img/s02.webp', 'img/s03.webp', 'img/s04.webp', 'img/s05.webp', 'img/s06.webp', 'img/s07.webp', 'img/s08.webp', 'img/s09.webp', 'img/s10.webp', 'img/s11.webp', 'img/s12.webp', 'img/s13.webp', 'img/s14.webp', 'img/w01.webp', 'img/w02.webp', 'img/w03.webp', 'img/w04.webp', 'img/w05.webp', 'img/w06.webp', 'img/w07.webp', 'img/w08.webp', 'img/w09.webp', 'img/w10.webp', 'img/w11.webp', 'img/w12.webp', 'img/w13.webp', 'img/w14.webp'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;
  // Obrázky karet se nemění: nejdřív z paměti telefonu.
  if (url.pathname.includes('/img/')) {
    e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
      return res;
    })));
    return;
  }
  // Ostatní: nejdřív síť (ať se aplikace sama aktualizuje), bez připojení z paměti.
  e.respondWith(
    fetch(req)
      .then(res => {
        if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req.mode === 'navigate' ? './' : req, copy)); }
        return res;
      })
      .catch(() => caches.match(req.mode === 'navigate' ? './' : req, { ignoreSearch: true }))
  );
});
