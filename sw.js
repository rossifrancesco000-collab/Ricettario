/* Fa aprire il Ricettario anche senza rete. Va caricato accanto a index.html. */
const CACHE = 'ricettario-1';
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(c => c.add('./')).catch(() => {})); });
self.addEventListener('activate', e => e.waitUntil((async () => { for (const k of await caches.keys()) if (k !== CACHE && k.startsWith('ricettario-')) await caches.delete(k); await self.clients.claim(); })()));
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET') return;
  if (r.mode === 'navigate') {
    /* Prima la rete, così un nuovo index.html si vede subito; se manca, la copia salvata. */
    e.respondWith((async () => {
      const c = await caches.open(CACHE);
      try { const x = await fetch(r); if (x.ok) c.put('./', x.clone()); return x; }
      catch { return (await c.match('./')) || Response.error(); }
    })());
  } else if (/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) {
    e.respondWith((async () => {
      const c = await caches.open(CACHE), v = await c.match(r); if (v) return v;
      const x = await fetch(r); if (x.ok || x.type === 'opaque') c.put(r, x.clone()); return x;
    })());
  }
});
