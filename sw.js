const CACHE = "kurashi-v50";
const FILES = ["./", "index.html", "manifest.webmanifest", "icon.png"];
self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: "reload" })))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
// ネットにつながるときは最新を取る。電波が弱い・オフラインのときは2秒待って、保存してある版を出す
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  if (new URL(e.request.url).origin !== self.location.origin) return; // 天気などの外部への通信は、保存せず素通し
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const net = fetch(e.request, { cache: "no-store" }).then(res => {
      if (res.ok) cache.put(e.request, res.clone());
      return res;
    });
    const hit = await cache.match(e.request);
    if (!hit) return net;
    e.waitUntil(net.catch(() => {}));
    return Promise.race([net.catch(() => hit), new Promise(r => setTimeout(() => r(hit), 2000))]);
  })());
});
