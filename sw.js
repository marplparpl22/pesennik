// Чтобы песенник открывался на телефоне без интернета. Файл лежит рядом с программой. Не менять.
const CACHE = 'vocal90-app-1';
const PAGE = './vocal90_v2.html';
const FILES = [PAGE, './manifest.webmanifest', './icon.png'];

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.add(PAGE);
    await Promise.allSettled(FILES.slice(1).map(f => cache.add(f)));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith('vocal90-app-') && k !== CACHE) await caches.delete(k);
    await self.clients.claim();
  })());
});

// Сначала свежая версия из интернета. Нет связи или она медленная – сохранённая
self.addEventListener('fetch', e => {
  const own = FILES.map(f => new URL(f, self.registration.scope).href);
  const url = e.request.url.split(/[?#]/)[0];
  if (e.request.method !== 'GET' || !own.includes(url)) return;
  const fresh = fetch(e.request).then(async res => {
    if (res.ok) await (await caches.open(CACHE)).put(url, res.clone());
    return res;
  });
  e.waitUntil(fresh.catch(() => {}));
  e.respondWith((async () => {
    const saved = await (await caches.open(CACHE)).match(url);
    if (!saved) return fresh;
    const slow = new Promise(r => setTimeout(r, 3000, saved));
    return Promise.race([fresh.then(r => (r.ok ? r : saved)).catch(() => saved), slow]);
  })());
});
