// La pagina d'ingresso resta sul telefono anche senza rete (il gioco lo tiene lei, in IndexedDB).
// Prima la rete (così una pagina nuova arriva subito), se non c'è la copia. Solo i file di questa cartella.
// v2 (17/12 sera): il logo vero del T-Day, le icone nuove e il manifest a schermo intero.
// 18/12: la rete con un tempo massimo (vedi sotto); la cassa resta la stessa.
const CASSA = 'survivors-porta-v2';
const FILE = ['./', './index.html', './manifest.webmanifest', './favicon.svg', './icona-180.png', './icona-192.png', './icona-512.png', './icona-maskable-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CASSA).then(c => c.addAll(FILE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n !== CASSA).map(n => caches.delete(n)))).then(() => self.clients.claim()));
});
// 18/12 (revisione Safari): con la rete lenta si aspettava senza limiti; ora, se la rete non risponde entro 4 secondi e la
// cassa ha il file, si usa quello (la rete intanto continua e aggiorna la cassa per la volta dopo).
const dallaCassa = r => caches.match(r, { ignoreSearch: true }).then(c => c || (r.mode === 'navigate' ? caches.match('./index.html') : undefined));
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return; // Supabase: mai toccato
  let salvata = Promise.resolve();
  const rete = fetch(r).then(risposta => {
    if (risposta.ok) { const copia = risposta.clone(); salvata = caches.open(CASSA).then(c => c.put(r, copia)); }
    return risposta;
  });
  // il service worker resta vivo finché la cassa non è aggiornata (su iPhone se no può fermarsi prima)
  e.waitUntil(rete.then(() => salvata).catch(() => { /* senza rete: niente da salvare */ }));
  const lenta = new Promise(ok => setTimeout(() => ok(null), 4000));
  e.respondWith(
    Promise.race([rete, lenta])
      .then(prima => prima || dallaCassa(r).then(c => c || rete))
      .catch(() => dallaCassa(r).then(c => c || Response.error())),
  );
});
