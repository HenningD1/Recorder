// Ton-Recorder – Service Worker: macht die App installierbar und offline startfähig.
// Alle eigenen Dateien: erst Netz (damit Updates sofort ankommen), ohne Netz aus dem Speicher.
// Aufnahmen liegen NICHT hier, sondern in der IndexedDB der App.
const V = 'recorder-offline-v1';
const SHELL = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './apple-touch-icon.png',
  './rnnoise/rnnoise-worklet.js', './rnnoise/rnnoise-sync.js'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(V)
    .then(c => Promise.all(SHELL.map(u => c.add(new Request(u, { cache: 'reload' })).catch(() => {}))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith('recorder-offline-') && k !== V).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  e.respondWith(
    fetch(req).then(res => {
      if (res.ok) { const cl = res.clone(); caches.open(V).then(c => c.put(req, cl)); }
      return res;
    }).catch(() => caches.match(req, { ignoreSearch: true })
      .then(r => r || (req.mode === 'navigate' ? caches.match('./index.html') : undefined))
      .then(r => r || new Response('Offline', { status: 503 })))
  );
});
