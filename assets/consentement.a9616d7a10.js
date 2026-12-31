/* Cookies : un seul bandeau, deux finalités choisies séparément (21/12/2026, nino : « Ok, ça marche, on prépare ça »).
   - Publicité : pixel Meta « Pixel fony.be » (09/12/2026, nino).
   - Statistiques : Google Analytics 4, seulement si contenu/site.yml a un ga4_id (sinon le bandeau ne parle que de Publicité) ;
     chargé par la balise Google (gtm.js) si site.yml a aussi un google_tag, sinon par gtag.js.
   - Google Ads (30/12/2026, nino : « relie le site aussi »), seulement si site.yml a google_ads : mesurer nos annonces Google demande
     les DEUX finalités. Publicité seule : rien de Google ne se charge. Statistiques seules : publicité Google refusée, et le numéro du
     clic sur l'annonce (gclid…) est retiré de l'adresse et de la provenance réglées pour Google. Statistiques et Publicité : ad_storage
     et ad_user_data accordés. ad_personalization reste refusé dans tous les cas.
   Rien de Google ni de Meta ne se charge avant l'accord de SA finalité (« Tout accepter », ou la case cochée puis « Enregistrer mes
   choix ») : mode de consentement « basique » de Google, aucune requête vers Google sans accord. Et seulement sur fony.be : sur un
   aperçu (localhost…), les événements sont notés dans la console et dans window.fonyMeta.journal / window.fonyStats.journal,
   sans rien envoyer.
   Le choix est gardé 6 mois sur l'appareil (durée jugée raisonnable par l'Autorité de protection des données), puis redemandé. Un
   accord vaut pour CE pixel, CE code Google et CETTE version du consentement (meta_consentement) ; un refus total reste valable
   jusqu'à ses 6 mois, quelle que soit la version (on ne redemande pas à qui a tout refusé).
   Sans réponse, le bandeau n'est montré qu'UNE fois par visite (marque dans sessionStorage, 11/12/2026, nino : « à chaque ouverture
   de page ? ») : ne pas répondre n'est jamais un accord. Si le navigateur refuse sessionStorage, il revient à chaque page.
   « Gérer les cookies », dans le pied de chaque page, le rouvre toujours. Retirer une finalité efface ses cookies (_fbp et _fbc ;
   _ga et _ga_* ; avec google_ads, _gcl_* et _gac_* dès que l'une des deux manque) ; si son outil tournait (ici ou dans un autre
   onglet), la page se recharge pour qu'il s'arrête.
   GoatCounter (sans cookie) n'est pas concerné : il reste actif.
   Événements Meta : PageView à chaque page ; Contact au clic sur un lien « Appeler » (tel:) ou WhatsApp du magasin ; Lead quand une
   demande arrive sur /merci (70-formulaire.js). Google Analytics : pages vues, et (27/12/2026, lot
   « après les prix ») quatre événements de contact — contact_appel (lien tel:), contact_whatsapp (WhatsApp du magasin),
   itineraire, generate_lead (demande arrivée sur /merci) — sans aucun paramètre (le nom de l'événement suffit ;
   GoatCounter compte déjà l'emplacement des boutons) ; sans signaux Google ni personnalisation publicitaire. Aucun prix, aucune
   donnée personnelle.
   Mémoire (clé fony.cookies.v1) : { choix: 'accepte' | 'refuse' | 'partiel', stats, pub, le, pixel, ga4, balise, version }. */
