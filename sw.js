/* Service worker: l'app funziona anche SENZA RETE (come Finanze).
   Pagina, script, stile, icone e manuale si aprono subito dalla copia sul telefono e si aggiornano in sottofondo:
   la versione nuova si vede alla riapertura successiva. Le operazioni stanno sul telefono (localStorage), quindi offline si vede tutto.
   Se si aggiunge o si toglie un file dell'app, aggiornare CORE (lo controlla un test) e cambiare il numero di CACHE. */
const CACHE = "xau-shell-v15";
const CORE = ["/index.html", "/style.css", "/app.js", "/parla.js", "/giornale.js", "/trades.js", "/nav.js", "/collapse.js", "/info.js", "/guida.js", "/backup.js", "/analisi.js", "/manifest.webmanifest", "/icon-192.png", "/icon-512.png", "/apple-touch-icon.png"];
const EXTRA = ["/manuale.md", "/icon-maskable-512.png"]; // utili, ma se mancano l'app parte lo stesso

self.addEventListener("install", (e) => {
  // il nucleo si salva tutto insieme (se ne manca uno l'installazione fallisce e riprova: mai un'app a metà); il resto è facoltativo
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(CORE).then(() => Promise.all(EXTRA.map((u) => c.add(u).catch(() => {}))))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin || u.pathname.startsWith("/api/")) return; // dati del server: sempre dalla rete
  const pagina = e.request.mode === "navigate" || u.pathname === "/";
  const chiave = pagina ? "/index.html" : u.pathname; // la chiave è il solo percorso: "?x=…" in fondo all'indirizzo non conta
  const rete = () => fetch(e.request, { cache: "no-store" }).then((r) => {
    if (!r.ok) return r;
    const cp = r.clone();
    return caches.open(CACHE).then((c) => c.put(chiave, cp)).then(() => r, () => r); // la copia si scrive prima di chiudere il lavoro in sottofondo
  });
  const copia = () => caches.match(chiave);
  e.respondWith(copia().then((m) => {
    if (m) { e.waitUntil(rete().catch(() => { /* senza rete resta la copia */ })); return m; } // subito dalla copia, aggiornata in sottofondo
    return rete().catch(() => Promise.resolve(pagina ? caches.match("/index.html") : null).then((p) => p || Response.error()));
  }));
});
