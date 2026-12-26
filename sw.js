// عادة: العمل بلا إنترنت. الشبكة أولاً فيصل التحديث فوراً، ثم الذاكرة.
const CACHE = 'aada-v1';
const FILES = ['./', './index.html', './app.js', './manifest.json', './icon-192.png', './icon-512.png', './icon-maskable-512.png', './apple-touch-icon.png',
  './fonts/arabic-400.woff2', './fonts/arabic-500.woff2', './fonts/arabic-700.woff2', './fonts/latin-400.woff2', './fonts/latin-500.woff2', './fonts/latin-700.woff2'];
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
// لا يحذف إلا ذاكرته القديمة، فتطبيق «قوّة» على العنوان نفسه
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('aada-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const q = e.request;
  if (q.method !== 'GET' || new URL(q.url).origin !== location.origin) return;
  const saved = () => caches.open(CACHE).then((c) => c.match(q, { ignoreSearch: true }).then((r) => r || (q.mode === 'navigate' ? c.match('./index.html') : Response.error())));
  if (/\/(fonts\/|icon|apple)/.test(new URL(q.url).pathname)) {
    e.respondWith(saved().then((r) => (r.type === 'error' ? fetch(q) : r)));
    return;
  }
  e.respondWith(fetch(q.url, { cache: 'no-cache' }).then((r) => {
    if (r.ok) { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(q.url.split('?')[0], copy)); }
    return r;
  }).catch(saved));
});
