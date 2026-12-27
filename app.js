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

// ---- shared helpers: night mode, "continue reading", NEW badges, footer ----
const store = {
  get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} },
};
function setTheme(t) {
  document.documentElement.dataset.theme = t;
  store.set('evenue_theme', t);
  document.querySelectorAll('.themebtn').forEach(b => {
    b.textContent = t === 'dark' ? '☀' : '☾';
    b.title = t === 'dark' ? 'Day mode' : 'Night mode';
    b.setAttribute('aria-label', b.title);
  });
}
function toggleTheme() { setTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'); }
setTheme(store.get('evenue_theme') === 'dark' ? 'dark' : 'light');

const LAST = {
  get() { try { return JSON.parse(store.get('evenue_last')); } catch (e) { return null; } },
  set(o) { store.set('evenue_last', JSON.stringify(o)); },
};
// An item counts as new for 14 days after its "added" date (YYYY-MM-DD in courses.js)
const isNew = it => !!it.added && Date.now() - new Date(it.added + 'T00:00:00') < 14 * 864e5;
const NEWTAG = '<span class="tag new">NEW</span>';
const esc = t => String(t).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
function setFooter() {
  const f = document.getElementById('foot');
  if (f) f.innerHTML = '© ' + new Date().getFullYear() + ' ' + esc(SITE.name) + ', ' + esc(SITE.college) +
    '<br><span class="cpy">For students\' personal study only. Please do not copy, print for sale or re-upload these notes.</span>';
}
