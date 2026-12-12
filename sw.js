/* Fony — cache des images, polices et logo. Version : 5c1d72a936fb
   Ne met en cache que /assets/. Les pages et campagne.txt passent toujours par le réseau.
   (11/12/2026) Une publication ne vide plus tout : à l'activation, le service worker lit assets-empreintes.json
   (une empreinte par fichier) et ne retire du cache que les fichiers modifiés ou supprimés. Une photo remplacée sous
   le même nom change d'empreinte : elle est retéléchargée tout de suite, et un fichier n'est gardé que s'il porte
   l'empreinte du manifeste. Sans manifeste valide : cache vidé, puis nouvelle tentative espacée d'une minute. */
const VERSION = '5c1d72a936fb';
const V = 'fony-assets';
const META = 'fony-empreintes';
const CLE_MANIFESTE = '/assets-empreintes.json';
let EMPREINTES = null;                                  // promesse du manifeste en mémoire (partagée entre requêtes simultanées)
let DERNIER_ESSAI = 0;
self.addEventListener('install', e => self.skipWaiting());

function valide(m) {                                    // bonne publication, et « fichiers » est un objet (ni nul, ni tableau)
  return !!m && m.version === VERSION && !!m.fichiers && typeof m.fichiers === 'object' && !Array.isArray(m.fichiers);
}
async function telecharger() {
  try {
    const r = await fetch(CLE_MANIFESTE + '?v=' + VERSION, { cache: 'no-store' });
    if (!r.ok) return null;
    const m = await r.json();
    return valide(m) ? m : null;                        // manifeste d'une autre publication : on ne le croit pas
  } catch (_) { return null; }
}
async function synchroniser() {
  const noms = await caches.keys();
  await Promise.all(noms.filter(k => k !== V && k !== META).map(k => caches.delete(k)));  // anciens caches (version entière)
  const cache = await caches.open(V), meta = await caches.open(META);
  const neuf = await telecharger();
  EMPREINTES = null;
  if (!neuf) {                                          // jamais de fichier périmé : cache vide, nouvelle tentative plus tard
    await caches.delete(V); await caches.delete(META); DERNIER_ESSAI = Date.now();
    return;
  }
  let ancien = {};
  try { const r = await meta.match(CLE_MANIFESTE); const m = r && await r.json(); if (m && m.fichiers && typeof m.fichiers === 'object') ancien = m.fichiers; } catch (_) {}
  for (const req of await cache.keys()) {
    const chemin = new URL(req.url).pathname;
    if (!neuf.fichiers[chemin] || neuf.fichiers[chemin] !== ancien[chemin]) await cache.delete(req);   // modifié, retiré, ou jamais enregistré
  }
  await meta.put(CLE_MANIFESTE, new Response(JSON.stringify(neuf)));
  EMPREINTES = Promise.resolve(neuf.fichiers);
}
self.addEventListener('activate', e => e.waitUntil(synchroniser().then(() => self.clients.claim())));

function empreintesConnues() {
  if (!EMPREINTES) EMPREINTES = (async () => {
    try {
      const r = await (await caches.open(META)).match(CLE_MANIFESTE);
      const m = r && await r.json();
      if (valide(m)) return m.fichiers;
    } catch (_) {}
    if (Date.now() - DERNIER_ESSAI > 60000) {           // activation sans manifeste : nouvelle tentative, au plus une par minute
      DERNIER_ESSAI = Date.now();
      const m = await telecharger();
      if (m) { await (await caches.open(META)).put(CLE_MANIFESTE, new Response(JSON.stringify(m))); return m.fichiers; }
    }
    EMPREINTES = null;                                  // rien de valide : on relira la prochaine fois (après le délai)
    return {};
  })();
  return EMPREINTES;
}
async function empreinte(octets) {
  const h = new Uint8Array(await crypto.subtle.digest('SHA-256', octets));
  return Array.from(h.slice(0, 5), b => b.toString(16).padStart(2, '0')).join('');   // 10 premiers caractères hexadécimaux
}
/* Le fichier reçu n'entre dans le cache que s'il porte l'empreinte du manifeste : si le réseau de GitHub Pages rend encore l'ancienne
   photo juste après une mise en ligne, elle est affichée cette fois mais jamais gardée comme si elle était à jour. */
async function garderSiAJour(cache, r, res, chemin) {
  try {
    const attendue = (await empreintesConnues())[chemin];
    if (!attendue) return;
    const copie = res.clone();                          // le corps ne se lit qu'une fois : on garde une copie à ranger
    if (attendue === await empreinte(await res.arrayBuffer())) await cache.put(r, copie);
  } catch (_) {}
}
// URL qui porte déjà l'empreinte de son contenu (site.<empreinte>.css, consentement.<empreinte>.js) : le contenu ne change jamais
// sous ce nom, le navigateur peut réutiliser sa réponse fraîche sans interroger le serveur.
const URL_VERSIONNEE = /\.[0-9a-f]{10}\.(?:css|js)$/;
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  let u; try { u = new URL(r.url); } catch (_) { return; }
  if (u.origin !== self.location.origin) return;
  if (u.pathname.startsWith('/assets/videos/') || r.headers.has('Range')) return;
  if (!u.pathname.includes('/assets/')) return;
  // « no-cache » : si le fichier vient d'être retiré parce qu'il a changé, le cache HTTP du navigateur ne doit pas rendre l'ancien
  // contenu encore « frais » ; la requête est revalidée auprès du serveur (304 si rien n'a changé).
  const demande = () => URL_VERSIONNEE.test(u.pathname) ? fetch(r) : fetch(r, { cache: 'no-cache' });
  e.respondWith(caches.open(V).then(c => c.match(r).then(hit => hit || demande().then(res => {
    if (res && res.ok && res.type === 'basic') e.waitUntil(garderSiAJour(c, r, res.clone(), u.pathname));
    return res;
  }).catch(() => hit))));
});
