const CACHE_NAME = "fala-escreve-v9";
const ASSETS = ["./", "./index.html", "./styles.css", "./app.js", "./extras.js", "./ui.js", "./math.js", "./levels.js", "./jornada.js", "./manifest.json", "./icon-192.png", "./icon-512.png"];
self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE_NAME).then((c) => c.addAll(ASSETS.map((u) => new Request(u, { cache: "reload" })))));
  self.skipWaiting();
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith("fala-escreve-") && k !== CACHE_NAME).map((k) => caches.delete(k)))));
  self.clients.claim();
});
/* Rede primeiro: atualizações aparecem na hora; o cache serve quando estiver offline */
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET" || !e.request.url.startsWith(self.location.origin)) return;
  e.respondWith(
    fetch(e.request, { cache: "no-cache" })
      .then((res) => {
        if (res.ok) { const copy = res.clone(); caches.open(CACHE_NAME).then((c) => c.put(e.request, copy)); }
        return res;
      })
      .catch(() => caches.match(e.request).then((hit) => hit || caches.match("./index.html")))
  );
});
