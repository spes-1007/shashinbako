// 写真箱:電波がないときでも、写真箱の画面そのものを開けるようにする係
// 画面(index.html)は、電波があれば毎回新しいものを取り、なければしまってあるものを出す
// 2026-12-06:GitHub から写真箱に自動で届くかの確かめ(動きには関係なし)
const CACHE = 'photobox-shell-v1';

self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then((c) => c.add('./')).catch(() => {}));
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k.startsWith('photobox-shell-') && k !== CACHE).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // ドロップボックスへの通信にはさわらない
  const scope = new URL('./', self.location).pathname;
  const isPage = req.mode === 'navigate' || url.pathname === scope || url.pathname === scope + 'index.html';
  if (!isPage) return;
  e.respondWith((async () => {
    try {
      const r = await fetch(req);
      if (r.ok) {
        const cp = r.clone();
        caches.open(CACHE).then((c) => c.put('./', cp)).catch(() => {});
      }
      return r;
    } catch (err) {
      const hit = await caches.match('./');
      if (hit) return hit;
      throw err;
    }
  })());
});
