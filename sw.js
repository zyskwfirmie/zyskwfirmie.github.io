"use strict";
// ZyskWFirmie jako aplikacja: działanie bez internetu. Przechowujemy WYŁĄCZNIE pliki strony (dane użytkownika są w localStorage).
// Rejestrowany tylko na aplikacja.html i w zainstalowanej aplikacji – zwykli goście strony go nie dostają.
// Najpierw sieć (świeża wersja); bez internetu albo przy bardzo wolnym – kopia. Po zmianie listy plików podnieś numer.
const CACHE = "zwf-app-v1";
const FILES = ["aplikacja.html", "./", "terminy.html", "przelew.html", "teczka.html", "zgloszenie.html", "oszustwa.html", "checklisty.html", "ksef.html", "ksef-ksiegowa.html",
  "styles.css", "common.js", "calc.js", "aplikacja.js", "app.js", "terminy.js", "przelew.js", "teczka.js", "zgloszenie.js", "oszustwa.js", "checklisty.js", "ksef.js",
  "favicon.svg", "manifest.webmanifest", "ikony/ikona-192.png"];
self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: "reload" })))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith("zwf-app-") && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin) return;
  const klucz = u.origin + u.pathname; // bez ?temat=… – ta sama strona
  const kopia = () => caches.open(CACHE).then((c) => c.match(klucz));
  const siec = fetch(e.request, { cache: "no-cache" }).then((r) => {
    if (r.ok) { const k = r.clone(); e.waitUntil(caches.open(CACHE).then((c) => c.put(klucz, k))); }
    return r;
  });
  const wolno = new Promise((ok) => setTimeout(ok, 4000)).then(kopia).then((r) => r || siec);
  e.respondWith(Promise.race([siec, wolno]).catch(() => kopia().then((r) => r ||
    (e.request.mode === "navigate" ? Response.redirect(new URL("aplikacja.html?brak", location.origin), 302) : Response.error()))));
});
