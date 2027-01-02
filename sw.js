// Keeps the app itself available offline. Never touches api.github.com (your data).
const V = 'hl-v35', FILES = ['./', 'index.html', 'css/app.css', 'js/app.js', 'js/store.js', 'js/gh.js', 'js/cats.js', 'js/ui.js', 'js/entry.js', 'js/month.js', 'js/year.js', 'js/settings.js', 'js/engine.js', 'js/charts.js', 'js/planner.js', 'js/inputs.js', 'js/recur.js', 'js/payee.js', 'js/withdrawals.js', 'js/incomechart.js', 'js/strategy.js', 'js/retire.js', 'js/guide.js', 'js/tips.js', 'js/recon.js', 'js/version.js', 'icon.svg', 'js/tax.js', 'manifest.webmanifest', 'icon-192.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET' || new URL(r.url).origin !== self.location.origin) return;
  e.respondWith(fetch(r).then(res => { if (res.ok) { const cp = res.clone(); caches.open(V).then(c => c.put(r, cp)); } return res; }).catch(() => caches.match(r, { ignoreSearch: true })));
});
