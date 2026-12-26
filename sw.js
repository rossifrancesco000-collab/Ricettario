/* Fa aprire il Ricettario anche senza rete e tiene aggiornata la copia salvata sul telefono. Va caricato accanto a index.html. */
const CACHE = 'ricettario-2';
/* Chiede la pagina al sito, senza fidarsi della memoria del browser, e la salva. waitUntil: il telefono non deve fermarsi prima di aver finito di scriverla,
   altrimenti resta la copia vecchia e, se all'apertura la rete tarda, ricompare quella. */
async function fresca(e) {
  const x = await fetch('./', {cache: 'no-cache'}); if (!x.ok) throw new Error(x.status);
  const copia = x.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put('./', copia))); return x;
}
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(fresca(e).catch(() => {})); });
self.addEventListener('activate', e => e.waitUntil((async () => {
  const c = await caches.open(CACHE), vecchie = (await caches.keys()).filter(k => k !== CACHE && k.startsWith('ricettario-'));
  for (const k of vecchie) { const v = await caches.open(k); for (const r of await v.keys()) if (!await c.match(r)) await c.put(r, await v.match(r)); await caches.delete(k); }
  await self.clients.claim();
  /* Chi arriva dal vecchio sw.js può avere davanti una pagina vecchia che non sa aggiornarsi: la si riapre una volta sola. */
  /* Senza «await»: la pagina che si riapre aspetta la fine di questa attivazione, e attendersi a vicenda bloccherebbe tutto. */
  if (vecchie.length) for (const p of await self.clients.matchAll({type: 'window'})) try { p.navigate('./?nuova').catch(() => {}); } catch {}
})()));
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET') return;
  if (r.mode === 'navigate') {
    if (!/\/(index\.html)?$/.test(u.pathname)) return;
    /* Prima la rete; se manca, o se dopo quattro secondi non risponde, la copia salvata. Intanto quella nuova si scarica lo stesso. */
    e.respondWith((async () => {
      const salvata = await (await caches.open(CACHE)).match('./'), rete = fresca(e); e.waitUntil(rete.catch(() => {}));
      if (!salvata) return rete.catch(() => Response.error());
      return Promise.race([rete, new Promise(ok => setTimeout(() => ok(salvata), 4000))]).catch(() => salvata);
    })());
  } else if (/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) {
    e.respondWith((async () => {
      const c = await caches.open(CACHE), v = await c.match(r); if (v) return v;
      const x = await fetch(r); if (x.ok || x.type === 'opaque') e.waitUntil(c.put(r, x.clone())); return x;
    })());
  }
});
