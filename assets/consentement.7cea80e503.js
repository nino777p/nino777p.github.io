/* Cookies et pixel Meta (09/12/2026, nino). Le pixel « Pixel fony.be » ne se charge QU'APRÈS « Accepter » dans le
   bandeau (gabarits/composants/consentement.html), et seulement sur fony.be : sur un aperçu (localhost…), les
   événements sont notés dans la console et dans window.fonyMeta.journal, sans rien envoyer à Meta.
   Le choix est gardé 6 mois sur l'appareil (durée jugée raisonnable par l'Autorité de protection des données), puis
   redemandé. Sans réponse, le bandeau n'est montré qu'UNE fois par visite (marque dans sessionStorage, 11/12/2026, nino :
   « à chaque ouverture de page ? ») : ne pas répondre n'est jamais un accord, rien ne part chez Meta. Si le navigateur refuse
   sessionStorage, il revient à chaque page. « Gérer les cookies », dans le pied de chaque page, le rouvre toujours. Chaque refus efface les cookies
   _fbp et _fbc ; si le pixel tournait (ici ou dans un autre onglet), la page se recharge pour qu'il s'arrête.
   GoatCounter (sans cookie) n'est pas concerné.
   Événements : PageView à chaque page ; Contact au clic sur un lien « Appeler » (tel:) ou WhatsApp du magasin ; Lead
   quand une demande arrive sur /merci (70-formulaire.js). Aucun prix, aucune donnée personnelle dans les paramètres. */
