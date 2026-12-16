const CACHE = 'agenda-arco-4fa570dacb';
const FONTES = 'https://fonts.googleapis.com/css2?family=Onest:wght@400;500;600;700&family=Gabarito:wght@600;700&family=Young+Serif&family=Unbounded:wght@500;600&display=swap';
const ARQ = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'apple-touch-icon.png'];
async function guardarFontes(c) {
  const r = await fetch(FONTES);
  if (!r.ok) return;
  const css = await r.clone().text();
  await c.put(FONTES, r);
  // só os blocos latinos: cobrem todo o português
  const urls = [...css.matchAll(/\/\* latin(?:-ext)? \*\/[^}]*url\(([^)]+)\)/g)].map(m => m[1]);
  await Promise.all([...new Set(urls)].map(u => c.add(u).catch(() => {})));
}
self.addEventListener('install', e => e.waitUntil((async () => {
  const c = await caches.open(CACHE);
  await c.addAll(ARQ.map(u => new Request(u, { cache: 'reload' })));
  await self.skipWaiting();
})()));
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('agenda-arco-') && k !== CACHE) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('message', e => {
  if (e.data === 'fontes') e.waitUntil(caches.open(CACHE).then(async c => (await c.match(FONTES)) || guardarFontes(c)).catch(() => {}));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    if (e.request.mode === 'navigate') {
      const rede = fetch(new Request('./', { cache: 'no-cache' })).then(async r => {
        if (!r.ok) throw 0;
        await c.put('./', r.clone());
        return r;
      });
      e.waitUntil(rede.catch(() => {}));
      const lenta = new Promise((_, x) => setTimeout(x, 3000));
      try { return await Promise.race([rede, lenta]); } catch (x) {}
    }
    const r = await c.match(e.request, { ignoreSearch: e.request.mode === 'navigate' });
    if (r) return r;
    try { return await fetch(e.request); }
    catch (x) { if (e.request.mode === 'navigate') return c.match('./'); throw x; }
  })());
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window' }).then(a => a[0] ? a[0].focus() : self.clients.openWindow('./')));
});
