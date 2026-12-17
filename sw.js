// La pagina d'ingresso resta sul telefono anche senza rete (il gioco lo tiene lei, in IndexedDB).
// Prima la rete (così una pagina nuova arriva subito), se non c'è la copia. Solo i file di questa cartella.
// v2 (17/12 sera): il logo vero del T-Day, le icone nuove e il manifest a schermo intero.
const CASSA = 'survivors-porta-v2';
const FILE = ['./', './index.html', './manifest.webmanifest', './favicon.svg', './icona-180.png', './icona-192.png', './icona-512.png', './icona-maskable-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CASSA).then(c => c.addAll(FILE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n !== CASSA).map(n => caches.delete(n)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return; // Supabase: mai toccato
  e.respondWith(
    fetch(r).then(risposta => {
      if (risposta.ok) { const copia = risposta.clone(); caches.open(CASSA).then(c => c.put(r, copia)); }
      return risposta;
    }).catch(() => caches.match(r, { ignoreSearch: true }).then(c => c || (r.mode === 'navigate' ? caches.match('./index.html') : undefined)).then(c => c || Response.error())),
  );
});
