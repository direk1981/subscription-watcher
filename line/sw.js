'use strict';
// Service worker: แคชไฟล์แอปทั้งหมดตอนติดตั้ง (cache-first) เพื่อเปิดออฟไลน์ได้
// ทุกครั้งที่แก้ไฟล์ในแอป ให้เปลี่ยน VERSION เพื่อให้เครื่องผู้ใช้ดึงชุดใหม่
const VERSION = 'sw-line-7a98b4-v42';
const CACHE = 'swline-cache-' + VERSION;
const FILES = ['./', './index.html', './app.css', './app.js', './theme.js', './logic.js', './line.js', './manifest.webmanifest',
  './icons/icon-192.png', './icons/icon-512.png', './icons/icon-maskable-512.png', './icons/apple-touch-icon.png',
  './fonts/ibm-plex-sans-thai-thai-400-normal.woff2', './fonts/ibm-plex-sans-thai-thai-500-normal.woff2', './fonts/ibm-plex-sans-thai-thai-600-normal.woff2', './fonts/ibm-plex-sans-thai-thai-700-normal.woff2', './fonts/ibm-plex-sans-thai-latin-400-normal.woff2', './fonts/ibm-plex-sans-thai-latin-500-normal.woff2', './fonts/ibm-plex-sans-thai-latin-600-normal.woff2', './fonts/ibm-plex-sans-thai-latin-700-normal.woff2'];

// ดึงไฟล์ใหม่จากเซิร์ฟเวอร์จริงตอนติดตั้ง (cache: 'reload') ไม่ใช้แคช HTTP ของเบราว์เซอร์
// มิฉะนั้นโฮสต์ที่ตั้ง max-age (เช่น GitHub Pages 10 นาที) จะทำให้เวอร์ชันใหม่เก็บไฟล์เก่าไว้ภายใต้ชื่อเวอร์ชันใหม่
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
  if (url.origin !== self.location.origin) return; // ไม่แตะคำขอข้ามโดเมน (ไม่มีในแอปนี้อยู่แล้ว)
  if (url.pathname.startsWith(new URL('./line/', self.registration.scope).pathname)) return; // เวอร์ชันไลน์ (โฟลเดอร์ line/) มี service worker ของตัวเอง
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
