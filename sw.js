// Offline support for the Electronics Course Resources app
const SHELL = 'shell-v1', PAGES = 'pages-v1';
const CORE = ['./', 'index.html', 'course.html', 'view.html', 'styles.css', 'courses.js', 'app.js',
  'manifest.webmanifest', 'app-icon-192.png', 'app-icon-512.png',
  'icon-aif.webp', 'icon-ai.webp', 'icon-ct.webp', 'icon-co.webp', 'icon-de.webp', 'icon-rob.webp', 'icon-iot.webp'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(SHELL).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k !== SHELL && k !== PAGES).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

const timeout = ms => new Promise((_, rej) => setTimeout(() => rej(new Error('slow')), ms));

self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  // Page pictures: use the saved copy if there is one, and keep a copy of every page viewed
  if (u.pathname.includes('/pages/')) {
    e.respondWith(caches.open(PAGES).then(async c => {
      const hit = await c.match(u.origin + u.pathname);
      if (hit) return hit;
      const r = await fetch(u.origin + u.pathname);
      if (r.ok) c.put(u.origin + u.pathname, r.clone());
      return r;
    }));
    return;
  }
  // Everything else: try the internet first (so updates show up), fall back to the saved copy
  e.respondWith((async () => {
    const c = await caches.open(SHELL);
    const key = u.origin + (u.pathname.endsWith('/') ? u.pathname + 'index.html' : u.pathname);
    try {
      const r = await Promise.race([fetch(u.href, { cache: 'no-store' }), timeout(6000)]);
      if (r.ok) c.put(key, r.clone());
      return r;
    } catch (err) {
      return (await c.match(key)) || (await c.match(u.href, { ignoreSearch: true })) ||
        (e.request.mode === 'navigate' ? await c.match(u.origin + '/index.html') : undefined) ||
        new Response('Offline', { status: 503, headers: { 'Content-Type': 'text/plain' } });
    }
  })());
});
