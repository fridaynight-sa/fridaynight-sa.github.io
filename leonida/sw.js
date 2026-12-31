/* Keeps the page and bundle.enc on the phone, so the map opens with no internet. The tile packs are
   saved by the map itself, in their own cache. V changes with every build and replaces the old copy. */
const V = "d8851b65";
const SHELL = "leonida-shell-" + V;
const FILES = ["./", "lock.js", "bundle.enc"];
self.addEventListener("install", e => e.waitUntil(
  caches.open(SHELL).then(c => c.addAll(FILES.map(f => new Request(f, { cache: "reload" })))).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("leonida-shell-") && k !== SHELL).map(k => caches.delete(k))))
    .then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== self.location.origin || /\.bin$/.test(u.pathname) || !u.href.startsWith(self.registration.scope)) return;
  const key = e.request.mode === "navigate" ? new URL("./", self.registration.scope).href : e.request;
  e.respondWith(caches.open(SHELL).then(c => c.match(key, { ignoreSearch: true })).then(m => m || fetch(e.request)));
});
