// Birthday Piano offline support (redesign item 9). The page and the game module come from the network first, so
// an update reaches the family on the next open; the cached copy is used only when offline. Pictures are cache-first.
// VERSION is stamped with the commit by the publish workflow, which also clears old caches.
const VERSION = '5173a9c';
const CACHE = 'birthday-piano-' + VERSION;
importScripts('./sw-shell.js?v=5173a9c');
// After an offline navigation, let its boot imports use the same cached build
// without waiting for Windows WebKit's connection retry on each dependency.
let offlineBootUntil = 0;
self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    // Small batches leave connections available for the first song as the art library grows.
    for (let i = 0; i < SHELL.length; i += 12) await cache.addAll(SHELL.slice(i, i + 12));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('birthday-piano-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;
  const isShell = req.mode === 'navigate' || /\.(?:html|css|mjs|webmanifest)$/.test(url.pathname) || url.pathname.endsWith('/');
  if (isShell) {
    e.respondWith((async () => {
      const navigate = req.mode === 'navigate';
      const stamp = url.searchParams.get('v');
      const belongsToBuild = stamp === null || stamp === VERSION;
      async function cachedShell() {
        if (!belongsToBuild) return;
        const cache = await caches.open(CACHE);
        const exact = await cache.match(req);
        if (exact) return exact;
        const key = new URL(url);
        key.searchParams.delete('v');
        return (stamp && await cache.match(key.href)) || (navigate && await cache.match('./index.html'));
      }
      if (!navigate && Date.now() < offlineBootUntil) {
        const cached = await cachedShell();
        if (cached) return cached;
      }
      try {
        const res = await fetch(req);
        if (navigate) offlineBootUntil = 0;
        if (res.ok && belongsToBuild) {
          const copy = res.clone();
          caches.open(CACHE).then(c => c.put(req, copy));
        }
        return res;
      } catch {
        if (navigate) offlineBootUntil = Date.now() + 15000;
        return await cachedShell() || Response.error();
      }
    })());
  } else {
    e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(res => { const copy = res.clone(); if (res.ok) caches.open(CACHE).then(c => c.put(req, copy)); return res; })));
  }
});
