// Luqmân Campus — service worker : l'appli s'ouvre même sans réseau.
// Les fichiers de l'appli sont pris sur le réseau en priorité (mises à jour immédiates), sinon dans le cache.
// Les données (Supabase) ne passent jamais par ce cache : l'appli gère elle-même sa copie hors ligne.
const CACHE = 'lc-app-v48';
const FICHIERS = ['./', './index.html', './config.js', './stockage.js', './vie-scolaire.js', './vie-scolaire-2.js', './vie-scolaire-3.js', './notes.js', './appr-textes.js', './fiches-parents.js', './familles.js', '../correcteur/regles.js', '../correcteur/correcteur.js', '../correcteur/worker.js', '../correcteur/nspell.min.js', '../correcteur/coeur.js', './bulletins.js', './notes-bulletins.js', './conseil.js', './edt.js', './edt-solveur.js', './pedagogie.js', './accueil.js', './pedagogie-2.js', './suivi-eleves.js', './annuaires.js', './connexion.js', './manifest.webmanifest', './icon.svg', './icon-192.png',
  './vendor/supabase-2.119.2.js', './fonts/polices.css', './apple.css', './sombre.css',
  './fonts/dm-sans-latin-400-normal.woff2', './fonts/dm-sans-latin-500-normal.woff2', './fonts/dm-sans-latin-700-normal.woff2', './fonts/atkinson-hyperlegible-latin-400-normal.woff2', './fonts/atkinson-hyperlegible-latin-700-normal.woff2', './fonts/atkinson-hyperlegible-latin-ext-400-normal.woff2', './fonts/atkinson-hyperlegible-latin-ext-700-normal.woff2', './fonts/nunito-latin-400-normal.woff2', './fonts/nunito-latin-600-normal.woff2', './fonts/nunito-latin-700-normal.woff2', './fonts/nunito-latin-ext-400-normal.woff2', './fonts/nunito-latin-ext-600-normal.woff2', './fonts/nunito-latin-ext-700-normal.woff2', './fonts/playfair-display-latin-600-normal.woff2', './fonts/playfair-display-latin-700-normal.woff2'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(FICHIERS.map(f => c.add(f).catch(() => {})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('lc-app-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.hostname.endsWith('supabase.co')) return;
  const memoriser = url.origin === location.origin || url.hostname.endsWith('gstatic.com') || url.hostname.endsWith('googleapis.com');
  if (!memoriser) return;
  // Clé de rangement : l'adresse nue, jamais ce qui suit « ? » ou « # » (un lien de connexion y porte des jetons).
  const cle = req.mode === 'navigate' && url.pathname.startsWith(new URL('./', location.href).pathname) ? new URL('./index.html', location.href).href : url.origin === location.origin ? url.origin + url.pathname : url.href.split('#')[0];
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const reseau = fetch(req, { cache: 'no-cache' }).then(rep => { if (rep && rep.ok) cache.put(cle, rep.clone()); return rep; });
    try {
      return await Promise.race([reseau, new Promise((_, ko) => setTimeout(() => ko(new Error('lent')), 4000))]);
    } catch {
      const enCache = await cache.match(cle, { ignoreSearch: true });
      if (enCache) return enCache;
      try { return await reseau; } catch { /* vraiment hors ligne */ }
      if (req.mode === 'navigate') { const accueil = await cache.match('./index.html', { ignoreSearch: true }) || await cache.match('./', { ignoreSearch: true }); if (accueil) return accueil; }
      return new Response('Hors ligne', { status: 503 });
    }
  })());
});
