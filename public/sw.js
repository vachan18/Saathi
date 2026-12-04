/* Saathi offline service worker.
 * - App shell + built assets + calm voice clips: cache-first (works in airplane mode).
 * - Map tiles/styles (OpenFreeMap): stale-while-revalidate, so the area you've seen stays visible offline.
 * - Navigations: network-first, falling back to the cached shell.
 * Live APIs (Overpass, OSRM, Nominatim) are never cached here — the app has its own offline fallbacks.
 */
const VERSION = 'saathi-v2';
const SHELL = [
  '/',
  '/favicon.svg',
  '/brand/saathi-app-icon.svg',
  '/manifest.webmanifest',
];
const VOICE_LANGS = ['en', 'hi', 'kn', 'ta', 'bn', 'mr'];
const VOICE_KEYS = [
  'countdown',
  'sent',
  'onTheWay',
  'ambulance',
  'family',
  'arrived',
  'offline',
  'safe',
  'breatheIn',
  'breatheOut',
  'impact',
  'bystanderStart',
  'cpr',
  'recovery',
  'pressure',
  'comfort',
];

self.addEventListener('install', (event) => {
  const voice = VOICE_LANGS.flatMap((l) =>
    VOICE_KEYS.map((k) => `/voice/${l}/${k}.mp3`)
  );
  event.waitUntil(
    caches
      .open(VERSION)
      .then((c) =>
        c
          .addAll(SHELL)
          .then(() => Promise.allSettled(voice.map((u) => c.add(u))))
      )
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))
        )
      )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(VERSION).then((c) => c.put('/', copy));
          return res;
        })
        .catch(() => caches.match('/'))
    );
    return;
  }

  if (url.origin === self.location.origin) {
    event.respondWith(
      caches.match(req).then(
        (hit) =>
          hit ||
          fetch(req).then((res) => {
            if (res.ok) {
              const copy = res.clone();
              caches.open(VERSION).then((c) => c.put(req, copy));
            }
            return res;
          })
      )
    );
    return;
  }

  if (
    url.hostname === 'tiles.openfreemap.org' ||
    url.hostname === 'fonts.gstatic.com' ||
    url.hostname === 'fonts.googleapis.com'
  ) {
    event.respondWith(
      caches.open(VERSION).then((c) =>
        c.match(req).then((hit) => {
          const fresh = fetch(req)
            .then((res) => {
              if (res.ok) c.put(req, res.clone());
              return res;
            })
            .catch(() => hit);
          return hit || fresh;
        })
      )
    );
  }
});
