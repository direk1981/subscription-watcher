'use strict';
// Service worker: à¹à¸„à¸Šà¹„à¸Ÿà¸¥à¹Œà¹à¸­à¸›à¸—à¸±à¹‰à¸‡à¸«à¸¡à¸”à¸•à¸­à¸™à¸•à¸´à¸”à¸•à¸±à¹‰à¸‡ (cache-first) à¹€à¸žà¸·à¹ˆà¸­à¹€à¸›à¸´à¸”à¸­à¸­à¸Ÿà¹„à¸¥à¸™à¹Œà¹„à¸”à¹‰
// à¸—à¸¸à¸à¸„à¸£à¸±à¹‰à¸‡à¸—à¸µà¹ˆà¹à¸à¹‰à¹„à¸Ÿà¸¥à¹Œà¹ƒà¸™à¹à¸­à¸› à¹ƒà¸«à¹‰à¹€à¸›à¸¥à¸µà¹ˆà¸¢à¸™ VERSION à¹€à¸žà¸·à¹ˆà¸­à¹ƒà¸«à¹‰à¹€à¸„à¸£à¸·à¹ˆà¸­à¸‡à¸œà¸¹à¹‰à¹ƒà¸Šà¹‰à¸”à¸¶à¸‡à¸Šà¸¸à¸”à¹ƒà¸«à¸¡à¹ˆ
const VERSION = 'sw-line-56cf0f-v66';
const CACHE = 'swline-cache-' + VERSION;
const FILES = ['./', './index.html', './app.css', './app.js', './theme.js', './logic.js', './line.js', './manifest.webmanifest',
  './icons/icon-192.png', './icons/icon-512.png', './icons/icon-maskable-512.png', './icons/apple-touch-icon.png', './icons/lung-full.webp', './icons/lung-card.webp', './icons/lung-nobg.webp', './icons/lung-logo.webp',
  './fonts/ibm-plex-sans-thai-thai-400-normal.woff2', './fonts/ibm-plex-sans-thai-thai-500-normal.woff2', './fonts/ibm-plex-sans-thai-thai-600-normal.woff2', './fonts/ibm-plex-sans-thai-thai-700-normal.woff2', './fonts/ibm-plex-sans-thai-latin-400-normal.woff2', './fonts/ibm-plex-sans-thai-latin-500-normal.woff2', './fonts/ibm-plex-sans-thai-latin-600-normal.woff2', './fonts/ibm-plex-sans-thai-latin-700-normal.woff2'];

// à¸”à¸¶à¸‡à¹„à¸Ÿà¸¥à¹Œà¹ƒà¸«à¸¡à¹ˆà¸ˆà¸²à¸à¹€à¸‹à¸´à¸£à¹Œà¸Ÿà¹€à¸§à¸­à¸£à¹Œà¸ˆà¸£à¸´à¸‡à¸•à¸­à¸™à¸•à¸´à¸”à¸•à¸±à¹‰à¸‡ (cache: 'reload') à¹„à¸¡à¹ˆà¹ƒà¸Šà¹‰à¹à¸„à¸Š HTTP à¸‚à¸­à¸‡à¹€à¸šà¸£à¸²à¸§à¹Œà¹€à¸‹à¸­à¸£à¹Œ
// à¸¡à¸´à¸‰à¸°à¸™à¸±à¹‰à¸™à¹‚à¸®à¸ªà¸•à¹Œà¸—à¸µà¹ˆà¸•à¸±à¹‰à¸‡ max-age (à¹€à¸Šà¹ˆà¸™ GitHub Pages 10 à¸™à¸²à¸—à¸µ) à¸ˆà¸°à¸—à¸³à¹ƒà¸«à¹‰à¹€à¸§à¸­à¸£à¹Œà¸Šà¸±à¸™à¹ƒà¸«à¸¡à¹ˆà¹€à¸à¹‡à¸šà¹„à¸Ÿà¸¥à¹Œà¹€à¸à¹ˆà¸²à¹„à¸§à¹‰à¸ à¸²à¸¢à¹ƒà¸•à¹‰à¸Šà¸·à¹ˆà¸­à¹€à¸§à¸­à¸£à¹Œà¸Šà¸±à¸™à¹ƒà¸«à¸¡à¹ˆ
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(FILES.map(f => {
    const req = new Request(f, { cache: 'reload' });
    return fetch(req).then(res => { if (!res.ok) throw new Error(f + ' ' + res.status); return c.put(req, res); });
  }))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('swline-cache-') && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // à¹„à¸¡à¹ˆà¹à¸•à¸°à¸„à¸³à¸‚à¸­à¸‚à¹‰à¸²à¸¡à¹‚à¸”à¹€à¸¡à¸™ (à¹„à¸¡à¹ˆà¸¡à¸µà¹ƒà¸™à¹à¸­à¸›à¸™à¸µà¹‰à¸­à¸¢à¸¹à¹ˆà¹à¸¥à¹‰à¸§)
  if (url.pathname.startsWith(new URL('./line/', self.registration.scope).pathname)) return; // à¹€à¸§à¸­à¸£à¹Œà¸Šà¸±à¸™à¹„à¸¥à¸™à¹Œ (à¹‚à¸Ÿà¸¥à¹€à¸”à¸­à¸£à¹Œ line/) à¸¡à¸µ service worker à¸‚à¸­à¸‡à¸•à¸±à¸§à¹€à¸­à¸‡
  e.respondWith(
    caches.match(req, { ignoreSearch: true }).then(hit => {
      if (hit) return hit;
      return fetch(req).then(res => {
        if (res.ok && res.type === 'basic') { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
        return res;
      }).catch(() => req.mode === 'navigate' ? caches.match('./index.html') : Response.error());
    })
  );
});
