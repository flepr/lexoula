// Λεξούλα — service worker minimal : réseau d'abord, cache en secours (pour démarrer hors ligne)
const CACHE = "lexoula-v1";
self.addEventListener("install", (e) => { self.skipWaiting(); });
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== self.location.origin) return; // Supabase, polices : réseau seul
  e.respondWith(
    fetch(req).then((res) => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
      return res;
    }).catch(() => caches.match(req).then((r) => r || caches.match("./")))
  );
});

// Notifications (02/12/2026) : le message chiffré arrive de la fonction Supabase « notify »
// { title, body, url, tag } ; toucher la notification ouvre (ou ramène) Λεξούλα sur la bonne page.
self.addEventListener("push", (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch { d = { body: e.data ? e.data.text() : "" }; }
  e.waitUntil(self.registration.showNotification(d.title || "Λεξούλα", {
    body: d.body || "",
    tag: d.tag || "lexoula",
    icon: "icon-192.png",
    badge: "favicon-64.png",
    lang: "",
    data: { url: d.url || "./" },
  }));
});
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const url = new URL(e.notification.data?.url || "./", self.registration.scope).href;
  e.waitUntil((async () => {
    const wins = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    const w = wins.find((c) => c.url.startsWith(self.registration.scope));
    if (w) {
      await w.focus().catch(() => {});
      if (url !== self.registration.scope && "navigate" in w) return w.navigate(url).catch(() => self.clients.openWindow(url));
      return;
    }
    return self.clients.openWindow(url);
  })());
});
