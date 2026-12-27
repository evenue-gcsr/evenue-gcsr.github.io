// App install + "Save for offline" helpers, shared by all pages
if ('serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register('sw.js'));

const OFF = {
  cache: 'pages-v1',
  ok: 'caches' in window,
  urls(it) { const p = x => String(x).padStart(2, '0'); return Array.from({ length: it.pages }, (_, i) => new URL(it.scan + '/p' + p(i + 1) + '.webp', location.href).href); },
  async count(it) {
    if (!this.ok || !it.scan) return 0;
    const c = await caches.open(this.cache); let n = 0;
    for (const u of this.urls(it)) if (await c.match(u)) n++;
    return n;
  },
  async save(it, onp) {
    const c = await caches.open(this.cache), us = this.urls(it); let n = 0;
    for (const u of us) {
      if (!(await c.match(u))) { const r = await fetch(u, { cache: 'no-store' }); if (!r.ok) throw new Error('fetch'); await c.put(u, r); }
      n++; if (onp) onp(n, us.length);
    }
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist();
  },
  async remove(it) { const c = await caches.open(this.cache); for (const u of this.urls(it)) await c.delete(u); },
};

let installEvt = null;
const showInstall = on => document.querySelectorAll('.installbtn').forEach(b => b.hidden = !on);
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; showInstall(true); });
addEventListener('appinstalled', () => { installEvt = null; showInstall(false); });
function installApp() {
  if (!installEvt) return;
  installEvt.prompt();
  installEvt.userChoice.finally(() => { installEvt = null; showInstall(false); });
}