(function () {
  var CLE = 'fony.cookies.v1', DUREE = 183 * 24 * 3600 * 1000;
  var bandeau = document.querySelector('[data-consentement]');
  var pixel = bandeau && bandeau.getAttribute('data-pixel');
  var version = bandeau && bandeau.getAttribute('data-version');   // meta_consentement de site.yml
  var production = ['fony.be', 'www.fony.be'].indexOf(location.hostname) > -1;   // seuls hôtes de production
  // Si l'appareil refuse de mémoriser un REFUS, il vaut pour cette page. Un accord non mémorisé ne compte pas : il ne
  // charge pas le pixel et ne prolonge pas un accord déjà enregistré (un refus d'un autre onglet ne lui parviendrait pas).
  var choixPage = null;
  function lire() {
    if (choixPage) return choixPage;
    try {
      var c = JSON.parse(localStorage.getItem(CLE) || 'null');
      if (c && (c.choix === 'accepte' || c.choix === 'refuse') && Date.now() - c.le < DUREE && valable(c)) return c.choix;
    } catch (e) {}
    return null;
  }
  // un accord vaut pour CE pixel et CETTE version du consentement (meta_consentement, changée à chaque réactivation ou
  // changement de pixel) : sinon le choix est redemandé
  function valable(c) { return c.choix === 'refuse' || (c.pixel === pixel && c.version === version); }
  // Accord mémorisé encore dans ses six mois, quel que soit le pixel ou la version : 'accepte', 'autre' ou 'illisible'.
  // Sert au refus explicite (qui doit écarter tout accord) et à ne pas effacer les cookies d'un accord donné ailleurs.
  function accordBrut() {
    try {
      var c = JSON.parse(localStorage.getItem(CLE) || 'null');
      return c && c.choix === 'accepte' && Date.now() - c.le < DUREE ? 'accepte' : 'autre';
    } catch (e) { return 'illisible'; }
  }
  function dateChoix() { try { return (JSON.parse(localStorage.getItem(CLE) || 'null') || {}).le || 0; } catch (e) { return 0; } }
  function ecrire(choix) {
    try { localStorage.setItem(CLE, JSON.stringify({ choix: choix, le: Date.now(), pixel: pixel, version: version })); choixPage = null; return true; }
    catch (e) { if (choix === 'refuse') choixPage = choix; return false; }
  }
  function echeance() {   // fin des six mois de l'accord mémorisé
    try { var c = JSON.parse(localStorage.getItem(CLE) || 'null'); return c ? c.le + DUREE : 0; } catch (e) { return 0; }
  }
  var actif = false, sdk = false, initie = false;   // accord en cours ; fbevents.js demandé ; init de ce pixel envoyé
  // L'accord est revérifié à son échéance, même si la page reste ouverte au premier plan (un délai au-delà de 24 jours
  // est découpé : la vérification se reprogramme tant que l'accord tient).
  var minuterie = null;
  function planifier() {
    clearTimeout(minuterie);
    minuterie = setTimeout(function () { aligner(); }, Math.min(Math.max(echeance() - Date.now(), 0) + 1000, 2147483647));
  }
  function charger() {
    if (actif || !pixel || choixPage) return;
    actif = true;
    planifier();
    if (!production) { fonyMeta('PageView'); return; }   // aperçu : rien ne part chez Meta, l'événement est noté
    if (sdk) {   // nouvel accord sur la même page, après un retrait sans rechargement : même instance, consentement rendu
      window.fbq('consent', 'grant');
      if (!initie) { window.fbq('set', 'autoConfig', false, pixel); window.fbq('init', pixel); initie = true; }
      fonyMeta('PageView');
      return;
    }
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
  // Pour les autres scripts du site : un événement n'est envoyé que si le visiteur a accepté (sinon, rien ne se passe).
  var fonyMeta = window.fonyMeta = function (evenement, details) {
    if (!actif) return;
    if (lire() !== 'accepte') { aligner(); return; }
    if (production && window.fbq) window.fbq('track', evenement, details || {});
    else { fonyMeta.journal.push([evenement, details || {}]); if (window.console) console.info('[pixel Meta, aperçu] ' + evenement, details || {}); }
  };
  fonyMeta.journal = [];
  fonyMeta.accepte = function () { return actif && lire() === 'accepte'; };
  if (!bandeau || !pixel) {
    // pixel retiré de contenu/site.yml : un ancien accord ne doit pas le relancer s'il revient, et ses cookies partent
    try { localStorage.removeItem(CLE); } catch (e) {}
    effacerCookies();
    return;
  }
  function effacerCookies() {   // seulement sur fony.be : un aperçu ne touche jamais aux cookies du site en ligne
    if (!production) return;
    try {
      ['_fbp', '_fbc'].forEach(function (nom) {
        ['', location.hostname, '.fony.be'].forEach(function (d) {
          document.cookie = nom + '=; Max-Age=0; path=/' + (d ? '; domain=' + d : '');
        });
      });
    } catch (e) {}   // cookies interdits (cadre isolé…) : rien à effacer, et le reste de la page continue
  }
  // Ce qui est réellement mémorisé sur l'appareil, sans le choix gardé pour la page : 'accepte', 'refuse', null (rien de
  // valable), ou 'illisible' si le stockage ne répond pas.
  function lireStocke() {
    try {
      var c = JSON.parse(localStorage.getItem(CLE) || 'null');
      return c && (c.choix === 'accepte' || c.choix === 'refuse') && Date.now() - c.le < DUREE && valable(c) ? c.choix : null;
    } catch (e) { return 'illisible'; }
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
  function saisieEnCours() { return saisie; }
  // Fin de l'accord (refus, choix effacé ou expiré) : le pixel est révoqué tout de suite, ses cookies effacés ; la page
  // se recharge ensuite pour qu'il ne reste plus rien de Meta en mémoire, sauf si une demande est en cours de saisie.
  // explicite : le visiteur a refusé (ici ou dans un autre onglet). Sinon, simple arrêt local (accord expiré, donné à un
  // autre pixel ou une autre version) : les cookies partagés ne sont effacés que si aucun accord valable n'existe ailleurs.
  var recharge = false;   // la page va se recharger : c'est la suivante qui montrera (et marquera) le bandeau
  function retirer(explicite) {
    if (explicite || accordBrut() !== 'accepte') effacerCookies();
    // Un refus explicite écarte TOUT accord mémorisé, quel que soit son pixel ; sinon le visiteur est prévenu.
    var nonEcarte = false;
    if (explicite) {
      if (accordBrut() === 'accepte') { try { localStorage.removeItem(CLE); } catch (e) {} }
      nonEcarte = accordBrut() !== 'autre';
    } else {
      var reste = lireStocke();
      nonEcarte = reste === 'accepte' || reste === 'illisible';
    }
    if (!actif) { if (nonEcarte && choixPage === 'refuse') avertir(); return; }
    actif = false;
    clearTimeout(minuterie);
    if (window.fbq) try {
      // fbevents.js pas encore arrivé : les commandes en attente (init, PageView…) sont annulées avant la révocation
      if (!window.fbq.callMethod && window.fbq.queue) { window.fbq.queue.length = 0; initie = false; }
      window.fbq('consent', 'revoke');
    } catch (e) {}
    // Rechargement seulement si l'appareil a bien perdu l'accord : sinon il le relirait et relancerait le pixel. Dans ce
    // cas le pixel reste révoqué pour cette page, et le bandeau prévient le visiteur.
    if (nonEcarte) { avertir(); return; }
    if (!saisieEnCours()) { recharge = true; location.reload(); }
  }

  var averti = false;   // l'avertissement est montré une fois par page : il se ferme ensuite (« Fermer » ou « Refuser »)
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
  if (window.ResizeObserver) new ResizeObserver(function () { if (!bandeau.hidden) reserver(); }).observe(bandeau);   // police chargée, texte replié…
  addEventListener('resize', function () { if (!bandeau.hidden) reserver(); });
  // Sans réponse, le bandeau n'est montré qu'une fois par visite (onglet) ; sans sessionStorage, à chaque page.
  function premiereFois() {
    try {
      var cle = 'fony.cookies.vu.' + pixel + '.' + version;   // une autre version ou un autre pixel = une autre demande, à montrer
      if (sessionStorage.getItem(cle)) return false;
      sessionStorage.setItem(cle, '1');
    } catch (e) {}
    return true;
  }
  function montrer() {
    avantOuverture = document.activeElement;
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
  Array.prototype.forEach.call(bandeau.querySelectorAll('[data-consentement-choix]'), function (b) {
    b.addEventListener('click', function () {
      var choix = b.getAttribute('data-consentement-choix');
      var garde = ecrire(choix);   // en cas d'échec, un refus vaut pour cette page (choixPage) ; un accord ne compte pas
      // un refus est aussi annoncé aux autres onglets ouverts, même si le stockage a échoué (pas d'événement storage alors)
      // (seulement si le stockage a échoué : sinon l'événement storage suffit), daté pour ne pas écraser un choix plus récent
      if (choix === 'refuse' && !garde && canal) try { canal.postMessage({ choix: 'refuse', le: Date.now() }); } catch (e) {}
      cacher();
      if (choix === 'accepte') { if (garde) charger(); } else retirer(true);
    });
  });
  var fermer = bandeau.querySelector('[data-consentement-fermer]');
  if (fermer) fermer.addEventListener('click', function () { cacher(); });   // le refus reste valable pour la page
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
    if (!bandeau || !pixel) return;
    var choix = lire();
    if (choix === 'accepte') { if (!gerer) bandeau.hidden = true; charger(); if (actif) planifier(); return; }
    retirer(choix === 'refuse');   // refus mémorisé (autre onglet) : explicite ; sinon simple arrêt local
    if (choix === 'refuse') { if (!gerer) bandeau.hidden = true; } else if (bandeau.hidden && !recharge && premiereFois()) montrer();
  }
  // un choix fait ailleurs prime sur celui gardé en mémoire faute de stockage
  var canal = null;
  try { canal = new BroadcastChannel('fony-cookies'); } catch (e) {}
  if (canal) canal.onmessage = function (e) {
    if (!e.data || e.data.choix !== 'refuse' || dateChoix() > e.data.le) return;   // un choix plus récent l'emporte
    choixPage = 'refuse';   // le refus annoncé prime sur un ancien accord encore lisible
    gerer = false;
    if (!bandeau.hidden && !averti) bandeau.hidden = true;
    retirer(true);
  };
  addEventListener('storage', function (e) { if (e.key === CLE || e.key === null) { choixPage = null; gerer = false; aligner(); } });
  var visibleAvantDepart = false;   // le bandeau était-il affiché quand la page a été quittée ?
  addEventListener('pagehide', function () { visibleAvantDepart = !bandeau.hidden; });
  // page reprise par le bouton Retour : une nouvelle page vue si l'accord tient toujours
  addEventListener('pageshow', function (e) {
    if (!e.persisted) return;
    // retour arrière sur une page gardée en mémoire avec son bandeau automatique non répondu : déjà vu pendant cette visite
    if (visibleAvantDepart && !bandeau.hidden && !gerer && !averti && !lire()) bandeau.hidden = true;
    var avant = actif;
    aligner();
    if (avant && actif) fonyMeta('PageView');
  });
  document.addEventListener('visibilitychange', function () { if (!document.hidden) aligner(); });
  // Contact : appel ou WhatsApp du magasin (pas les liens « Partager sur WhatsApp », qui ne contactent pas le magasin)
  function clic(e) {
    if (e.type === 'auxclick' && e.button !== 1) return;   // clic molette (nouvel onglet) oui, clic droit non
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a) return;
    var h = a.getAttribute('href');
    if (/^tel:/.test(h)) fonyMeta('Contact', { content_name: 'Appeler' });
    else if (/^https:\/\/wa\.me\/\d/.test(h)) fonyMeta('Contact', { content_name: 'WhatsApp' });
  }
  document.addEventListener('click', clic);
  document.addEventListener('auxclick', clic);
  var choix = lire();
  if (choix === 'accepte') charger();
  else { effacerCookies(); if (!choix && premiereFois()) montrer(); }   // accord refusé ou expiré : aucun ancien identifiant Meta ne reste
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
