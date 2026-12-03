// سند — يعمل بدون إنترنت (الكاش أولًا) + تحديث صامت في الخلفية عند وجود اتصال
// ⚠️ عند أي تعديل على الملفات: غيّر رقم VERSION هنا ليصل التحديث للأجهزة.
const VERSION = 'v3.1.0';
const CACHE = 'sanad-' + VERSION;
const FILES = ['./', './index.html', './sanad-extras.js', './themes.js', './native-bridge.js', './manifest.webmanifest', './icon-180.png', './icon-192.png', './icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE)
      .then(c => c.addAll(FILES.map(u => new Request(u, { cache: 'reload' }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => k.startsWith('sanad-') && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', e => { if (e.data === 'skipWaiting') self.skipWaiting(); });

// الكاش أولًا (فتح فوري حتى بدون شبكة أو مع شبكة ضعيفة) ثم تحديث الكاش في الخلفية
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const hit = (await cache.match(r, { ignoreSearch: true })) || (r.mode === 'navigate' ? await cache.match('./index.html') : undefined);
    const net = fetch(r).then(res => {
      if (res && res.ok && res.type === 'basic') cache.put(r, res.clone());
      return res;
    }).catch(() => null);
    if (hit) { e.waitUntil(net); return hit; }
    return (await net) || Response.error();
  })());
});
