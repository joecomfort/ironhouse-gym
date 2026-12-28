// Keeps a copy of the door page on the phone, so it opens without internet. It never stores answers from the Sheet.
const KEEP = 'door-1', FILES = ['door/', 'app.js', 'app.css'];
self.addEventListener('install', e => { e.waitUntil(caches.open(KEEP).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('door-') && k !== KEEP).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url), mine = url.origin === location.origin, font = /^fonts\.(googleapis|gstatic)\.com$/.test(url.hostname);
  if (e.request.method !== 'GET' || !(mine || font)) return;
  // The newest page if the network answers within 4 seconds, else the saved one
  e.respondWith(caches.open(KEEP).then(async c => {
    const saved = await c.match(e.request, { ignoreSearch: mine });
    if (font && saved) return saved;
    const net = fetch(e.request).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; });
    if (!saved) return net;
    return Promise.race([net.then(r => r.ok ? r : saved, () => saved), new Promise(done => setTimeout(() => done(saved), 4000))]);
  }));
});
