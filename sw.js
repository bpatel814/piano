// Birthday Piano offline support (redesign item 9). The page and the game module come from the network first, so
// an update reaches the family on the next open; the cached copy is used when offline, when the server errors, and
// when a connected but slow network has not answered within SLOW_MS. Pictures are cache-first.
// VERSION is stamped with the commit by the publish workflow, which also clears old caches.
const VERSION = '557fa72';
const CACHE = 'birthday-piano-' + VERSION;
importScripts('./sw-shell.js?v=557fa72');
// After an offline (or slow) navigation, let its boot imports use the same cached build
// without waiting for Windows WebKit's connection retry, or a slow Wi-Fi, on each dependency.
let offlineBootUntil = 0;
// Weak Wi-Fi (A9, Dec 9): wait this long for the network, then use this build's cached copy.
const SLOW_MS = 2500;
// GitHub Pages sometimes answers one file with a passing 503. Three tries per file, so one
// error does not cost the whole offline copy; the install still fails if a file stays missing.
async function fetchWithRetry(path, tries = 3) {
  for (let attempt = 1; ; attempt++) {
    try {
      const res = await fetch(new Request(path, { cache: 'no-cache' }));
      if (res.ok || attempt >= tries || (res.status < 500 && res.status !== 408 && res.status !== 429)) return res;
    } catch (error) {
      if (attempt >= tries) throw error;
    }
    await new Promise(ok => setTimeout(ok, 400 * attempt));
  }
}
self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    // A few files at a time leave connections available for the first song as the art library grows.
    const queue = [...SHELL], missing = [];
    async function worker() {
      for (let path = queue.shift(); path !== undefined; path = queue.shift()) {
        const res = await fetchWithRetry(path).catch(() => null);
        if (res?.ok) await cache.put(path, res);
        else missing.push(path);
      }
    }
    await Promise.all(Array.from({ length: 8 }, worker));
    if (missing.length) throw new Error('Offline copy incomplete: ' + missing.slice(0, 3).join(', '));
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
      // A module stamped for another build never gets this build's cached code.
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
      let refresh;
      const network = fetch(req).then(res => {
        if (res.ok && belongsToBuild) {
          const copy = res.clone();
          refresh = caches.open(CACHE).then(c => c.put(req, copy));
        }
        return res;
      });
      // A late answer still refreshes the cache for the next open.
      e.waitUntil(network.then(() => refresh, () => {}).catch(() => {}));
      const cached = await cachedShell();
      if (!cached) {
        try {
          const res = await network;
          if (navigate) offlineBootUntil = 0;
          return res;
        } catch {
          if (navigate) offlineBootUntil = Date.now() + 15000;
          return Response.error();
        }
      }
      let timer;
      const slow = new Promise(ok => { timer = setTimeout(ok, SLOW_MS, null); });
      try {
        const res = await Promise.race([network, slow]);
        if (res && res.status < 500) {
          if (navigate) offlineBootUntil = 0;
          return res;
        }
      } catch {}
      finally { clearTimeout(timer); }
      // Offline, a server error, or still waiting after SLOW_MS: this build's cached copy.
      if (navigate) offlineBootUntil = Date.now() + 15000;
      return cached;
    })());
  } else {
    e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(res => { const copy = res.clone(); if (res.ok) caches.open(CACHE).then(c => c.put(req, copy)); return res; })));
  }
});
