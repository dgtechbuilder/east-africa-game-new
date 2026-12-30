/* Mwananchi service worker: lets the game install to a phone's home screen and play offline.
   Game files: network first (so players always get the latest version when online), with the
   saved copy used when the network is slow or gone. Google Fonts: saved copy first, refreshed
   in the background. tests/pwa.test.js checks that APP_FILES lists every file the page loads. */
'use strict';
const CACHE = 'mwananchi-v4';
const FONT_CACHE = 'mwananchi-fonts-v1';
const NETWORK_WAIT_MS = 3500;
const APP_FILES = [
  './',
  'index.html',
  'style.css',
  'manifest.webmanifest',
  'js/sentry-config.js',
  'js/crash-reports.js',
  'js/i18n.js',
  'js/lang/sw-data.js',
  'js/lang/sw-memos.js',
  'js/lang/sw-sim.js',
  'js/lang/sw-world.js',
  'js/lang/sw-game.js',
  'js/lang/sw-ui.js',
  'js/lang/sw-pad.js',
  'js/lang/sw-upgrades.js',
  'js/pad.js',
  'js/feel.js',
  'js/engine.js',
  'js/lighting.js',
  'js/data.js',
  'js/sim.js',
  'js/world.js',
  'js/entities.js',
  'js/game.js',
  'js/ui.js',
  'js/upgrades.js',
  'js/tutorial.js',
  'js/pwa.js',
  'js/main.js',
  'js/vendor/sentry.min.js',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/icon-maskable-512.png',
  'icons/apple-touch-icon.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(APP_FILES.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k !== CACHE && k !== FONT_CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

function networkFirst(request) {
  return caches.open(CACHE).then((cache) => new Promise((resolve) => {
    let settled = false;
    const fromCache = () => cache.match(request, { ignoreSearch: true })
      .then((hit) => hit || (request.mode === 'navigate' ? cache.match('index.html') : null));
    const timer = setTimeout(() => {
      fromCache().then((hit) => { if (hit && !settled) { settled = true; resolve(hit); } });
    }, NETWORK_WAIT_MS);
    fetch(request).then((res) => {
      if (res && res.ok) cache.put(request, res.clone());
      clearTimeout(timer);
      if (!settled) { settled = true; resolve(res); }
    }).catch(() => {
      clearTimeout(timer);
      fromCache().then((hit) => { if (!settled) { settled = true; resolve(hit || Response.error()); } });
    });
  }));
}

function savedFirst(request) {
  return caches.open(FONT_CACHE).then((cache) => cache.match(request).then((hit) => {
    const fresh = fetch(request).then((res) => { if (res && (res.ok || res.type === 'opaque')) cache.put(request, res.clone()); return res; }).catch(() => hit);
    return hit || fresh;
  }));
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin === self.location.origin) { event.respondWith(networkFirst(req)); return; }
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') event.respondWith(savedFirst(req));
  // anything else (crash reports) goes straight to the network
});