(function () {
  var CLE = 'fony.cookies.v1', DUREE = 183 * 24 * 3600 * 1000;
  var bandeau = document.querySelector('[data-consentement]');
  var pixel = (bandeau && bandeau.getAttribute('data-pixel')) || '';
  var ga4 = (bandeau && bandeau.getAttribute('data-ga4')) || '';
  var balise = (bandeau && bandeau.getAttribute('data-gtm')) || '';   // balise Google (GTM-…), si contenu/site.yml a un google_tag
  var version = bandeau && bandeau.getAttribute('data-version');   // meta_consentement de site.yml
  var ads = !!(ga4 && pixel && bandeau.getAttribute('data-google-ads') !== null);   // google_ads de site.yml
  var production = ['fony.be', 'www.fony.be'].indexOf(location.hostname) > -1;   // seuls hôtes de production
  var FINALITES = [];   // finalités proposées sur ce site : 'stats' (Google Analytics), 'pub' (pixel Meta)
  if (ga4) FINALITES.push('stats');
  if (pixel) FINALITES.push('pub');
  var COOKIES = { pub: /^_fb[pc]$/, stats: /^_ga(_|$)/ };
  // cookies de Google Ads : ils demandent les deux finalités, et partent dès que l'une des deux manque
  if (ads) COOKIES = { pub: /^_fb[pc]$|^_(gcl|gac)_/, stats: /^_ga(_|$)|^_(gcl|gac)_/ };
  // Si l'appareil refuse de mémoriser un choix, un REFUS vaut pour cette page. Un accord non mémorisé ne compte pas : il ne
  // charge rien et ne prolonge pas un accord déjà enregistré (un refus d'un autre onglet ne lui parviendrait pas).
  var choixPage = null;
  function brut() { return JSON.parse(localStorage.getItem(CLE) || 'null'); }   // peut lever une erreur (stockage interdit)
  // un accord (total ou partiel) vaut pour ce pixel, ce code Google et cette version ; un refus total, quelle que soit la version
  function valable(c) {
    if (!c || Date.now() - c.le >= DUREE) return false;
    if (c.choix === 'refuse') return true;
    return (c.choix === 'accepte' || c.choix === 'partiel') && (c.pixel || '') === pixel && (c.ga4 || '') === ga4 && (c.balise || '') === balise && c.version === version;
  }
  // Choix en vigueur : celui gardé pour la page, sinon celui de l'appareil s'il est valable, sinon rien (null).
  function lire() {
    if (choixPage) return choixPage;
    try { var c = brut(); return valable(c) ? c : null; } catch (e) { return null; }
  }
  // Ce que l'appareil a réellement mémorisé, sans le choix gardé pour la page : un choix, null, ou 'illisible'.
  function lireStocke() {
    try { var c = brut(); return valable(c) ? c : null; } catch (e) { return 'illisible'; }
  }
  function permis(c, f) {   // le choix c autorise-t-il la finalité f ?
    if (!c || c === 'illisible' || FINALITES.indexOf(f) < 0) return false;
    return c.choix === 'accepte' || (c.choix === 'partiel' && c[f] === true);
  }
  // Accord mémorisé pour f encore dans ses six mois, quel que soit le pixel, le code ou la version : 'accepte', 'autre' ou
  // 'illisible'. Sert au retrait explicite (qui doit écarter tout accord) et à ne pas effacer les cookies d'un accord donné ailleurs.
  function accordBrut(f) {
    try {
      var c = brut();
      return c && Date.now() - c.le < DUREE && (c.choix === 'accepte' || (c.choix === 'partiel' && c[f] === true)) ? 'accepte' : 'autre';
    } catch (e) { return 'illisible'; }
  }
  function dateChoix() { try { return (brut() || {}).le || 0; } catch (e) { return 0; } }
  // choix : 'accepte', 'refuse' ou { stats: bool, pub: bool } (cases de « Personnaliser »)
  function ecrire(choix) {
    var c = { le: Date.now(), pixel: pixel, ga4: ga4, balise: balise, version: version };
    if (typeof choix === 'string') { c.choix = choix; FINALITES.forEach(function (f) { c[f] = choix === 'accepte'; }); }
    else {
      var oui = FINALITES.filter(function (f) { return choix[f]; });
      c.choix = !oui.length ? 'refuse' : oui.length === FINALITES.length ? 'accepte' : 'partiel';
      FINALITES.forEach(function (f) { c[f] = !!choix[f]; });
    }
    try { localStorage.setItem(CLE, JSON.stringify(c)); choixPage = null; return c; }
    catch (e) {
      // non mémorisé : un retrait vaut pour cette page ; un accord ne compte pas
      if (FINALITES.some(function (f) { return !c[f]; })) choixPage = { choix: 'refuse', le: c.le };
      return null;
    }
  }
  function echeance() {   // fin des six mois du choix mémorisé
    try { var c = brut(); return c ? c.le + DUREE : 0; } catch (e) { return 0; }
  }
  var actif = { pub: false, stats: false };   // finalités en cours sur cette page
  // L'accord est revérifié à son échéance, même si la page reste ouverte au premier plan (un délai au-delà de 24 jours
  // est découpé : la vérification se reprogramme tant que l'accord tient).
  var minuterie = null;
  function planifier() {
    clearTimeout(minuterie);
    minuterie = setTimeout(function () { aligner(); }, Math.min(Math.max(echeance() - Date.now(), 0) + 1000, 2147483647));
  }

  /* ------------------------------------------------------------------ Publicité : pixel Meta */
  var sdk = false, initie = false;   // fbevents.js demandé ; init de ce pixel envoyé
  function chargerPub() {
    if (production && sdk) {   // nouvel accord sur la même page, après un retrait sans rechargement : même instance, consentement rendu
      window.fbq('consent', 'grant');
      if (!initie) { window.fbq('set', 'autoConfig', false, pixel); window.fbq('init', pixel); initie = true; }
      fonyMeta('PageView');
      return;
    }
    if (!production) { fonyMeta('PageView'); return; }   // aperçu : rien ne part chez Meta, l'événement est noté
    sdk = true;
    /* chargeur officiel de Meta (fbevents.js), réécrit sans script en ligne : la règle CSP du site n'en accepte pas */
    var n = window.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); };
    if (!window._fbq) window._fbq = n;
    n.push = n; n.loaded = true; n.version = '2.0'; n.queue = [];
    var s = document.createElement('script');
    s.async = true; s.src = 'https://connect.facebook.net/en_US/fbevents.js';
    document.head.appendChild(s);
    // pas d'événements automatiques (clics de boutons repérés par Meta) : seuls ceux listés plus haut partent,
    // comme l'annonce la page Confidentialité
    window.fbq('set', 'autoConfig', false, pixel);
    window.fbq('init', pixel);
    initie = true;
    fonyMeta('PageView');
  }
  function arreterPub() {
    if (window.fbq) try {
      // fbevents.js pas encore arrivé : les commandes en attente (init, PageView…) sont annulées avant la révocation
      if (!window.fbq.callMethod && window.fbq.queue) { window.fbq.queue.length = 0; initie = false; }
      window.fbq('consent', 'revoke');
    } catch (e) {}
  }
  // Pour les autres scripts du site : un événement n'est envoyé que si le visiteur a accepté la publicité (sinon, rien).
  var fonyMeta = window.fonyMeta = function (evenement, details) {
    if (!actif.pub) return;
    if (!permis(lire(), 'pub')) { aligner(); return; }
    if (production && window.fbq) window.fbq('track', evenement, details || {});
    else { fonyMeta.journal.push([evenement, details || {}]); if (window.console) console.info('[pixel Meta, aperçu] ' + evenement, details || {}); }
  };
  fonyMeta.journal = [];
  fonyMeta.accepte = function () { return actif.pub && permis(lire(), 'pub'); };

  /* ------------------------------------------------------------------ Statistiques : Google Analytics 4 */
  var gtagDemande = false;   // gtag.js demandé sur cette page
  // Réglages : pas de signaux Google ni de personnalisation publicitaire ; les cookies _ga ne durent pas plus que l'accord (6 mois).
  var REGLAGES_GA = { allow_google_signals: false, allow_ad_personalization_signals: false, cookie_expires: 183 * 24 * 3600 };
  /* Google Ads : sans la publicité, le numéro du clic ne doit pas partir chez Google (page_location et page_referrer, réglables par
     gtag('set') pour toutes les destinations : developers.google.com/analytics/devguides/collection/ga4/reference/config, lu le
     30/12/2026). Une adresse sans numéro de clic n'est pas réglée : la visite reste comme avant. */
  var CLICS = /^(gclid|gclsrc|dclid|gbraid|wbraid|gad_source|gad_campaignid|srsltid|_gl|fbclid|ttclid|msclkid|epik)$/i;
  function sansClic(adresse) {
    return adresse.replace(/\?[^#]*/, function (q) {
      var gardes = q.slice(1).split('&').filter(function (m) { return !CLICS.test(m.split('=')[0]); });
      return gardes.length ? '?' + gardes.join('&') : '';
    });
  }
  var pubGoogle = false;   // publicité accordée à Google sur cette page
  var nettoyes = {};       // champs réglés sans numéro de clic, à remettre complets si la publicité est acceptée ensuite
  function adressesGoogle(completes) {
    var champs = { page_location: location.href, page_referrer: document.referrer }, regler = {}, utile = false;
    for (var k in champs) {
      var net = sansClic(champs[k]);
      if (!completes && net !== champs[k]) { regler[k] = net; nettoyes[k] = utile = true; }
      else if (completes && nettoyes[k]) { regler[k] = champs[k]; nettoyes[k] = false; utile = true; }
    }
    if (utile) window.gtag('set', regler);
  }
  // Publicité acceptée ou retirée pendant que Google tourne : l'adresse d'abord, puis l'accord
  function reglerPubGoogle(oui) {
    if (!ads || !gtagDemande || oui === pubGoogle) return;
    pubGoogle = oui;
    adressesGoogle(oui);
    var v = oui ? 'granted' : 'denied';
    window.gtag('consent', 'update', { ad_storage: v, ad_user_data: v });
  }
  function chargerStats() {
    if (!production) { fonyStats('page_view'); return; }   // aperçu : rien ne part chez Google, la page vue est notée
    if (gtagDemande) {   // nouvel accord sur la même page, après un retrait sans rechargement
      window['ga-disable-' + ga4] = false;
      reglerPubGoogle(permis(lire(), 'pub'));
      window.gtag('consent', 'update', { analytics_storage: 'granted' });
      window.gtag('event', 'page_view');
      return;
    }
    gtagDemande = true;
    window['ga-disable-' + ga4] = false;
    /* amorce officielle de gtag.js, sans script en ligne : la règle CSP du site n'en accepte pas */
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    // lu dans le choix enregistré : actif.pub n'est pas encore posé quand les statistiques se chargent en premier
    pubGoogle = ads && permis(lire(), 'pub');
    if (balise) {
      /* (21/12/2026, nino : « J'aimerai utilisé le tag au cas où un autre système l'utiliserai pour identifier ») balise Google
         GTM : mode consentement tout refusé par défaut, puis les statistiques accordées, et la publicité Google seulement avec
         google_ads et les deux finalités (jamais la personnalisation des annonces). Les réglages de Google Analytics (signaux Google,
         durée des données) sont dans la balise et la propriété, côté Google. Pas d'iframe <noscript> : elle chargerait sans accord. */
      window.gtag('consent', 'default', { analytics_storage: 'denied', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' });
      var accord = { analytics_storage: 'granted' };
      if (pubGoogle) accord.ad_storage = accord.ad_user_data = 'granted';
      window.gtag('consent', 'update', accord);
      if (ads) adressesGoogle(pubGoogle);
      window.dataLayer.push({ 'gtm.start': new Date().getTime(), event: 'gtm.js' });
      var g = document.createElement('script');
      g.async = true; g.src = 'https://www.googletagmanager.com/gtm.js?id=' + encodeURIComponent(balise);
      document.head.appendChild(g);
      return;
    }
    var pubValeur = pubGoogle ? 'granted' : 'denied';
    window.gtag('consent', 'default', { analytics_storage: 'granted', ad_storage: pubValeur, ad_user_data: pubValeur, ad_personalization: 'denied' });
    if (ads) adressesGoogle(pubGoogle);
    window.gtag('js', new Date());
    window.gtag('config', ga4, REGLAGES_GA);
    var s = document.createElement('script');
    s.async = true; s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(ga4);
    document.head.appendChild(s);
  }
  function arreterStats() {
    reglerPubGoogle(false);
    window['ga-disable-' + ga4] = true;
    if (window.gtag) try { window.gtag('consent', 'update', { analytics_storage: 'denied' }); } catch (e) {}
  }
  // Pour les autres scripts du site : un événement n'est envoyé que si le visiteur a accepté les statistiques (sinon, rien).
  // details : paramètres de l'événement (jamais de donnée personnelle) ; send_to vise la propriété, même chargée par la balise GTM.
  var fonyStats = window.fonyStats = function (evenement, details) {
    if (!actif.stats) return;
    if (!permis(lire(), 'stats')) { aligner(); return; }
    if (production && window.gtag) {
      if (evenement === 'page_view') { window.gtag('event', evenement); return; }   // les contacts, même sans paramètre, gardent send_to
      var p = { send_to: ga4 };
      for (var k in details) if (Object.prototype.hasOwnProperty.call(details, k)) p[k] = details[k];
      window.gtag('event', evenement, p);
    } else {
      fonyStats.journal.push(details ? [evenement, details] : [evenement]);
      if (window.console) console.info('[Google Analytics, aperçu] ' + evenement, details || '');
    }
  };
  fonyStats.journal = [];
  fonyStats.accepte = function () { return actif.stats && permis(lire(), 'stats'); };

  function charger(f) {
    if (actif[f] || choixPage) return;
    actif[f] = true;
    planifier();
    if (f === 'pub') chargerPub(); else chargerStats();
  }

  if (!bandeau || !FINALITES.length) {
    // outils retirés de contenu/site.yml : un ancien accord ne doit pas les relancer s'ils reviennent, et leurs cookies partent
    try { localStorage.removeItem(CLE); } catch (e) {}
    effacerCookies('pub'); effacerCookies('stats');
    return;
  }
  function effacerCookies(f) {   // seulement sur fony.be : un aperçu ne touche jamais aux cookies du site en ligne
    if (!production) return;
    try {
      document.cookie.split(';').forEach(function (morceau) {
        var nom = morceau.split('=')[0].trim();
        if (!COOKIES[f].test(nom)) return;
        ['', location.hostname, '.fony.be'].forEach(function (d) {
          document.cookie = nom + '=; Max-Age=0; path=/' + (d ? '; domain=' + d : '');
        });
      });
    } catch (e) {}   // cookies interdits (cadre isolé…) : rien à effacer, et le reste de la page continue
  }
  // Une demande commencée et pas encore envoyée : on ne recharge pas la page, pour ne pas perdre le texte saisi.
  // Saisie en cours : le visiteur a touché un champ, une liste ou une case d'un formulaire (les préremplissages faits par
  // 70-formulaire.js ne déclenchent pas ces événements).
  // Le questionnaire Literie ([data-quiz], 89-espace.js) compte aussi : ses réponses ne vivent que dans la page.
  var saisie = false;
  ['input', 'change', 'click'].forEach(function (t) {
    document.addEventListener(t, function (e) {
      if (e.isTrusted && e.target.closest && e.target.closest(t === 'click' ? '[data-quiz] button' : '[data-formulaire]')) saisie = true;
    }, true);
  });
  // Fin d'une finalité (retirée, choix effacé ou expiré) : son outil est arrêté tout de suite, ses cookies effacés ; la page
  // se recharge ensuite pour qu'il ne reste plus rien de lui en mémoire, sauf si une demande est en cours de saisie.
  // explicite : le visiteur a retiré cette finalité (ici ou dans un autre onglet). Sinon, simple arrêt local (accord expiré,
  // donné à un autre pixel, un autre code ou une autre version) : les cookies partagés ne sont effacés que si aucun accord
  // valable n'existe ailleurs.
  var recharge = false;   // la page va se recharger : c'est la suivante qui montrera (et marquera) le bandeau
  function retirer(f, explicite) {
    reglerPubGoogle(false);   // l'une des deux finalités part : Google Ads s'arrête avant l'effacement des cookies et le rechargement
    if (explicite || accordBrut(f) !== 'accepte') effacerCookies(f);
    // Un retrait explicite écarte TOUT accord mémorisé pour f ; si l'appareil le garde quand même, le visiteur est prévenu.
    var nonEcarte = false;
    if (explicite) {
      if (accordBrut(f) === 'accepte') { try { localStorage.removeItem(CLE); } catch (e) {} }
      nonEcarte = accordBrut(f) !== 'autre';
    } else {
      var reste = lireStocke();
      nonEcarte = reste === 'illisible' || permis(reste, f);
    }
    if (!actif[f]) { if (nonEcarte && choixPage) avertir(); return; }
    actif[f] = false;
    if (!actif.pub && !actif.stats) clearTimeout(minuterie);
    if (f === 'pub') arreterPub(); else arreterStats();
    // Rechargement seulement si l'appareil a bien perdu l'accord : sinon il le relirait et relancerait l'outil. Dans ce
    // cas l'outil reste arrêté pour cette page, et le bandeau prévient le visiteur.
    if (nonEcarte) { avertir(); return; }
    if (!saisie && !recharge) { recharge = true; location.reload(); }
  }

  var averti = false;   // l'avertissement est montré une fois par page : il se ferme ensuite (« Fermer » ou un choix)
  function avertir() {
    var p = bandeau.querySelector('[data-consentement-avertissement]');
    if (!p || averti) return;
    averti = true; p.hidden = false; bandeau.hidden = false; gerer = true;
    var f = bandeau.querySelector('[data-consentement-fermer]');
    if (f) f.focus();
  }
  var avantOuverture = null, gerer = false;   // gerer : bandeau ouvert par le visiteur, gardé tant qu'il n'a pas choisi
  // tant que le bandeau est visible, sa hauteur est réservée en bas (scroll-padding, design/53-consentement.css) : un
  // lien qui reçoit le focus au clavier ne passe pas dessous
  function reserver() {
    var r = document.documentElement;
    if (bandeau.hidden) { r.classList.remove('avec-consentement'); return; }
    r.style.setProperty('--consentement-h', bandeau.offsetHeight + 'px');
    r.classList.add('avec-consentement');
  }
  if (window.MutationObserver) new MutationObserver(reserver).observe(bandeau, { attributes: true, attributeFilter: ['hidden'] });
  if (window.ResizeObserver) new ResizeObserver(function () { if (!bandeau.hidden) reserver(); }).observe(bandeau);   // police chargée, texte replié, cases montrées…
  addEventListener('resize', function () { if (!bandeau.hidden) reserver(); });
  // Sans réponse, le bandeau n'est montré qu'une fois par visite (onglet) ; sans sessionStorage, à chaque page.
  function premiereFois() {
    try {
      var cle = 'fony.cookies.vu.' + pixel + '.' + ga4 + '.' + balise + '.' + version;   // autre version, pixel ou code = autre demande, à montrer
      if (sessionStorage.getItem(cle)) return false;
      sessionStorage.setItem(cle, '1');
    } catch (e) {}
    return true;
  }
  /* Deux vues : le premier niveau (Tout refuser · Personnaliser · Tout accepter) et « Personnaliser » (une case par finalité,
     puis Enregistrer mes choix). Les cases ne sont jamais cochées d'avance au premier choix ; rouvert par « Gérer les cookies »,
     elles montrent le choix en vigueur. */
  var details = bandeau.querySelector('[data-consentement-details]');
  // (27/12/2026) sur téléphone, le premier niveau est court ; « En savoir plus » montre le texte complet à sa place, « Réduire » y revient
  var plus = bandeau.querySelector('[data-consentement-plus]');
  function etendre(oui) {
    if (!plus) return;
    bandeau.classList.toggle('consentement--complet', oui);
    plus.setAttribute('aria-expanded', oui ? 'true' : 'false');
    plus.textContent = oui ? 'Réduire' : 'En savoir plus';
  }
  if (plus) plus.addEventListener('click', function () { etendre(plus.getAttribute('aria-expanded') !== 'true'); });
  var personnaliser = bandeau.querySelector('[data-consentement-personnaliser]');
  var enregistrer = bandeau.querySelector('[data-consentement-enregistrer]');
  function cases() { return Array.prototype.slice.call(bandeau.querySelectorAll('[data-consentement-finalite]')); }
  function vue(detaillee) {
    bandeau.classList.toggle('consentement--details', detaillee);   // sur téléphone, « Enregistrer mes choix » passe dessous
    details.hidden = !detaillee;
    personnaliser.hidden = detaillee;
    personnaliser.setAttribute('aria-expanded', detaillee ? 'true' : 'false');
    enregistrer.hidden = !detaillee;
    if (detaillee) {
      var c = lire();
      cases().forEach(function (k) { k.checked = permis(c, k.getAttribute('data-consentement-finalite')); });
    }
  }
  function montrer() {
    avantOuverture = document.activeElement;
    etendre(false);
    vue(false);
    bandeau.hidden = false;
  }
  // Dans le Catalogue, le bandeau peut avoir rejoint un dialogue après son ouverture.
  var retourDialogue = null;
  bandeau.addEventListener('focusin', function (e) {
    var precedent = e.relatedTarget;
    if (precedent && bandeau.contains(precedent)) return;
    var dialogue = bandeau.closest('dialog[open]');
    retourDialogue = dialogue && dialogue.contains(precedent) ? precedent : null;
  });
  function cacher() {
    var dialogue = bandeau.closest('dialog[open]');
    gerer = false;
    bandeau.hidden = true;
    etendre(false);
    vue(false);
    if (dialogue) {
      var secours = dialogue.querySelector('[data-fermer]');
      // Si la sélection est vide, placer directement le clavier sur sa seule commande.
      var autreCommande = Array.prototype.some.call(
        dialogue.querySelectorAll('button, a[href], input, select, textarea, [tabindex]'),
        function (el) {
          return el !== secours && !bandeau.contains(el) && !el.disabled &&
            el.tabIndex >= 0 && el.getClientRects().length > 0;
        });
      if (autreCommande && retourDialogue && dialogue.contains(retourDialogue) && retourDialogue.focus) {
        retourDialogue.focus({ preventScroll: true });
      }
      // Après un toucher sous WebKit, le dialogue lui-même peut garder le focus.
      // Repartir de Fermer pour que Tab mène à la première commande du dialogue.
      if (secours && (!autreCommande || document.activeElement === dialogue ||
          !dialogue.contains(document.activeElement) || bandeau.contains(document.activeElement))) {
        secours.focus({ preventScroll: true });
      }
    } else if (avantOuverture && avantOuverture.focus && document.contains(avantOuverture)) avantOuverture.focus({ preventScroll: true });
    retourDialogue = avantOuverture = null;
  }
  // Un choix du visiteur : mémorisé, puis chaque finalité est chargée ou retirée selon ce choix.
  function choisir(choix) {
    var garde = ecrire(choix);   // en cas d'échec, un retrait vaut pour cette page (choixPage) ; un accord ne compte pas
    // un retrait est aussi annoncé aux autres onglets ouverts si le stockage a échoué (sinon l'événement storage suffit),
    // daté pour ne pas écraser un choix plus récent
    if (!garde && choixPage && canal) try { canal.postMessage({ choix: 'refuse', le: Date.now() }); } catch (e) {}
    cacher();
    if (!garde && !choixPage) return;   // accord non enregistré : rien ne change (aucun retrait, aucun chargement)
    appliquer(garde || choixPage, true);
  }
  // Retraits d'abord : si la page doit se recharger, rien de nouveau n'est chargé avant (la page suivante s'en chargera).
  // explicite : le choix c existe et n'autorise pas la finalité (sinon : pas de choix valable, simple arrêt local).
  function appliquer(c, explicite) {
    FINALITES.forEach(function (f) { if (!permis(c, f)) retirer(f, explicite); });
    if (recharge) return;
    FINALITES.forEach(function (f) { if (permis(c, f)) charger(f); });
    if (actif.stats) reglerPubGoogle(permis(c, 'pub'));   // publicité acceptée plus tard sur la même page
  }
  Array.prototype.forEach.call(bandeau.querySelectorAll('[data-consentement-choix]'), function (b) {
    b.addEventListener('click', function () { choisir(b.getAttribute('data-consentement-choix')); });
  });
  personnaliser.addEventListener('click', function () {
    gerer = true;
    vue(true);
    var premiere = cases()[0];
    if (premiere) premiere.focus();
  });
  enregistrer.addEventListener('click', function () {
    var choix = {};
    cases().forEach(function (k) { choix[k.getAttribute('data-consentement-finalite')] = k.checked; });
    choisir(choix);
  });
  var fermer = bandeau.querySelector('[data-consentement-fermer]');
  if (fermer) fermer.addEventListener('click', function () { cacher(); });   // le retrait reste valable pour la page
  Array.prototype.forEach.call(document.querySelectorAll('[data-consentement-gerer]'), function (a) {
    a.addEventListener('click', function (e) {
      e.preventDefault();
      montrer();
      gerer = true;
      bandeau.querySelector('[data-consentement-choix]').focus();
    });
  });
  // Un choix fait dans un autre onglet, ou un retour arrière vers une page gardée en mémoire : on s'y aligne.
  // Le choix est relu quand un autre onglet le change, au retour sur la page et au retour arrière ; un choix effacé ou
  // expiré vaut fin d'accord, et le bandeau est redemandé.
  function aligner() {
    var c = lire();
    appliquer(c, !!c);   // choix mémorisé qui n'autorise pas une finalité (autre onglet) : retrait explicite ; sinon simple arrêt local
    if (c) { if (!gerer) bandeau.hidden = true; }
    else if (bandeau.hidden && !recharge && premiereFois()) montrer();
  }
  // un choix fait ailleurs prime sur celui gardé en mémoire faute de stockage
  var canal = null;
  try { canal = new BroadcastChannel('fony-cookies'); } catch (e) {}
  if (canal) canal.onmessage = function (e) {
    if (!e.data || e.data.choix !== 'refuse' || dateChoix() > e.data.le) return;   // un choix plus récent l'emporte
    choixPage = { choix: 'refuse', le: e.data.le };   // le refus annoncé prime sur un ancien accord encore lisible
    gerer = false;
    if (!bandeau.hidden && !averti) bandeau.hidden = true;
    FINALITES.forEach(function (f) { retirer(f, true); });
  };
  addEventListener('storage', function (e) { if (e.key === CLE || e.key === null) { choixPage = null; gerer = false; aligner(); } });
  var visibleAvantDepart = false;   // le bandeau était-il affiché quand la page a été quittée ?
  addEventListener('pagehide', function () { visibleAvantDepart = !bandeau.hidden; });
  // page reprise par le bouton Retour : une nouvelle page vue si l'accord tient toujours
  addEventListener('pageshow', function (e) {
    if (!e.persisted) return;
    // retour arrière sur une page gardée en mémoire avec son bandeau automatique non répondu : déjà vu pendant cette visite
    if (visibleAvantDepart && !bandeau.hidden && !gerer && !averti && !lire()) bandeau.hidden = true;
    var avant = { pub: actif.pub, stats: actif.stats };
    aligner();
    if (avant.pub && actif.pub) fonyMeta('PageView');
    if (avant.stats && actif.stats) fonyStats('page_view');
  });
  document.addEventListener('visibilitychange', function () { if (!document.hidden) aligner(); });
  // Contact : appel ou WhatsApp du magasin (pas les liens « Partager sur WhatsApp », qui ne contactent pas le magasin) ;
  // Google Analytics reçoit aussi les clics vers l'itinéraire (Meta non) ; seulement si le lien est réellement suivi
  function clic(e) {
    if (e.type === 'auxclick' && e.button !== 1) return;   // clic molette (nouvel onglet) oui, clic droit non
    // (27/12/2026, relevé d'Accueil) un clic retenu par la page (preventDefault) ne suit pas le lien : ce n'est pas un contact. Cas du
    // bouton WhatsApp de la barre du bas, qui ouvre d'abord un panneau de choix (31-bandeau.js) ; le choix fait dans le panneau, lui, compte.
    if (e.defaultPrevented) return;
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a) return;
    var h = a.getAttribute('href');
    var ou = a.getAttribute('data-goatcounter-click') || '';
    if (/^tel:/.test(h)) { fonyMeta('Contact', { content_name: 'Appeler' }); fonyStats('contact_appel'); }
    else if (/^https:\/\/wa\.me\/\d/.test(h)) { fonyMeta('Contact', { content_name: 'WhatsApp' }); fonyStats('contact_whatsapp'); }
    else if (/^itineraire/.test(ou) || /^https:\/\/www\.google\.[a-z.]+\/maps\/(dir|search)\//.test(h)) fonyStats('itineraire');   // pas le lien « avis Google » (maps.google.com/?cid=…)
  }
  document.addEventListener('click', clic);
  document.addEventListener('auxclick', clic);
  var depart = lire();
  FINALITES.forEach(function (f) {
    if (permis(depart, f)) charger(f);
    else effacerCookies(f);   // finalité refusée ou expirée : aucun ancien identifiant ne reste
  });
  if (!depart && premiereFois()) montrer();
})();

/* Catalogue : le bandeau cookies reste utilisable quand une fiche ou le devis est ouvert en dialogue modal. */
(function () {
  var b = document.querySelector('[data-consentement]');
  if (!b) return;
  var pile = [];   // dialogues modaux ouverts, le dernier ouvert est au premier plan (la fiche, puis le devis par-dessus)
  function placer() {
    var d = pile.length ? pile[pile.length - 1] : null, cible = d || document.body;
    if (b.parentNode !== cible) cible.appendChild(b);
  }
  function suivre(dialogue) {
    var i = pile.indexOf(dialogue);
    if (dialogue.open && i < 0) pile.push(dialogue);
    else if (!dialogue.open && i > -1) pile.splice(i, 1);
  }
  Array.prototype.forEach.call(document.querySelectorAll('dialog'), suivre);
  new MutationObserver(function (lots) {
    lots.forEach(function (l) { if (l.target.tagName === 'DIALOG') suivre(l.target); });
    placer();
  }).observe(document.documentElement, { subtree: true, attributes: true, attributeFilter: ['open'] });
  placer();
})();
