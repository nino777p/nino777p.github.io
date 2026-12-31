(function () {
  var entete = document.querySelector('.entete'), bouton = document.querySelector('.menu-bouton');
  if (!entete || !bouton) return;
  var texte = bouton.querySelector('.menu-bouton-texte'), nav = document.getElementById('navigation');
  var dehors = ['main', '.pied', '.s2-bandeau', '.promo', '.evitement', '.consentement'];
  function visible(e) { return e && e.offsetParent !== null && getComputedStyle(e).visibility !== 'hidden'; }
  function entrees() {
    return Array.prototype.filter.call(nav.querySelectorAll('a[href], button:not([disabled])'), visible);
  }
  function focalisables() {
    var barre = [bouton, entete.querySelector('.entete-barre a.logo'), entete.querySelector('.entete-catalogue:not([hidden])'),
                 entete.querySelector('.entete-actions .entete-magasin'), entete.querySelector('.entete-selection:not([hidden])')].filter(visible);
    return barre.concat(entrees().filter(function (e) { return barre.indexOf(e) < 0; }));
  }
  var position = 0;
  function regler(ouvert, rendre) {
    var etait = entete.classList.contains('menu-ouvert');
    if (ouvert === etait) return;
    if (ouvert) {
      position = window.scrollY;
      nav.scrollTo({ top: 0, behavior: 'instant' });
    }
    entete.classList.toggle('menu-ouvert', ouvert);
    document.documentElement.classList.toggle('menu-ouvert-page', ouvert);
    bouton.setAttribute('aria-expanded', ouvert ? 'true' : 'false');
    if (texte) texte.textContent = ouvert ? 'Fermer' : 'Menu';
    dehors.forEach(function (s) {
      Array.prototype.forEach.call(document.querySelectorAll(s), function (e) {
        if (ouvert) e.setAttribute('inert', ''); else e.removeAttribute('inert');
      });
    });
    if (ouvert) { var l = entrees(); if (l.length) l[0].focus({ preventScroll: true }); }
    if (!ouvert && rendre) {
      window.scrollTo({ top: position, behavior: 'instant' });
      bouton.focus({ preventScroll: true });
    }
  }
  bouton.addEventListener('click', function () { regler(!entete.classList.contains('menu-ouvert'), true); });
  nav.addEventListener('click', function (e) { if (e.target.closest('a[href]')) regler(false, false); });
  entete.addEventListener('click', function (e) { if (e.target === entete && entete.classList.contains('menu-ouvert')) regler(false, true); });
  document.addEventListener('keydown', function (e) {
    if (!entete.classList.contains('menu-ouvert')) return;
    if (e.key === 'Escape') { e.preventDefault(); regler(false, true); return; }
    if (e.key !== 'Tab') return;
    var l = focalisables(), i = l.indexOf(document.activeElement);
    if (i < 0) { e.preventDefault(); l[e.shiftKey ? l.length - 1 : 0].focus(); }
    else if (!e.shiftKey && i === l.length - 1) { e.preventDefault(); l[0].focus(); }
    else if (e.shiftKey && i === 0) { e.preventDefault(); l[l.length - 1].focus(); }
    else { e.preventDefault(); l[i + (e.shiftKey ? -1 : 1)].focus(); }
  });
  window.matchMedia('(min-width:1120px)').addEventListener('change', function (m) { if (m.matches) regler(false, false); });
})();
(function () {
  var entete = document.querySelector('.entete'), panneau = document.getElementById('catalogue-panneau');
  var lien = entete && entete.querySelector('a.entete-catalogue'), bouton = entete && entete.querySelector('.entete-catalogue--bouton');
  if (!panneau || !lien || !bouton) return;
  lien.hidden = true; bouton.hidden = false; entete.classList.add('catalogue-js');
  panneau.inert = true;
  var large = window.matchMedia('(min-width:1120px)'), tactile = window.matchMedia('(pointer:coarse)');
  var doux = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var pieces = panneau.querySelectorAll('[data-cp]'), menuBouton = entete.querySelector('.menu-bouton');
  var dehors = ['main', '.pied', '.s2-bandeau', '.promo', '.evitement', '.consentement'];
  var tic = (function () {
    if (!tactile.matches) return function () {};
    if (navigator.vibrate) return function () { try { navigator.vibrate(8); } catch (e) {} };
    var l = document.createElement('label'), i = document.createElement('input');
    i.type = 'checkbox'; i.setAttribute('switch', ''); i.tabIndex = -1;
    l.setAttribute('aria-hidden', 'true'); l.className = 'visuellement-cache'; l.appendChild(i);
    document.body.appendChild(l);
    return function () { l.click(); };
  })();
  function fond(li) {
    Array.prototype.forEach.call(li.querySelectorAll('.cp-fond [data-srcset], .cp-fond [data-src]'), function (e) {
      if (e.hasAttribute('data-srcset')) { e.setAttribute('srcset', e.getAttribute('data-srcset')); e.removeAttribute('data-srcset'); }
      if (e.hasAttribute('data-src')) { e.setAttribute('src', e.getAttribute('data-src')); e.removeAttribute('data-src'); }
    });
  }
  function activer(li) {
    if (!large.matches || li.classList.contains('actif')) return;
    Array.prototype.forEach.call(pieces, function (p) { p.classList.toggle('actif', p === li); });
    fond(li);
  }
  function ouvert() { return entete.classList.contains('catalogue-ouvert'); }
  function regler(o, rendre) {
    if (o === ouvert()) return;
    if (o && entete.classList.contains('menu-ouvert') && menuBouton) menuBouton.click();
    panneau.inert = !o;
    entete.classList.toggle('catalogue-ouvert', o);
    bouton.setAttribute('aria-expanded', o ? 'true' : 'false');
    var modal = !large.matches;
    document.documentElement.classList.toggle('catalogue-ouvert-page', o && modal);
    dehors.forEach(function (s) {
      Array.prototype.forEach.call(document.querySelectorAll(s), function (e) {
        if (o && modal) e.setAttribute('inert', ''); else e.removeAttribute('inert');
      });
    });
    if (o) {
      var actif = panneau.querySelector('.cp-piece.actif') || pieces[0];
      if (large.matches) fond(actif);
      if (modal) { var l = focalisables(); if (l.length > 1) l[1].focus(); }
    } else {
      Array.prototype.forEach.call(pieces, function (p) { deplier(p, false); });
      if (rendre) bouton.focus();
    }
  }
  function focalisables() {
    var l = Array.prototype.filter.call(panneau.querySelectorAll('a[href], button:not([disabled])'), function (e) {
      return e.offsetParent !== null && getComputedStyle(e).visibility !== 'hidden';
    });
    l.unshift(bouton);
    return l;
  }
  function deplier(li, d) {
    var b = li.querySelector('.cp-bouton');
    li.classList.toggle('deplie', d);
    if (b) b.setAttribute('aria-expanded', d ? 'true' : 'false');
  }
  bouton.addEventListener('click', function () { regler(!ouvert(), true); });
  if (menuBouton) menuBouton.addEventListener('click', function () { if (ouvert()) regler(false, false); }, true);
  Array.prototype.forEach.call(pieces, function (li) {
    li.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') activer(li); });
    li.addEventListener('focusin', function () { if (!li._doigt) activer(li); });
    var nom = li.querySelector('.cp-nom');
    nom.addEventListener('pointerdown', function (e) { li._doigt = e.pointerType !== 'mouse'; });
    nom.addEventListener('click', function (e) {
      var doigt = li._doigt; li._doigt = false;
      if (large.matches && doigt && !li.classList.contains('actif')) { e.preventDefault(); activer(li); }
    });
    var b = li.querySelector('.cp-bouton');
    if (b) b.addEventListener('click', function () {
      var d = !li.classList.contains('deplie');
      if (d) Array.prototype.forEach.call(pieces, function (p) { if (p !== li) deplier(p, false); });
      deplier(li, d); tic();
    });
  });
  var int = panneau.querySelector('.cp-int'), att = 0;
  if (int && doux) int.addEventListener('pointermove', function (e) {
    if (att || e.pointerType !== 'mouse') return;
    att = requestAnimationFrame(function () {
      att = 0; var r = int.getBoundingClientRect();
      int.style.setProperty('--mx', (e.clientX - r.left) + 'px'); int.style.setProperty('--my', (e.clientY - r.top) + 'px');
    });
  });
  document.addEventListener('keydown', function (e) {
    if (!ouvert()) return;
    if (e.key === 'Escape') { e.preventDefault(); regler(false, true); return; }
    if (e.key !== 'Tab') return;
    var l = focalisables(), i = l.indexOf(document.activeElement);
    if (large.matches) {
      var suite = entete.querySelector('.entete-actions .bouton');
      if (i === 0 && !e.shiftKey && l.length > 1) { e.preventDefault(); l[1].focus(); }
      else if (i === 1 && e.shiftKey) { e.preventDefault(); bouton.focus(); }
      else if (i === l.length - 1 && !e.shiftKey && suite) { e.preventDefault(); suite.focus(); }
      else if (document.activeElement === suite && e.shiftKey) { e.preventDefault(); l[l.length - 1].focus(); }
      return;
    }
    e.preventDefault();
    if (i < 0) l[e.shiftKey ? l.length - 1 : 0].focus();
    else l[(i + (e.shiftKey ? -1 : 1) + l.length) % l.length].focus();
  });
  document.addEventListener('click', function (e) {
    if (ouvert() && large.matches && !panneau.contains(e.target) && !bouton.contains(e.target)) regler(false, false);
  });
  entete.addEventListener('focusout', function (e) {
    if (ouvert() && large.matches && e.relatedTarget && !panneau.contains(e.relatedTarget) && e.relatedTarget !== bouton) regler(false, false);
  });
  panneau.addEventListener('click', function (e) { if (!e.defaultPrevented && e.target.closest('a[href]')) regler(false, false); });
  large.addEventListener('change', function () { regler(false, false); });
})();
(function () {
  var CLE = 'fony.cookies.v1', DUREE = 183 * 24 * 3600 * 1000;
  var bandeau = document.querySelector('[data-consentement]');
  var pixel = (bandeau && bandeau.getAttribute('data-pixel')) || '';
  var ga4 = (bandeau && bandeau.getAttribute('data-ga4')) || '';
  var balise = (bandeau && bandeau.getAttribute('data-gtm')) || '';
  var version = bandeau && bandeau.getAttribute('data-version');
  var ads = !!(ga4 && pixel && bandeau.getAttribute('data-google-ads') !== null);
  var production = ['fony.be', 'www.fony.be'].indexOf(location.hostname) > -1;
  var FINALITES = [];
  if (ga4) FINALITES.push('stats');
  if (pixel) FINALITES.push('pub');
  var COOKIES = { pub: /^_fb[pc]$/, stats: /^_ga(_|$)/ };
  if (ads) COOKIES = { pub: /^_fb[pc]$|^_(gcl|gac)_/, stats: /^_ga(_|$)|^_(gcl|gac)_/ };
  var choixPage = null;
  function brut() { return JSON.parse(localStorage.getItem(CLE) || 'null'); }
  function valable(c) {
    if (!c || Date.now() - c.le >= DUREE) return false;
    if (c.choix === 'refuse') return true;
    return (c.choix === 'accepte' || c.choix === 'partiel') && (c.pixel || '') === pixel && (c.ga4 || '') === ga4 && (c.balise || '') === balise && c.version === version;
  }
  function lire() {
    if (choixPage) return choixPage;
    try { var c = brut(); return valable(c) ? c : null; } catch (e) { return null; }
  }
  function lireStocke() {
    try { var c = brut(); return valable(c) ? c : null; } catch (e) { return 'illisible'; }
  }
  function permis(c, f) {
    if (!c || c === 'illisible' || FINALITES.indexOf(f) < 0) return false;
    return c.choix === 'accepte' || (c.choix === 'partiel' && c[f] === true);
  }
  function accordBrut(f) {
    try {
      var c = brut();
      return c && Date.now() - c.le < DUREE && (c.choix === 'accepte' || (c.choix === 'partiel' && c[f] === true)) ? 'accepte' : 'autre';
    } catch (e) { return 'illisible'; }
  }
  function dateChoix() { try { return (brut() || {}).le || 0; } catch (e) { return 0; } }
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
      if (FINALITES.some(function (f) { return !c[f]; })) choixPage = { choix: 'refuse', le: c.le };
      return null;
    }
  }
  function echeance() {
    try { var c = brut(); return c ? c.le + DUREE : 0; } catch (e) { return 0; }
  }
  var actif = { pub: false, stats: false };
  var minuterie = null;
  function planifier() {
    clearTimeout(minuterie);
    minuterie = setTimeout(function () { aligner(); }, Math.min(Math.max(echeance() - Date.now(), 0) + 1000, 2147483647));
  }
  var sdk = false, initie = false;
  function chargerPub() {
    if (production && sdk) {
      window.fbq('consent', 'grant');
      if (!initie) { window.fbq('set', 'autoConfig', false, pixel); window.fbq('init', pixel); initie = true; }
      fonyMeta('PageView');
      return;
    }
    if (!production) { fonyMeta('PageView'); return; }
    sdk = true;
    var n = window.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); };
    if (!window._fbq) window._fbq = n;
    n.push = n; n.loaded = true; n.version = '2.0'; n.queue = [];
    var s = document.createElement('script');
    s.async = true; s.src = 'https://connect.facebook.net/en_US/fbevents.js';
    document.head.appendChild(s);
    window.fbq('set', 'autoConfig', false, pixel);
    window.fbq('init', pixel);
    initie = true;
    fonyMeta('PageView');
  }
  function arreterPub() {
    if (window.fbq) try {
      if (!window.fbq.callMethod && window.fbq.queue) { window.fbq.queue.length = 0; initie = false; }
      window.fbq('consent', 'revoke');
    } catch (e) {}
  }
  var fonyMeta = window.fonyMeta = function (evenement, details) {
    if (!actif.pub) return;
    if (!permis(lire(), 'pub')) { aligner(); return; }
    if (production && window.fbq) window.fbq('track', evenement, details || {});
    else { fonyMeta.journal.push([evenement, details || {}]); if (window.console) console.info('[pixel Meta, aperçu] ' + evenement, details || {}); }
  };
  fonyMeta.journal = [];
  fonyMeta.accepte = function () { return actif.pub && permis(lire(), 'pub'); };
  var gtagDemande = false;
  var REGLAGES_GA = { allow_google_signals: false, allow_ad_personalization_signals: false, cookie_expires: 183 * 24 * 3600 };
  var CLICS = /^(gclid|gclsrc|dclid|gbraid|wbraid|gad_source|gad_campaignid|srsltid|_gl|fbclid|ttclid|msclkid|epik)$/i;
  function sansClic(adresse) {
    return adresse.replace(/\?[^#]*/, function (q) {
      var gardes = q.slice(1).split('&').filter(function (m) { return !CLICS.test(m.split('=')[0]); });
      return gardes.length ? '?' + gardes.join('&') : '';
    });
  }
  var pubGoogle = false;
  var nettoyes = {};
  function adressesGoogle(completes) {
    var champs = { page_location: location.href, page_referrer: document.referrer }, regler = {}, utile = false;
    for (var k in champs) {
      var net = sansClic(champs[k]);
      if (!completes && net !== champs[k]) { regler[k] = net; nettoyes[k] = utile = true; }
      else if (completes && nettoyes[k]) { regler[k] = champs[k]; nettoyes[k] = false; utile = true; }
    }
    if (utile) window.gtag('set', regler);
  }
  function reglerPubGoogle(oui) {
    if (!ads || !gtagDemande || oui === pubGoogle) return;
    pubGoogle = oui;
    adressesGoogle(oui);
    var v = oui ? 'granted' : 'denied';
    window.gtag('consent', 'update', { ad_storage: v, ad_user_data: v });
  }
  function chargerStats() {
    if (!production) { fonyStats('page_view'); return; }
    if (gtagDemande) {
      window['ga-disable-' + ga4] = false;
      reglerPubGoogle(permis(lire(), 'pub'));
      window.gtag('consent', 'update', { analytics_storage: 'granted' });
      window.gtag('event', 'page_view');
      return;
    }
    gtagDemande = true;
    window['ga-disable-' + ga4] = false;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    pubGoogle = ads && permis(lire(), 'pub');
    if (balise) {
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
  var fonyStats = window.fonyStats = function (evenement, details) {
    if (!actif.stats) return;
    if (!permis(lire(), 'stats')) { aligner(); return; }
    if (production && window.gtag) {
      if (evenement === 'page_view') { window.gtag('event', evenement); return; }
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
    try { localStorage.removeItem(CLE); } catch (e) {}
    effacerCookies('pub'); effacerCookies('stats');
    return;
  }
  function effacerCookies(f) {
    if (!production) return;
    try {
      document.cookie.split(';').forEach(function (morceau) {
        var nom = morceau.split('=')[0].trim();
        if (!COOKIES[f].test(nom)) return;
        ['', location.hostname, '.fony.be'].forEach(function (d) {
          document.cookie = nom + '=; Max-Age=0; path=/' + (d ? '; domain=' + d : '');
        });
      });
    } catch (e) {}
  }
  var saisie = false;
  ['input', 'change', 'click'].forEach(function (t) {
    document.addEventListener(t, function (e) {
      if (e.isTrusted && e.target.closest && e.target.closest(t === 'click' ? '[data-quiz] button' : '[data-formulaire]')) saisie = true;
    }, true);
  });
  var recharge = false;
  function retirer(f, explicite) {
    reglerPubGoogle(false);
    if (explicite || accordBrut(f) !== 'accepte') effacerCookies(f);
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
    if (nonEcarte) { avertir(); return; }
    if (!saisie && !recharge) { recharge = true; location.reload(); }
  }
  var averti = false;
  function avertir() {
    var p = bandeau.querySelector('[data-consentement-avertissement]');
    if (!p || averti) return;
    averti = true; p.hidden = false; bandeau.hidden = false; gerer = true;
    var f = bandeau.querySelector('[data-consentement-fermer]');
    if (f) f.focus();
  }
  var avantOuverture = null, gerer = false;
  function reserver() {
    var r = document.documentElement;
    if (bandeau.hidden) { r.classList.remove('avec-consentement'); return; }
    r.style.setProperty('--consentement-h', bandeau.offsetHeight + 'px');
    r.classList.add('avec-consentement');
  }
  if (window.MutationObserver) new MutationObserver(reserver).observe(bandeau, { attributes: true, attributeFilter: ['hidden'] });
  if (window.ResizeObserver) new ResizeObserver(function () { if (!bandeau.hidden) reserver(); }).observe(bandeau);
  addEventListener('resize', function () { if (!bandeau.hidden) reserver(); });
  function premiereFois() {
    try {
      var cle = 'fony.cookies.vu.' + pixel + '.' + ga4 + '.' + balise + '.' + version;
      if (sessionStorage.getItem(cle)) return false;
      sessionStorage.setItem(cle, '1');
    } catch (e) {}
    return true;
  }
  var details = bandeau.querySelector('[data-consentement-details]');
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
    bandeau.classList.toggle('consentement--details', detaillee);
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
      var autreCommande = Array.prototype.some.call(
        dialogue.querySelectorAll('button, a[href], input, select, textarea, [tabindex]'),
        function (el) {
          return el !== secours && !bandeau.contains(el) && !el.disabled &&
            el.tabIndex >= 0 && el.getClientRects().length > 0;
        });
      if (autreCommande && retourDialogue && dialogue.contains(retourDialogue) && retourDialogue.focus) {
        retourDialogue.focus({ preventScroll: true });
      }
      if (secours && (!autreCommande || document.activeElement === dialogue ||
          !dialogue.contains(document.activeElement) || bandeau.contains(document.activeElement))) {
        secours.focus({ preventScroll: true });
      }
    } else if (avantOuverture && avantOuverture.focus && document.contains(avantOuverture)) avantOuverture.focus({ preventScroll: true });
    retourDialogue = avantOuverture = null;
  }
  function choisir(choix) {
    var garde = ecrire(choix);
    if (!garde && choixPage && canal) try { canal.postMessage({ choix: 'refuse', le: Date.now() }); } catch (e) {}
    cacher();
    if (!garde && !choixPage) return;
    appliquer(garde || choixPage, true);
  }
  function appliquer(c, explicite) {
    FINALITES.forEach(function (f) { if (!permis(c, f)) retirer(f, explicite); });
    if (recharge) return;
    FINALITES.forEach(function (f) { if (permis(c, f)) charger(f); });
    if (actif.stats) reglerPubGoogle(permis(c, 'pub'));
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
  if (fermer) fermer.addEventListener('click', function () { cacher(); });
  Array.prototype.forEach.call(document.querySelectorAll('[data-consentement-gerer]'), function (a) {
    a.addEventListener('click', function (e) {
      e.preventDefault();
      montrer();
      gerer = true;
      bandeau.querySelector('[data-consentement-choix]').focus();
    });
  });
  function aligner() {
    var c = lire();
    appliquer(c, !!c);
    if (c) { if (!gerer) bandeau.hidden = true; }
    else if (bandeau.hidden && !recharge && premiereFois()) montrer();
  }
  var canal = null;
  try { canal = new BroadcastChannel('fony-cookies'); } catch (e) {}
  if (canal) canal.onmessage = function (e) {
    if (!e.data || e.data.choix !== 'refuse' || dateChoix() > e.data.le) return;
    choixPage = { choix: 'refuse', le: e.data.le };
    gerer = false;
    if (!bandeau.hidden && !averti) bandeau.hidden = true;
    FINALITES.forEach(function (f) { retirer(f, true); });
  };
  addEventListener('storage', function (e) { if (e.key === CLE || e.key === null) { choixPage = null; gerer = false; aligner(); } });
  var visibleAvantDepart = false;
  addEventListener('pagehide', function () { visibleAvantDepart = !bandeau.hidden; });
  addEventListener('pageshow', function (e) {
    if (!e.persisted) return;
    if (visibleAvantDepart && !bandeau.hidden && !gerer && !averti && !lire()) bandeau.hidden = true;
    var avant = { pub: actif.pub, stats: actif.stats };
    aligner();
    if (avant.pub && actif.pub) fonyMeta('PageView');
    if (avant.stats && actif.stats) fonyStats('page_view');
  });
  document.addEventListener('visibilitychange', function () { if (!document.hidden) aligner(); });
  function clic(e) {
    if (e.type === 'auxclick' && e.button !== 1) return;
    if (e.defaultPrevented) return;
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a) return;
    var h = a.getAttribute('href');
    var ou = a.getAttribute('data-goatcounter-click') || '';
    if (/^tel:/.test(h)) { fonyMeta('Contact', { content_name: 'Appeler' }); fonyStats('contact_appel'); }
    else if (/^https:\/\/wa\.me\/\d/.test(h)) { fonyMeta('Contact', { content_name: 'WhatsApp' }); fonyStats('contact_whatsapp'); }
    else if (/^itineraire/.test(ou) || /^https:\/\/www\.google\.[a-z.]+\/maps\/(dir|search)\//.test(h)) fonyStats('itineraire');
  }
  document.addEventListener('click', clic);
  document.addEventListener('auxclick', clic);
  var depart = lire();
  FINALITES.forEach(function (f) {
    if (permis(depart, f)) charger(f);
    else effacerCookies(f);
  });
  if (!depart && premiereFois()) montrer();
})();
(function () {
  if (!('IntersectionObserver' in window)) return;
  try { if (matchMedia('(prefers-reduced-motion: reduce)').matches) return; } catch (e) {}
  var blocs = document.querySelectorAll('main .tete-section, main .tuile, main .point, main .fabricant-logo, main .echantillon,'
    + ' main .assemblage-carte, main .visite-carte, main .visite-texte, main .echantillons-texte, main .moment, main .etape'
    + ', main.ambiance-salon .defile-tete, main.ambiance-salon .immersion-texte, main.ambiance-salon .position');
  if (!blocs.length) return;
  function fini(e) { if (e.target === this) { this.classList.remove('vient'); this.removeEventListener('animationend', fini); } }
  var o = new IntersectionObserver(function (es) {
    var h = window.innerHeight;
    es.forEach(function (e) {
      if (!e.target._suivi) {
        if (!(e.boundingClientRect.top > h)) { o.unobserve(e.target); return; }
        e.target._suivi = true;
      }
      if (!e.isIntersecting) return;
      o.unobserve(e.target);
      if (e.boundingClientRect.top < h - 32) return;
      e.target.addEventListener('animationend', fini);
      e.target.classList.add('vient');
    });
  }, { rootMargin: '0px 0px 24px 0px' });
  Array.prototype.forEach.call(blocs, function (b) { o.observe(b); });
})();
(function () {
  var P = document.getElementById('promo'), M = document.getElementById('fenetre');
  if (!P && !M) return;
  function txt(el, s) { if (el) el.textContent = s || ''; }
  function cle(s) { return s.trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, ''); }
  function oui(v) { return ['oui', 'o', 'yes', 'true', '1'].indexOf(cle(v || 'non')) >= 0; }
  function lien(v) {
    v = (v || '').trim(); if (!v) return '';
    if (/^https:\/\//i.test(v)) return v;
    if (/^[a-z0-9][a-z0-9._\/#?=&-]*$/i.test(v) && v.indexOf(':') < 0 && v.indexOf('//') < 0) return v.replace(/\.html(?=$|#)/, '');
    return '';
  }
  function fenetre() {
    if (!M || M.hidden) return;
    var repos = parseInt(M.dataset.repos || '7', 10), delai = parseInt(M.dataset.delai || '25', 10) * 1000, vu = 0, pret = false, moitie = false, rendre = null;
    try { vu = parseInt(localStorage.getItem('fony-pop') || '0', 10) || 0; } catch (e) {}
    if (Date.now() - vu < repos * 86400000) return;
    function ouvrir() {
      if (!pret || !moitie || M.classList.contains('ouverte')) return;
      rendre = document.activeElement; M.classList.add('ouverte');
      var b = M.querySelector('.fenetre-fermer'); if (b) b.focus();
      try { localStorage.setItem('fony-pop', String(Date.now())); } catch (e) {}
    }
    function fermer() { M.classList.remove('ouverte'); M.hidden = true; if (rendre && rendre.focus) rendre.focus(); }
    setTimeout(function () { pret = true; ouvrir(); }, delai);
    function lu() {
      var h = document.documentElement;
      if ((h.scrollTop + window.innerHeight) / h.scrollHeight > 0.5) { moitie = true; ouvrir(); window.removeEventListener('scroll', lu); }
    }
    window.addEventListener('scroll', lu, { passive: true });
    if ('ResizeObserver' in window) { var r = new ResizeObserver(function () { r.disconnect(); lu(); }); r.observe(document.documentElement); } else lu();
    M.addEventListener('click', function (e) { if (e.target.closest('[data-fermer]')) fermer(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && M.classList.contains('ouverte')) fermer(); });
    M.addEventListener('keydown', function (e) {
      if (e.key !== 'Tab') return;
      var f = M.querySelectorAll('button,a[href]'); if (!f.length) return;
      var p = f[0], d = f[f.length - 1];
      if (e.shiftKey && document.activeElement === p) { d.focus(); e.preventDefault(); }
      else if (!e.shiftKey && document.activeElement === d) { p.focus(); e.preventDefault(); }
    });
  }
  fetch('campagne.txt', { cache: 'no-cache' }).then(function (r) { return r.ok ? r.text() : null; }).then(function (t) {
    if (!t) return;
    var c = {};
    t.split('\n').forEach(function (l) {
      l = l.trim(); if (!l || l.charAt(0) === '#') return;
      var i = l.indexOf(':'); if (i < 0) return;
      c[cle(l.slice(0, i))] = l.slice(i + 1).trim();
    });
    var fini = false;
    if (c.fin) {
      var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(c.fin), d = m ? new Date(+m[1], +m[2] - 1, +m[3]) : null;
      if (!d || isNaN(d) || d.getMonth() !== +m[2] - 1 || d.getDate() !== +m[3]) fini = true;
      else if (d < new Date(new Date().toDateString())) fini = true;
    }
    if (P) {
      var on = !fini && oui(c.bandeau_actif);
      if (on) {
        txt(P.querySelector('.long'), c.bandeau_texte);
        txt(P.querySelector('.court'), c.bandeau_texte_court || c.bandeau_texte);
        var a = P.querySelector('a');
        if (a) { a.textContent = c.bandeau_libelle || "Voir l'offre"; var lb = lien(c.bandeau_lien); if (lb) a.setAttribute('href', lb); }
      }
      P.hidden = !on;
    }
    if (M) {
      var onm = !fini && oui(c.popup_actif);
      if (onm) {
        txt(M.querySelector('.titre-carte'), c.popup_titre);
        txt(M.querySelector('.texte'), c.popup_texte);
        var b = M.querySelector('.fenetre-boite a');
        if (b) { b.textContent = c.popup_bouton || 'En savoir plus'; var lp = lien(c.popup_lien); if (lp) b.setAttribute('href', lp); }
        if (c.popup_delai) M.dataset.delai = c.popup_delai;
        if (c.popup_repos) M.dataset.repos = c.popup_repos;
      }
      M.hidden = !onm;
    }
  }).catch(function () {}).then(fenetre);
})();
(function () {
  var h = document.documentElement;
  document.addEventListener('keydown', function (e) { if (!e.metaKey && !e.ctrlKey && !e.altKey) h.classList.add('au-clavier'); }, true);
  document.addEventListener('pointerdown', function () { h.classList.remove('au-clavier'); }, true);
})();
(function () {
  var b = document.querySelector('[data-s2-bandeau]'); if (!b) return;
  var etroit = window.matchMedia('(max-width:960px)');
  var saisie = false, vu = null, attente = false, gene = null;
  var enZoom = false;
  function ouvertureGenee() {
    if (gene !== null) return gene;
    gene = false;
    var H = window.innerHeight, rb = b.getBoundingClientRect(), hautBarre = H - b.offsetHeight;
    if (!b.offsetHeight) return gene;
    var zones = [{ g: rb.left, d: rb.right, h: hautBarre - 4 }];
    Array.prototype.forEach.call(b.querySelectorAll('.s2-bandeau-rond,.s2-bandeau-medaillon'), function (m) {
      if (m.closest('a[hidden]')) return;
      var rr = m.getBoundingClientRect(); zones.push({ g: rr.left - 9, d: rr.right + 9, h: hautBarre + (rr.top - rb.top) - 9 });
    });
    var zone = document.querySelector('main .ouverture') || document.querySelector('.ouverture');
    if (!zone) return gene;
    var l = zone.querySelectorAll('h1,a[href],button,summary,input,select,textarea,[role="button"]');
    for (var i = 0; i < l.length && !gene; i++) {
      var e = l[i], r = e.getBoundingClientRect();
      if (r.width < 2 || r.height < 2 || r.top >= H || r.bottom <= 0) continue;
      if (r.top >= hautBarre - 2) continue;
      if (e.tagName !== 'H1' && (r.height > 96 || e.querySelector('img,picture,video'))) continue;
      if (e.closest('.s2-bandeau,.consentement,dialog,[hidden]')) continue;
      if (e.checkVisibility ? !e.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true }) : invisible(e, zone)) continue;
      for (var k = 0; k < zones.length && !gene; k++) { var z = zones[k]; if (r.bottom > z.h && r.right > z.g && r.left < z.d) gene = true; }
    }
    return gene;
  }
  function invisible(e, limite) {
    var s = getComputedStyle(e);
    if (s.visibility === 'hidden' || s.visibility === 'collapse') return true;
    for (var n = e; n && n.nodeType === 1; n = n.parentElement) {
      s = getComputedStyle(n);
      if (s.display === 'none' || parseFloat(s.opacity) === 0) return true;
      if (n === limite) break;
    }
    return false;
  }
  function remesurer() { gene = null; demander(); }
  b.hidden = false; b.classList.add('s2-pret');
  var consentement = document.querySelector('[data-consentement]');
  function etat() {
    attente = false;
    var y = Math.max(0, window.scrollY), vv = window.visualViewport;
    if (vv && Math.abs(vv.scale - 1) > .01) { enZoom = true; return; }
    if (enZoom) { enZoom = false; gene = null; }
    var clavier = saisie || !!(vv && vv.scale <= 1.01 && vv.height < window.innerHeight * .72);
    var montrer = etroit.matches && !clavier;
    if (consentement && !consentement.hidden) montrer = false;
    if (montrer && y < 24 && ouvertureGenee()) montrer = false;
    if (montrer !== vu) { vu = montrer; document.documentElement.classList.toggle('bandeau-monte', montrer); }
    b.classList.toggle('s2-visible', montrer);
  }
  function demander() { if (!attente) { attente = true; requestAnimationFrame(etat); } }
  window.addEventListener('scroll', demander, { passive: true });
  window.addEventListener('resize', remesurer); window.addEventListener('load', remesurer);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(remesurer);
  if (window.ResizeObserver) new ResizeObserver(function () { if (window.scrollY < 24) remesurer(); }).observe(document.querySelector('main') || document.body);
  document.addEventListener('focusin', function (e) { saisie = /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) && e.target.type !== 'checkbox' && e.target.type !== 'radio'; demander(); });
  document.addEventListener('focusout', function () { saisie = false; demander(); });
  if (window.visualViewport) visualViewport.addEventListener('resize', demander);
  if (consentement && window.MutationObserver) new MutationObserver(remesurer).observe(consentement, { attributes: true, attributeFilter: ['hidden'] });
  etat();
})();
(function () {
  var b = document.querySelector('[data-s2-bandeau]'), coeur = document.querySelector('.entete-selection');
  if (!b && !coeur) return;
  var D = b ? b.dataset : {};
  var ICONES = {
    aller: '<path d="M5 19 19 5M5 5h14v14"/>', droite: '<path d="M3 12h17M13 5l7 7-7 7"/>', croix: '<path d="M5 5l14 14M19 5 5 19"/>',
    message: '<path d="M3 21l1.35-4.64A9 9 0 1 1 8 20.07Z"/><path d="M9 9.2c0 3.2 2.6 5.8 5.8 5.8"/>'
  };
  function icone(n) { return '<svg viewBox="0 0 24 24" aria-hidden="true">' + ICONES[n] + '</svg>'; }
  function echapper(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function S() { var s = window.selectionFony; return s && typeof s.compter === 'function' ? s : null; }
  function nombre() { var s = S(); try { return s ? Math.max(0, +s.compter() || 0) : 0; } catch (e) { return 0; } }
  function pieces(n) { return n + (n > 1 ? ' pièces' : ' pièce'); }
  function wa(texte) { return (D.wa || 'https://wa.me/3264460772') + (texte ? '?text=' + encodeURIComponent(texte) : ''); }
  function compter(nom, titre) { try { if (window.goatcounter && goatcounter.count) goatcounter.count({ path: nom, title: titre || 'WhatsApp (panneau)', event: true }); } catch (e) {} }
  var lienWa = b && b.querySelector('.s2-bandeau-wa');
  function messagePage() { try { return lienWa ? new URL(lienWa.href).searchParams.get('text') || '' : ''; } catch (e) { return ''; } }
  function contexte() {
    var c = D.contexte || 'autre', chemin = location.pathname.replace(/\/index(\.html)?$/, '/');
    if (c === 'accueil' && chemin !== '/') c = 'autre';
    return c;
  }
  function titrePage() {
    var h = document.querySelector('main h1'), t = h ? h.textContent.replace(/\s+/g, ' ').trim() : '';
    return t && t.length <= 40 ? t : '';
  }
  function modele() {
    var r = document.querySelector('[data-modele-id]:not([data-s2-bandeau])') || b;
    if (!r || !r.dataset.modeleId) return null;
    return { id: r.dataset.modeleId, nom: r.dataset.modeleNom || '', type: r.dataset.modeleType || 'modèle' };
  }
  function cePronom(type) {
    var f = { table: 'Cette table', chaise: 'Cette chaise' }[type];
    return f || (type && type !== 'modèle' ? 'Ce ' + type : 'Ce modèle');
  }
  function mouvement() { return !matchMedia('(prefers-reduced-motion: reduce)').matches && !document.documentElement.classList.contains('au-clavier'); }
  var vuCoeur = null, geste = 0;
  document.addEventListener('pointerdown', function () { geste = Date.now(); }, true);
  function majCoeur() {
    if (!coeur) return;
    var s = S(); coeur.hidden = !s; if (!s) return;
    var n = nombre(), b2 = coeur.querySelector('.entete-selection-nombre');
    if (b2) { b2.hidden = !n; b2.textContent = n; }
    if (b2 && vuCoeur !== null && n > vuCoeur && Date.now() - geste < 1500 && mouvement() && b2.animate) b2.animate([{ transform: 'scale(.7)', opacity: .35 }, { transform: 'none', opacity: 1 }], { duration: 260, easing: 'cubic-bezier(.23,1,.32,1)' });
    vuCoeur = n;
    coeur.setAttribute('aria-label', 'Ma sélection, ' + pieces(n));
  }
  document.addEventListener('fony:selection', majCoeur);
  window.addEventListener('load', majCoeur);
  majCoeur();
  var d = null, origine = null, defilement = '';
  function panneau() {
    if (d) return d;
    if (typeof HTMLDialogElement !== 'function') return null;
    d = document.createElement('dialog'); d.className = 'hab-panneau'; d.setAttribute('aria-labelledby', 'hab-titre');
    document.body.appendChild(d);
    d.addEventListener('cancel', function (e) { e.preventDefault(); fermer(); });
    d.addEventListener('click', function (e) {
      var r = d.getBoundingClientRect();
      if (e.target.closest('[data-fermer]') || (e.target === d && (e.clientY < r.top || e.clientY > r.bottom || e.clientX < r.left || e.clientX > r.right))) { fermer(); return; }
      var rdv = e.target.closest('a[data-rendez-vous]');
      if (rdv) compter('rendez-vous-panneau', 'Rendez-vous (panneau)');
      if (rdv && !e.defaultPrevented && !e.button && !e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey &&
          rdv.origin === location.origin && rdv.pathname === location.pathname && rdv.search === location.search &&
          rdv.hash === '#visite') fermer();
      var a = e.target.closest('[data-action]'); if (!a) return;
      var f = a.getAttribute('data-action');
      if (f === 'autre') {
        aReprendre = [a.getAttribute('data-id'), ''];
        if (!S().ajouter(aReprendre[0])) aReprendre = null;
      }
    });
    d.addEventListener('click', function (e) { var a = e.target.closest('a[href^="https://wa.me"]'); if (a) { compter(a.getAttribute('data-compte') || 'whatsapp-panneau'); setTimeout(fermer, 0); } });
    return d;
  }
  function fermer() {
    if (!d || !d.open) return;
    var retour = origine;
    origine = null;
    document.documentElement.style.overflow = defilement;
    d.close();
    if (retour && retour.isConnected && retour.focus) retour.focus({ preventScroll: true });
  }
  function montrer(surtitre, titre, corps) {
    var p = panneau(); if (!p) return false;
    if (!p.open) origine = document.activeElement;
    p.innerHTML = '<div class="hab-tete"><p class="hab-surtitre">' + echapper(surtitre) + '</p><button type="button" class="hab-fermer" data-fermer aria-label="Fermer">' + icone('croix') + '</button></div>'
      + '<h2 id="hab-titre">' + echapper(titre) + '</h2>' + corps;
    if (!p.open) {
      var menu = document.querySelector('.entete.menu-ouvert .menu-bouton');
      if (menu) menu.click();
      defilement = document.documentElement.style.overflow;
      p.showModal();
      document.documentElement.style.overflow = 'hidden';
    }
    var f = p.querySelector('.hab-fermer'); if (f) f.focus({ preventScroll: true });
    p.scrollTop = 0;
    return true;
  }
  function choixWa(libelle, texte, compte) {
    return '<a class="hab-choix" href="' + echapper(wa(texte)) + '" target="_blank" rel="noopener" data-compte="' + compte + '">' + echapper(libelle)
      + '<span class="visuellement-cache"> (WhatsApp, nouvel onglet)</span>' + icone('aller') + '</a>';
  }
  function ouvrirWhatsapp() {
    var c = contexte(), n = nombre(), page = messagePage(), titre = 'Comment vous aider ?', corps = '';
    var visite = D.waVisite || 'Bonjour, j’aimerais préparer ma visite au magasin.', question = D.waQuestion || page;
    if (c === 'fiche') {
      var m = modele(), s = S(), autres = s && n > 0 && !(n === 1 && m && s.contient && s.contient(m.id));
      if (!autres) return false;
      titre = 'Votre question concerne…';
      corps = choixWa(cePronom(m && m.type) + (m && m.nom ? ' · ' + m.nom : ''), page, 'whatsapp-panneau');
    } else if (c === 'piece' || c === 'espace') {
      titre = titrePage() || titre;
      corps = choixWa('Être conseillé pour cette pièce', page, 'whatsapp-panneau') + choixWa('Préparer ma visite', visite, 'whatsapp-panneau');
    } else {
      corps = choixWa('Préparer ma visite', visite, 'whatsapp-panneau') + choixWa('Poser une question', c === 'accueil' ? question : page, 'whatsapp-panneau');
    }
    corps += '<a class="hab-choix" data-rendez-vous href="' + echapper(adresseProjet()) + '">Préparer un rendez-vous' + icone('aller') + '</a>';
    var ok = montrer('WhatsApp', titre, corps);
    if (ok && S()) {
      d.insertAdjacentHTML('beforeend', '<div data-groupe></div>');
      lireGroupe(d.querySelector('[data-groupe]'), false);
    }
    return ok;
  }
  function adresseProjet() {
    return D.projet || '/magasin-contact#visite';
  }
  function demanderSelection() {
    var ev; try { ev = new Event('fony:ouvrir-selection', { cancelable: true }); } catch (e) { return ouvrirSelection(); }
    if (document.querySelector('dialog#devis')) {
      var menu = document.querySelector('.entete.menu-ouvert .menu-bouton');
      if (menu) { menu.click(); if (coeur) coeur.focus({ preventScroll: true }); }
      if (d && d.open) fermer();
    }
    if (!document.dispatchEvent(ev)) { if (d && d.open) fermer(); return false; }
    return ouvrirSelection();
  }
  function ouvrirSelection() {
    if (!S() || !montrer('FONY Meubles', 'Ma sélection', '<div data-groupe data-selection></div>')) return false;
    lireGroupe(d.querySelector('[data-groupe]'), true);
    return true;
  }
  function reprendreGroupe(zone) {
    var focus = zone.contains(document.activeElement) ? document.activeElement : null;
    var position = focus ? Array.from(zone.querySelectorAll('[data-ligne]')).indexOf(focus) : -1;
    var nouvelle = zone.cloneNode(false);
    zone.replaceWith(nouvelle);
    lireGroupe(nouvelle, nouvelle.hasAttribute('data-selection')).then(function () {
      if (!focus || !d.open || !d.contains(nouvelle) || (document.activeElement !== document.body && document.activeElement !== d)) return;
      var boutons = nouvelle.querySelectorAll('[data-ligne]');
      var suivant = boutons[Math.min(position, boutons.length - 1)] || nouvelle.querySelector('[data-reessayer], [data-compte]') || d.querySelector('[data-fermer]');
      suivant.focus({preventScroll:true});
    });
  }
  function ici(url) {
    try {
      var u = new URL(url, location.href);
      if (/^(www\.)?fony\.be$/.test(u.hostname) && u.hostname !== location.hostname && /^https?:$/.test(location.protocol)) return u.pathname + u.search + u.hash;
      return u.href;
    } catch (e) { return url; }
  }
  async function lireGroupe(zone, detail) {
    var s = S(), etat, enErreur = false;
    var tel = s.telephone ? '<a class="hab-choix" href="tel:' + echapper(s.telephone.international) + '">' + echapper(s.telephone.affiche) + '</a>' : '';
    var contacts = (detail ? '<a class="hab-choix" href="' + echapper(adresseProjet()) + '">Préparer un rendez-vous</a>' : '') + tel;
    var actif = function () { return d.open && d.contains(zone); };
    function courant() {
      if (!actif() || enErreur) return false;
      if (s.estCourant(etat)) return true;
      reprendreGroupe(zone);
      return false;
    }
    function probleme(texte) {
      if (!actif()) return;
      enErreur = true;
      var pied = zone.querySelector('[data-demande]') || zone;
      pied.innerHTML = '<p class="hab-phrase" role="status">' + echapper(texte) + '</p>'
        + '<button type="button" class="hab-choix" data-reessayer>Réessayer</button>'
        + '<a class="hab-choix" href="/catalogue#ma-selection">Revoir ma sélection</a>'
        + contacts;
      pied.querySelector('[data-reessayer]').onclick = function () { reprendreGroupe(zone); };
    }
    zone.innerHTML = detail ? '<p class="hab-phrase" role="status">Chargement de votre sélection…</p>' + contacts : '';
    try {
      etat = s.lire();
      var lignes = await s.analyser(etat);
      if (!courant()) return;
      if (!lignes.length) {
        zone.innerHTML = detail ? '<p class="hab-phrase">Votre sélection est vide. Les meubles du Catalogue s’y ajoutent depuis leur fiche.</p>'
          + (D.piece ? '<a class="hab-long" href="' + echapper(D.piece) + '">Reprendre la visite : ' + echapper(D.pieceNom) + icone('droite') + '</a>'
            : '<a class="hab-long" href="' + echapper(D.salons || 'salon') + '">Découvrir les salons' + icone('droite') + '</a>')
          + '<a class="hab-choix" href="/catalogue">Voir le Catalogue</a>' + contacts : '';
        return;
      }
      var html = detail ? lignes.map(function (ligne, i) {
        var x = ligne.fiche, version = [x.version, ligne.dimensions && !(x.version || '').includes(ligne.dimensions) && ligne.dimensions].filter(Boolean).join(' · ');
        var precision = x.id === 'perfecta-vienna' && ligne.dimensions ? ligne.dimensions.split(',')[0] : version;
        var nom = echapper(x.nom), libelle = echapper([x.nom, precision, ligne.erreur].filter(Boolean).join(' '));
        var contenu = ligne.erreur ? '<span>' + nom + ' · ' + echapper(ligne.erreur) + '</span>'
          : '<a href="' + echapper(ici(x.url)) + '">' + nom + '<small>' + echapper([x.marque, version, x.quantite > 1 && x.quantite + ' ×'].filter(Boolean).join(' · ')) + '</small></a>';
        var retrait = ligne.retirer ? '<button type="button" data-action="retirer" data-ligne="' + i + '" aria-label="Retirer ' + libelle + '">' + icone('croix') + '</button>' : '';
        var rendu = '<div class="hab-ligne">' + (x.photo ? '<img src="' + echapper(x.photo) + '" alt="" width="70" height="58" loading="lazy">' : '') + contenu + retrait + '</div>';
        if (!x.choix || ligne.erreur) return rendu;
        var attente = lignes.some(function (l) { return l.fiche.id === x.id && !l.fiche.cle; });
        return rendu + '<label class="hab-preciser"><span>Choisir le meuble</span><select data-preciser="' + echapper(x.id) + '" data-depuis="' + echapper(x.cle || '') + '"><option value="">' + echapper(x.cle ? 'Meuble à préciser' : x.version) + '</option>'
          + x.choix.map(function (c) { return '<option value="' + echapper(c.cle) + '"' + (c.cle === x.cle ? ' selected' : '') + '>' + echapper(c.libelle) + '</option>'; }).join('') + '</select></label>'
          + (!attente && !lignes.slice(i + 1).some(function (l) { return l.fiche.id === x.id; })
            ? '<button type="button" class="hab-autre" data-action="autre" data-id="' + echapper(x.id) + '">Ajouter un autre meuble ' + nom + '</button>' : '');
      }).join('') : '';
      zone.innerHTML = html + '<div data-demande>' + (detail ? contacts : '') + '</div>';
      for (const bouton of zone.querySelectorAll('[data-ligne]')) {
        const ligne = lignes[Number(bouton.dataset.ligne)];
        bouton.onclick = function () {
          if (!actif()) return;
          if (!ligne.retirer()) {
            probleme('Cette ligne a changé. Vérifiez votre sélection avant de la retirer.');
            zone.querySelector('[data-reessayer]').focus();
          }
        };
      }
      if (aReprendre && detail) {
        var champs = Array.from(zone.querySelectorAll('[data-preciser]')).filter(c => c.dataset.preciser === aReprendre[0]);
        var champ = champs.find(c => c.dataset.depuis === aReprendre[1]) || champs[0];
        aReprendre = null;
        if (champ) champ.focus({preventScroll:true});
      }
      if (lignes.some(l => l.erreur)) { probleme('Vérifiez les choix signalés dans votre sélection.'); return; }
      var texte = await s.brouillon(lignes);
      if (!courant()) return;
      var url = s.lienWhatsApp(texte);
      if (!url || !texte.trim()) throw new Error();
      var action = zone.querySelector('[data-demande]'), copie = !new URL(url).searchParams.has('text');
      var titre = detail ? 'Écrire sur WhatsApp' : 'Ma sélection (' + nombre() + ')';
      action.innerHTML = (detail ? '<a class="hab-choix" data-selection-rdv href="/magasin-contact?selection=1#visite">Préparer un rendez-vous avec ma sélection' + icone('aller') + '</a>' : '')
        + (copie ? '<label>Copiez le message complet avant d’ouvrir WhatsApp.<textarea readonly></textarea></label>' : '')
        + '<a class="' + (detail ? 'hab-long' : 'hab-choix') + '" target="_blank" rel="noopener" data-compte="whatsapp-ma-selection">'
        + icone('message') + echapper(copie ? 'Ouvrir WhatsApp après copie' : titre) + '<span class="visuellement-cache"> (nouvel onglet)</span></a>'
        + (detail ? tel : '');
      if (copie) { var champCopie = action.querySelector('textarea'); champCopie.value = texte; champCopie.onfocus = function () { this.select(); }; }
      var lien = action.querySelector('[data-compte="whatsapp-ma-selection"]');
      lien.href = url;
      function verifierEtat(e) {
        if (courant()) return;
        e.preventDefault();
        e.stopPropagation();
      }
      action.querySelectorAll('[data-compte="whatsapp-ma-selection"],[data-selection-rdv]').forEach(function (a) { a.onclick = a.onauxclick = verifierEtat; });
    } catch (e) {
      if (!actif() || (etat && !courant())) return;
      probleme(etat ? 'Impossible de charger votre sélection. Vos choix sont conservés.' : 'Impossible de lire votre sélection.');
    }
  }
  var aReprendre = null;
  if (b) {
    if (lienWa) lienWa.addEventListener('click', function (e) { if (ouvrirWhatsapp()) e.preventDefault(); });
  }
  document.addEventListener('change', function (e) {
    var c = e.target, s = S(); if (!c || !c.getAttribute || !d || !d.contains(c) || !s || typeof s.preciser !== 'function') return;
    var id = c.getAttribute('data-preciser'); if (!id) return;
    var depuis = c.getAttribute('data-depuis') || null, vers = c.value || null;
    aReprendre = [id, vers || ''];
    if (!s.preciser(id, vers, depuis)) {
      aReprendre = [id, depuis || ''];
      reprendreGroupe(c.closest('[data-groupe]'));
    }
  });
  if (coeur) coeur.addEventListener('click', demanderSelection);
  document.addEventListener('fony:voir-selection', function (e) { aReprendre = e.detail && e.detail.id ? [e.detail.id, ''] : null; demanderSelection(); });
  document.addEventListener('fony:selection', function () { var zone = d && d.open && d.querySelector('[data-groupe]'); if (zone) reprendreGroupe(zone); });
})();
if ('serviceWorker' in navigator) addEventListener('load', function () { navigator.serviceWorker.register('sw.js').catch(function () {}); });
(function () {
  var c = navigator.connection || {};
  if (c.saveData || /(^|-)2g$/.test(c.effectiveType || '') || !window.fetch || !window.URL || !Element.prototype.closest) return;
  var deja = {}, nombre = 0, minuteur = null, CLE = 'fony-prefetch';
  try { var etat = JSON.parse(sessionStorage.getItem(CLE) || '{}'); deja = etat.deja || {}; nombre = etat.nombre || 0; } catch (_) {}
  function retenir() { try { sessionStorage.setItem(CLE, JSON.stringify({ deja: deja, nombre: nombre })); } catch (_) {} }
  function cible(e) {
    var a = e.target && e.target.closest && e.target.closest('a[href]');
    if (!a || (a.target && a.target !== '_self') || a.hasAttribute('download')) return null;
    if (a.hasAttribute('data-retour')) return null;
    var u; try { u = new URL(a.href, location.href); } catch (_) { return null; }
    if (u.origin !== location.origin || !/^https?:$/.test(u.protocol)) return null;
    if (u.pathname === location.pathname && u.search === location.search) return null;
    if (/\/assets\//.test(u.pathname) || /\.(?:pdf|jpe?g|png|webp|avif|svg|mp4|zip|xml|txt|json|md)$/i.test(u.pathname)) return null;
    u.hash = '';
    return u.href;
  }
  function charger(h) {
    if (!h || deja[h] || nombre >= 12) return;
    deja[h] = 1; nombre++; retenir();
    try { fetch(h, { credentials: 'same-origin', priority: 'low' }).catch(function () {}); } catch (_) {}
  }
  function souris(e) {
    return e.pointerType === 'mouse' && !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey;
  }
  document.addEventListener('pointerdown', function (e) {
    clearTimeout(minuteur);
    if (souris(e) && e.button === 0) charger(cible(e));
  }, { passive: true });
  document.addEventListener('pointerover', function (e) {
    clearTimeout(minuteur);
    if (!souris(e) || e.buttons) return;
    var h = cible(e);
    if (h) minuteur = setTimeout(function () { charger(h); }, 120);
  }, { passive: true });
  document.addEventListener('pointerout', function () { clearTimeout(minuteur); }, { passive: true });
})();
(function () {
  var precedente;
  function actualiser() {
    var lignes = document.querySelectorAll('[data-horaires] [data-jours]');
    var simples = document.querySelectorAll('[data-horaires-simple] [data-jours], [data-horaires-court] [data-jours]');
    if (!lignes.length && !simples.length) return;
    var jour, date;
    try {
      var maintenant = new Date(), p = {};
      jour = new Intl.DateTimeFormat('en-US', { weekday: 'long', timeZone: 'Europe/Brussels' }).format(maintenant);
      new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Brussels', year: 'numeric', month: '2-digit', day: '2-digit' })
        .formatToParts(maintenant).forEach(function (x) { p[x.type] = x.value; });
      date = p.year + '-' + p.month + '-' + p.day;
    } catch (e) { return; }
    if (date === precedente) return;
    precedente = date;
    Array.prototype.forEach.call(lignes, function (l) {
      l.classList.remove('aujourdhui');
      var libelle = l.querySelector('.pratique-auj');
      if (libelle) libelle.parentNode.removeChild(libelle);
      var dd = l.querySelector('dd');
      if (dd && l.hasAttribute('data-habituel')) { dd.textContent = l.getAttribute('data-habituel'); l.removeAttribute('data-habituel'); }
    });
    Array.prototype.forEach.call(simples, function (l) {
      var v = l.lastElementChild;
      if (v && l.hasAttribute('data-habituel')) { v.textContent = l.getAttribute('data-habituel'); l.removeAttribute('data-habituel'); }
    });
    var exc = null, src = document.querySelector('[data-ouvertures]');
    if (src) src.getAttribute('data-ouvertures').split(' ').forEach(function (o) { var x = o.split('='); if (x.length === 3 && x[0] === date) exc = x; });
    Array.prototype.forEach.call(document.querySelectorAll('[data-dimanche]'), function (v) {
      var p = v.getAttribute('data-dimanche').split(' ');
      var dans = p.length === 2 && date >= p[0] && date <= p[1] && !(jour === 'Sunday' && !exc);
      var texte = dans ? v.getAttribute('data-dimanche-texte') : 'Fermé';
      if (texte && v.textContent !== texte) v.textContent = texte;
    });
    Array.prototype.forEach.call(simples, function (l) {
      var v = l.lastElementChild; if (!v) return;
      if (!exc || (' ' + l.getAttribute('data-jours') + ' ').indexOf(' ' + jour + ' ') < 0) return;
      var sep = (l.closest('[data-sep]') || { getAttribute: function () { return ' – '; } }).getAttribute('data-sep');
      var val = exc[1] + sep + exc[2];
      if (v.textContent !== val) { l.setAttribute('data-habituel', v.textContent); v.textContent = val; }
    });
    var liste = document.querySelector('[data-horaires][data-fermetures]');
    if (liste && (' ' + liste.getAttribute('data-fermetures') + ' ').indexOf(' ' + date + ' ') >= 0) return;
    var exception = null, ouv = document.querySelector('[data-horaires][data-ouvertures]');
    if (ouv) ouv.getAttribute('data-ouvertures').split(' ').forEach(function (o) {
      var x = o.split('='); if (x.length === 3 && x[0] === date) exception = x[1] + ' – ' + x[2];
    });
    Array.prototype.forEach.call(lignes, function (l) {
      if ((' ' + l.getAttribute('data-jours') + ' ').indexOf(' ' + jour + ' ') < 0) return;
      var dd = l.querySelector('dd');
      if (exception && dd && dd.textContent !== exception) { l.setAttribute('data-habituel', dd.textContent); dd.textContent = exception; }
      l.classList.add('aujourdhui');
      var dt = l.querySelector('dt'), m = document.createElement('span');
      m.className = 'pratique-auj'; m.textContent = 'aujourd’hui'; dt.appendChild(m);
    });
  }
  var minuteur;
  function suivre() {
    actualiser();
    clearTimeout(minuteur);
    try {
      var h = {};
      new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Brussels', hourCycle: 'h23', hour: '2-digit', minute: '2-digit', second: '2-digit' })
        .formatToParts(new Date()).forEach(function (x) { h[x.type] = parseInt(x.value, 10); });
      var reste = ((23 - h.hour) * 3600 + (59 - h.minute) * 60 + (60 - h.second)) * 1000 + 500;
      if (reste > 0 && reste <= 86400000 + 3600000) minuteur = setTimeout(suivre, reste);
    } catch (e) {}
  }
  suivre();
  window.addEventListener('pageshow', suivre);
  window.addEventListener('focus', suivre);
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden) suivre();
  });
})();
(function () {
  var precedente;
  function actualiser() {
    var jour;
    try {
      var p = {};
      new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Brussels', year: 'numeric', month: '2-digit', day: '2-digit' })
        .formatToParts(new Date()).forEach(function (x) { p[x.type] = x.value; });
      jour = p.year + '-' + p.month + '-' + p.day;
    } catch (e) { return; }
    if (!/^\d{4}-\d\d-\d\d$/.test(jour)) return;
    if (jour === precedente) return;
    precedente = jour;
    soldes(jour);
    offres(jour);
  }
  function soldes(jour) {
    var source = document.querySelector('[data-soldes]'); if (!source) return;
    var d = (source.getAttribute('data-soldes') || '').split(' '); if (d.length !== 3) return;
    var phase = jour < d[0] ? 'avant' : jour < d[1] ? 'annonce' : jour <= d[2] ? 'encours' : 'apres';
    Array.prototype.forEach.call(document.querySelectorAll('[data-soldes-phase]'), function (e) {
      e.hidden = (' ' + e.getAttribute('data-soldes-phase') + ' ').indexOf(' ' + phase + ' ') < 0;
    });
    document.documentElement.setAttribute('data-soldes-etat', phase);
  }
  function offres(jour) {
    var barre = document.querySelector('[data-s2-bandeau]'); if (!barre) return;
    var lien = barre.querySelector('.s2-bandeau-offres'); if (!lien) return;
    if (barre.getAttribute('data-offres-defaut') === 'flash') return;
    var enCours = (barre.getAttribute('data-offres') || '').split(' ').some(function (plage) {
      var m = /^(\d{4}-\d\d-\d\d)\/(\d{4}-\d\d-\d\d)$/.exec(plage);
      return !!m && m[1] <= jour && jour <= m[2];
    });
    lien.classList.toggle('s2-bandeau-flash', enCours);
  }
  var minuteur;
  function suivre() {
    actualiser();
    clearTimeout(minuteur);
    try {
      var h = {};
      new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Brussels', hourCycle: 'h23', hour: '2-digit', minute: '2-digit', second: '2-digit' })
        .formatToParts(new Date()).forEach(function (x) { h[x.type] = parseInt(x.value, 10); });
      var reste = ((23 - h.hour) * 3600 + (59 - h.minute) * 60 + (60 - h.second)) * 1000 + 500;
      if (reste > 0 && reste <= 86400000 + 3600000) minuteur = setTimeout(suivre, reste);
    } catch (e) {}
  }
  suivre();
  if (location.hash === '#pieces-en-soldes') {
    var racine = document.documentElement, avant = racine.style.scrollBehavior;
    racine.style.scrollBehavior = 'auto';
    window.addEventListener('load', function () {
      var titre = document.getElementById('pieces-en-soldes');
      if (titre && !titre.hidden) titre.scrollIntoView({ block: 'start', behavior: 'instant' });
      setTimeout(function () { racine.style.scrollBehavior = avant; }, 600);
    });
  }
  window.addEventListener('pageshow', suivre);
  window.addEventListener('focus', suivre);
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden) suivre();
  });
})();
(function () {
  var b = document.querySelector('[data-fondu]'); if (!b) return;
  var p = b.querySelectorAll('.ouverture-photo'); if (p.length < 2) return;
  try { if (matchMedia('(prefers-reduced-motion: reduce)').matches) return; } catch (e) {}
  b.classList.add('montage');
  var i = 0, tours = 0, minuterie = null, fini = false, dernier = false, pret = false, enPause = false, bouton = document.createElement('button');
  bouton.type = 'button'; bouton.className = 'ouverture-pause'; bouton.innerHTML = '<span aria-hidden="true"></span>';
  bouton.setAttribute('aria-label', 'Mettre en pause les photos');
  var contenu = b.parentNode.querySelector('.ouverture-contenu');
  if (b.hasAttribute('data-sans-pause')) bouton.className += ' ouverture-pause--clavier';
  if (contenu) contenu.appendChild(bouton); else b.parentNode.insertBefore(bouton, b.nextSibling);
  function retirer() { bouton.style.visibility = 'hidden'; bouton.disabled = true; }
  function demarrer() {
    minuterie = setInterval(function () {
      var j = (i + 1) % p.length;
      if (!prete(j)) { poser(j); return; }
      var sortante = p[i]; sortante.classList.add('sortante'); sortante.classList.remove('active');
      sortante.addEventListener('transitionend', function fin(e) {
        if (e.propertyName !== 'opacity' || sortante.classList.contains('active')) return;
        sortante.classList.remove('sortante'); sortante.removeEventListener('transitionend', fin);
      });
      i = j; p[i].classList.add('active'); poser((i + 1) % p.length);
      if (++tours >= p.length) {
        clearInterval(minuterie); minuterie = null; dernier = true;
        var im = p[i].querySelector('img');
        var finir = function () {
          fini = true;
          if (document.activeElement === bouton) bouton.addEventListener('blur', retirer, { once: true }); else retirer();
        };
        if (im) im.addEventListener('animationend', finir, { once: true }); else finir();
      }
    }, 5600);
  }
  bouton.addEventListener('click', function () {
    if (fini) return;
    enPause = !enPause;
    b.classList.toggle('pause', enPause);
    Array.prototype.forEach.call(p, function (e) {
      if (enPause) { e.style.opacity = getComputedStyle(e).opacity; e.style.transition = 'none'; }
      else { e.style.opacity = ''; e.style.transition = ''; }
    });
    if (enPause) { if (minuterie) { clearInterval(minuterie); minuterie = null; } }
    else if (pret && !dernier) demarrer();
    bouton.classList.toggle('en-pause', enPause);
    bouton.setAttribute('aria-label', enPause ? 'Reprendre les photos' : 'Mettre en pause les photos');
  });
  function poser(k) {
    Array.prototype.forEach.call(p[k].querySelectorAll('[data-srcset], [data-src]'), function (e) {
      if (e.hasAttribute('data-srcset')) { e.setAttribute('srcset', e.getAttribute('data-srcset')); e.removeAttribute('data-srcset'); }
      if (e.hasAttribute('data-src')) { e.setAttribute('src', e.getAttribute('data-src')); e.removeAttribute('data-src'); }
    });
  }
  function prete(k) { var im = p[k].querySelector('img'); return !im || (im.complete && im.naturalWidth > 0 && !im.hasAttribute('data-src')); }
  function charger() {
    poser(1);
    pret = true; if (!enPause) demarrer();
  }
  var premiere = p[0].querySelector('img');
  if (!premiere || (premiere.complete && premiere.naturalWidth)) charger();
  else { premiere.addEventListener('load', charger, { once: true }); premiere.addEventListener('error', charger, { once: true }); }
})();
(function () {
  var cadres = document.querySelectorAll('[data-defile]'); if (!cadres.length || !('IntersectionObserver' in window)) return;
  var mq; try { mq = matchMedia('(prefers-reduced-motion: reduce)'); if (mq.matches) return; } catch (e) { return; }
  if (navigator.connection && navigator.connection.saveData) return;
  var DUREE = 7000, DECALAGE = 1900, TOURS = 2, enPause = false, arrete = false, restants = cadres.length, bouton = null;
  function poser(c) {
    Array.prototype.forEach.call(c.querySelectorAll('[data-srcset], [data-src]'), function (e) {
      if (e.hasAttribute('data-srcset')) { e.setAttribute('srcset', e.getAttribute('data-srcset')); e.removeAttribute('data-srcset'); }
      if (e.hasAttribute('data-src')) { e.setAttribute('src', e.getAttribute('data-src')); e.removeAttribute('data-src'); }
    });
  }
  function prete(c) { var im = c.querySelector('img'); return !!im && im.complete && im.naturalWidth > 0 && !im.hasAttribute('data-src'); }
  function fin() { if (--restants <= 0 && bouton) { bouton.disabled = true; bouton.style.visibility = 'hidden'; } }
  function lancer(cadre, rang) {
    var suite = cadre.querySelectorAll('.affiche-suite'), n = suite.length + 1, i = 0, tours = 0, vu = false, parti = false;
    if (n < 2) { fin(); return; }
    function pas() {
      if (arrete) return;
      if (enPause || !vu || document.hidden) { setTimeout(pas, 1000); return; }
      var j = (i + 1) % n;
      if (j > 0 && !prete(suite[j - 1])) { poser(suite[j - 1]); setTimeout(pas, 1500); return; }
      if (j > 0) {
        suite[j - 1].classList.add('active');
        var dessous = i > 0 ? suite[i - 1] : null;
        if (dessous) setTimeout(function () { dessous.classList.remove('active'); }, 2600);
        if (j + 1 < n) poser(suite[j]);
      } else {
        suite[i - 1].classList.remove('active');
        if (++tours >= TOURS) { fin(); return; }
      }
      i = j; setTimeout(pas, DUREE);
    }
    new IntersectionObserver(function (es) {
      vu = es[es.length - 1].isIntersecting;
      if (vu && !parti) { parti = true; poser(suite[0]); setTimeout(pas, 3200 + rang * DECALAGE); }
    }, { threshold: 0.35 }).observe(cadre);
  }
  function demarrer() {
    var place = document.querySelector('[data-defile-commande]');
    if (place) {
      var PAUSE = '<svg viewBox="0 0 12 12" aria-hidden="true" focusable="false"><rect x="1.5" y="1" width="3.2" height="10"/><rect x="7.3" y="1" width="3.2" height="10"/></svg>',
          LIRE = '<svg viewBox="0 0 12 12" aria-hidden="true" focusable="false"><path d="M2.5 1v10l8.5-5z"/></svg>';
      function peindre() { bouton.innerHTML = enPause ? LIRE : PAUSE; bouton.setAttribute('aria-label', enPause ? 'Reprendre le défilement des photos' : 'Mettre le défilement des photos en pause'); }
      bouton = document.createElement('button'); bouton.type = 'button'; peindre();
      bouton.addEventListener('click', function () { enPause = !enPause; peindre(); });
      place.appendChild(bouton);
    }
    Array.prototype.forEach.call(cadres, lancer);
    if (mq.addEventListener) mq.addEventListener('change', function () {
      if (!mq.matches) return; arrete = true;
      Array.prototype.forEach.call(document.querySelectorAll('.affiche-suite.active'), function (e) { e.classList.remove('active'); });
      if (bouton) { bouton.disabled = true; bouton.style.visibility = 'hidden'; }
    });
  }
  if (document.readyState === 'complete') demarrer(); else window.addEventListener('load', demarrer);
})();
(function () {
  var volets = document.querySelectorAll('[data-partage]'); if (!volets.length) return;
  var natif = !!navigator.share && window.matchMedia && window.matchMedia('(pointer:coarse)').matches;
  Array.prototype.forEach.call(volets, function (d) {
    var url = d.getAttribute('data-url'), titre = d.getAttribute('data-titre');
    if (natif) d.querySelector('summary').addEventListener('click', function (e) {
      if (d.open) return;
      e.preventDefault();
      navigator.share({ title: titre, url: url }).catch(function (err) { if (!err || err.name !== 'AbortError') d.open = true; });
    });
    var b = d.querySelector('[data-partage-copier]');
    if (b && navigator.clipboard) {
      b.hidden = false;
      b.addEventListener('click', function () {
        navigator.clipboard.writeText(url).then(function () {
          b.textContent = 'Lien copié'; setTimeout(function () { b.textContent = 'Copier le lien'; }, 2500);
        }).catch(function () {
          b.textContent = 'Copie impossible'; setTimeout(function () { b.textContent = 'Copier le lien'; }, 2500);
        });
      });
    }
  });
})();
(function () {
  if (!/\/merci-devis(\.html)?\/?$/.test(location.pathname)) return;
  var cle = 'fony.catalogue.devis.v1', marque = cle + '.envoi';
  try {
    var numero = new URLSearchParams(location.search).get('envoi');
    var envoi = JSON.parse(localStorage.getItem(marque) || 'null');
    if (!numero || !envoi || envoi.numero !== numero) return;
    localStorage.removeItem(marque);
    if (typeof envoi.selection !== 'string' || !(Date.now() - envoi.le < 3600000)) return;
    if (localStorage.getItem(cle) === envoi.selection) localStorage.removeItem(cle);
  } catch (e) {}
})();
(function () {
  var fs = document.querySelectorAll('[data-formulaire]');
  Array.prototype.forEach.call(fs, function (f) {
    var mail = f.querySelector('[name=email]'), tel = f.querySelector('[name=tel]'), erreur = f.querySelector('[data-erreur-contact]');
    var choix = f.querySelector('[data-telephone-si]');
    if (mail && mail.hasAttribute('data-ou-tel')) mail.required = false;
    Array.prototype.forEach.call(f.querySelectorAll('[data-aide-js]'), function (e) { e.hidden = false; });
    function maj() {
      if (!choix || !tel) return;
      var besoin = choix.getAttribute('data-telephone-si').split('|').indexOf(choix.value) > -1;
      tel.required = besoin;
      var l = f.querySelector('label[for="' + tel.id + '"]'), etoile = l && l.querySelector('.etoile-tel');
      if (l && besoin && !etoile) { etoile = document.createElement('span'); etoile.className = 'etoile-tel'; etoile.setAttribute('aria-hidden', 'true'); etoile.textContent = ' *'; l.appendChild(etoile); }
      else if (etoile && !besoin) etoile.remove();
    }
    if (choix) { choix.addEventListener('change', maj); maj(); }
    var interet = f.querySelector('select[name=interet]'), projet = null;
    try { projet = new URLSearchParams(location.search).get('projet'); } catch (e) {}
    var pieces = { salon: 'Salon et relax', sejour: 'Séjour', 'salle-a-manger': 'Salle à manger', chambre: 'Chambre et literie',
      'sur-mesure': 'Sur mesure', cuisine: 'Cuisine', complet: 'Projet complet', pro: 'Professionnel' };
    if (interet && !interet.value && Object.prototype.hasOwnProperty.call(pieces, projet)) interet.value = pieces[projet];
    var message = f.querySelector('textarea[name=message]'), modele = null, demande = null;
    var champModele = f.querySelector('textarea[name=modele]'), q, besoin, selection, retouche = false;
    try {
      q = new URLSearchParams(location.search);
      modele = q.get('modele');
      demande = q.get('demande');
      var source = f.closest('[data-besoins]');
      var besoins = source ? JSON.parse(source.dataset.besoins) : {};
      var choixPublic = besoins[q.get('besoin')];
      if (Array.isArray(choixPublic) && choixPublic[0] === projet) besoin = choixPublic[1];
      selection = q.get('selection') === '1' && !projet && !modele && !demande && !q.has('besoin');
    } catch (e) {}
    if (champModele && (selection || besoin || demande === 'projet')) {
      function abandonner() {
        retouche = true;
        try {
          var u = new URL(location.href);
          ['modele', 'demande', 'besoin', 'selection'].forEach(function (k) { u.searchParams.delete(k); });
          history.replaceState(history.state, '', u.href);
        } catch (e) {}
      }
      champModele.addEventListener('input', abandonner, { once: true });
      f.addEventListener('reset', abandonner, { once: true });
      if (selection) {
        var statut = document.createElement('p');
        statut.className = 'formulaire-note';
        statut.setAttribute('role', 'status');
        champModele.parentNode.appendChild(statut);
        statut.textContent = 'Lecture de votre sélection…';
        var terminer = function () { retouche = true; statut.textContent = ''; };
        champModele.addEventListener('input', terminer, { once: true });
        f.addEventListener('reset', terminer, { once: true });
        f.addEventListener('submit', terminer, { once: true });
        (async function () {
          var s = window.selectionFony;
          try {
            var etat = s.lire(), lignes = await s.analyser(etat);
            if (retouche || champModele.value) { statut.textContent = ''; return; }
            if (!s.estCourant(etat) || !lignes.length || lignes.some(function (l) { return l.erreur; })) throw new Error();
            var liste = lignes.map(function (l) {
              var x = l.fiche, nom = [x.marque, x.nom].filter(Boolean).join(' ');
              return [x.quantite + ' × ' + nom, x.version,
                l.dimensions && !(x.version || '').includes(l.dimensions) && l.dimensions].filter(Boolean).join(' · ');
            });
            champModele.value = liste.join('\n');
            champModele.rows = Math.min(8, Math.max(3, liste.length * 2));
            statut.textContent = 'Vérifiez les meubles et les versions avant l’envoi.';
          } catch (e) {
            if (!retouche && !champModele.value) statut.textContent = 'Sélection indisponible ou modifiée. Indiquez ici les meubles qui vous intéressent.';
            else statut.textContent = '';
          }
        })();
      } else if (!champModele.value) {
        if (demande === 'projet' && modele) champModele.value = modele.replace(/[\x00-\x1f\x7f<>]/g, '').trim().slice(0, 120);
        else if (besoin) champModele.value = besoin;
      }
      if (demande === 'projet' && modele && champModele.value.trim()) {
        var bloc = champModele.closest('.champ'), aide = f.querySelector('#f-modele-aide');
        var premier = f.querySelector('.champ');
        if (bloc && premier && bloc !== premier) {
          f.insertBefore(bloc, premier);
          if (aide) f.insertBefore(aide, premier);
        }
      }
    } else if (message && modele && demande !== 'projet' && !message.value.trim()) {
      modele = modele.replace(/[^\wÀ-ÿ’' .\-³]/g, '').slice(0, 80);
      message.value = (demande === 'devis' ? 'Je souhaite un devis pour : ' : demande === 'voir' ? 'Je souhaite venir voir : ' : 'Je souhaite venir essayer : ') + modele + '.\n';
    }
    var photo = f.querySelector('input[type=file]'), erreurPhoto = f.querySelector('[data-erreur-photo]');
    function tropLourde() { return photo && photo.files && photo.files[0] && photo.files[0].size > 10 * 1024 * 1024; }
    f.setAttribute('novalidate', '');
    function decrire(c, id, oui) {
      var ids = (c.getAttribute('aria-describedby') || '').split(' ').filter(function (x) { return x && x !== id; });
      if (oui) ids.push(id);
      if (ids.length) c.setAttribute('aria-describedby', ids.join(' ')); else c.removeAttribute('aria-describedby');
    }
    function marquer(c, p, oui) {
      if (!c || !p) return;
      p.hidden = !oui; decrire(c, p.id, oui);
      var reste = (c.getAttribute('aria-describedby') || '').split(' ').some(function (i) { var m = document.getElementById(i); return m && !m.hidden && m.classList.contains('formulaire-erreur'); });
      if (reste) c.setAttribute('aria-invalid', 'true'); else c.removeAttribute('aria-invalid');
    }
    function messageDe(c) {
      var id = c.id + '-erreur', p = document.getElementById(id);
      if (p) return p;
      p = document.createElement('p'); p.className = 'formulaire-erreur champ--large'; p.id = id; p.hidden = true;
      var bloc = c.closest('.champ') || c, aide = document.getElementById(c.id + '-aide');
      var apres = (aide && aide.previousElementSibling === bloc) ? aide : bloc;
      apres.parentNode.insertBefore(p, apres.nextSibling);
      return p;
    }
    function texteErreur(c) {
      if (c.type === 'checkbox') return 'Cochez cette case pour que nous puissions vous recontacter.';
      if (c.name === 'tel' && c.required) return 'Indiquez un téléphone pour être rappelé ou recevoir une visite chez vous.';
      if (c.type === 'email' && c.value.trim()) return 'Cette adresse e-mail semble incomplète. Vérifiez le nom et le domaine de votre adresse.';
      var l = f.querySelector('label[for="' + c.id + '"]');
      return 'Indiquez ' + (l ? 'votre ' + l.textContent.replace(/\*|\(facultatif\)/g, '').trim().toLowerCase() : 'ce champ') + '.';
    }
    function verifier(c) {
      var faux = !c.checkValidity();
      var p = (faux || document.getElementById(c.id + '-erreur')) ? messageDe(c) : null;
      if (p && faux) p.textContent = texteErreur(c);
      if (p) marquer(c, p, faux);
      return !faux;
    }
    function contactManquant() { return mail && tel && !mail.value.trim() && !tel.value.trim(); }
    function majContact() {
      var manque = contactManquant();
      if (!manque && erreur && !erreur.hidden) { marquer(mail, erreur, false); marquer(tel, erreur, false); }
    }
    var champs = Array.prototype.filter.call(f.querySelectorAll('input, select, textarea'), function (c) {
      return c.type !== 'hidden' && c.type !== 'file' && !c.closest('.formulaire-pot');
    });
    champs.forEach(function (c) {
      var frappe = !(c.type === 'checkbox' || c.tagName === 'SELECT');
      c.addEventListener(frappe ? 'input' : 'change', function () {
        if (c.getAttribute('aria-invalid') === 'true' && (!frappe || c.checkValidity())) verifier(c);
        if (c === mail || c === tel) majContact();
      });
      if (frappe) c.addEventListener('blur', function () {
        if (c.getAttribute('aria-invalid') === 'true' || (c.value.trim() && !c.checkValidity())) verifier(c);
      });
    });
    if (photo) photo.addEventListener('change', function () { marquer(photo, erreurPhoto, tropLourde()); });
    if (choix) choix.addEventListener('change', function () { if (tel && !tel.required && tel.getAttribute('aria-invalid') === 'true') verifier(tel); });
    f.addEventListener('submit', function (e) {
      var enErreur = [];
      champs.forEach(function (c) { if (!verifier(c)) enErreur.push(c); });
      if (contactManquant() && !tel.required) {
        marquer(mail, erreur, true); marquer(tel, erreur, true);
        if (enErreur.indexOf(mail) < 0) enErreur.push(mail);
      } else if (erreur && mail && tel) { marquer(mail, erreur, false); marquer(tel, erreur, false); }
      if (tropLourde()) { marquer(photo, erreurPhoto, true); enErreur.push(photo); }
      if (enErreur.length) {
        e.preventDefault();
        enErreur.sort(function (a, b) { return a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1; });
        var premier = enErreur[0], ids = (premier.getAttribute('aria-describedby') || '').split(' ');
        var msg = ids.map(function (i) { return document.getElementById(i); }).filter(function (m) { return m && !m.hidden && m.classList.contains('formulaire-erreur'); })[0];
        (msg || premier).scrollIntoView({ block: 'center' });
        premier.focus({ preventScroll: true });
      } else {
        var retourBase = f.querySelector('input[name=redirect]');
        if (retourBase) retourBase.value = retourBase.value.split('#')[0];
        var pub = window.fonyMeta && window.fonyMeta.accepte(), stats = window.fonyStats && window.fonyStats.accepte();
        if (!pub && !stats) return;
        try {
          var numero = Math.random().toString(36).slice(2, 12), retour = f.querySelector('input[name=redirect]');
          if (retour) {
            sessionStorage.setItem('fony.formulaire.envoi', JSON.stringify({ numero: numero, le: Date.now(), type: /espace-pro/.test(location.pathname) ? 'Demande professionnelle' : 'Demande de projet' }));
            retour.value = retour.value.split('#')[0] + '#envoi=' + numero;
          }
        } catch (x) {}
      }
    });
  });
})();
(function () {
  if (!/\/merci(\.html)?\/?$/.test(location.pathname)) return;
  try {
    var m = JSON.parse(sessionStorage.getItem('fony.formulaire.envoi') || 'null');
    var numero = (location.hash.match(/^#envoi=([a-z0-9]+)$/) || [])[1];
    if (numero && history.replaceState) history.replaceState(null, '', location.pathname + location.search);
    if (!m || !numero || m.numero !== numero) return;
    sessionStorage.removeItem('fony.formulaire.envoi');
    if (Date.now() - m.le < 3600000) {
      if (window.fonyMeta) window.fonyMeta('Lead', { content_name: m.type });
      if (window.fonyStats) window.fonyStats('generate_lead');
    }
  } catch (e) {}
})();
(function () {
  Array.prototype.forEach.call(document.querySelectorAll('[data-onglets]'), function (bloc) {
    var liste = bloc.querySelector('[role=tablist]'); if (!liste) return;
    var onglets = Array.prototype.slice.call(liste.querySelectorAll('[role=tab]'));
    var volets = onglets.map(function (o) { return document.getElementById(o.getAttribute('aria-controls')); });
    liste.hidden = false; bloc.classList.add('onglets--actifs');
    volets.forEach(function (v, i) { v.setAttribute('role', 'tabpanel'); v.setAttribute('aria-labelledby', onglets[i].id); v.setAttribute('tabindex', '-1'); });
    function choisir(i, focus, adresse) {
      onglets.forEach(function (o, j) {
        var actif = i === j;
        o.setAttribute('aria-selected', actif ? 'true' : 'false'); o.tabIndex = actif ? 0 : -1;
        volets[j].hidden = !actif;
      });
      Array.prototype.forEach.call(bloc.querySelectorAll('[data-vers]'), function (e) { e.classList.toggle('actif', +e.getAttribute('data-vers') === i); });
      if (focus) onglets[i].focus();
      if (adresse && history.replaceState) history.replaceState(null, '', '#' + volets[i].id);
    }
    onglets.forEach(function (o, i) {
      o.addEventListener('click', function () { choisir(i, false, true); });
      o.addEventListener('keydown', function (e) {
        var n = onglets.length, k = e.key, c = null;
        if (k === 'ArrowRight' || k === 'ArrowDown') c = (i + 1) % n;
        else if (k === 'ArrowLeft' || k === 'ArrowUp') c = (i - 1 + n) % n;
        else if (k === 'Home') c = 0; else if (k === 'End') c = n - 1;
        if (c !== null) { e.preventDefault(); choisir(c, true, true); }
      });
    });
    Array.prototype.forEach.call(bloc.querySelectorAll('[data-vers]'), function (e) { e.addEventListener('click', function () { choisir(+e.getAttribute('data-vers'), false, true); }); });
    function indice() {
      var id = decodeURIComponent(location.hash.slice(1)), i = -1;
      volets.forEach(function (v, j) { if (v.id === id) i = j; });
      return i;
    }
    var depart = indice(); choisir(depart > -1 ? depart : 0, false, false);
    if (depart > -1) bloc.scrollIntoView();
    window.addEventListener('hashchange', function () { var i = indice(); if (i > -1) { choisir(i, false, false); bloc.scrollIntoView(); } });
  });
  Array.prototype.forEach.call(document.querySelectorAll('[data-variantes]'), function (g) {
    var img = g.parentNode.querySelector('.coupe-rendu img'), bs = Array.prototype.slice.call(g.querySelectorAll('button')); if (!img) return;
    g.hidden = false;
    bs.forEach(function (b) { b.addEventListener('click', function () {
      bs.forEach(function (c) { c.setAttribute('aria-pressed', c === b ? 'true' : 'false'); });
      img.src = b.getAttribute('data-image');
    }); });
  });
  Array.prototype.forEach.call(document.querySelectorAll('[data-secteur]'), function (a) {
    a.addEventListener('click', function () {
      var cible = document.querySelector(a.getAttribute('href')), choix = cible && cible.querySelector('select[name=secteur]');
      if (choix) { choix.value = a.getAttribute('data-secteur'); choix.dispatchEvent(new Event('change')); }
    });
  });
})();
(() => {
  let actif;
  for (const mention of document.querySelectorAll('[data-video-mention]')) mention.hidden = false;
  let rang = 0;
  for (const bouton of document.querySelectorAll('[data-video-instagram]')) {
    bouton.hidden = false;
    const zone = bouton.closest('[data-video-projet]').querySelector('[data-video-lecteur]');
    if (zone) {
      if (!zone.id) zone.id = 'video-lecteur-' + (++rang);
      bouton.setAttribute('aria-controls', zone.id);
      bouton.setAttribute('aria-expanded', 'false');
    }
    bouton.addEventListener('click', () => {
      const section = bouton.closest('[data-video-projet]');
      const lecteur = section.querySelector('[data-video-lecteur]');
      const etat = section.querySelector('[data-video-etat]');
      if (actif) {
        clearTimeout(actif.delai);
        actif.lecteur.replaceChildren();
        actif.etat.textContent = '';
        actif.bouton.setAttribute('aria-expanded', 'false');
      }
      const cadre = document.createElement('iframe');
      cadre.title = bouton.dataset.titre + ' — Instagram';
      cadre.src = bouton.dataset.videoInstagram + 'embed/';
      cadre.allowFullscreen = true;
      const delai = setTimeout(() => {
        if (actif && actif.cadre === cadre) etat.textContent = 'Le lecteur Instagram tarde à répondre : utilisez le lien « Ouvrir sur Instagram ».';
      }, 10000);
      cadre.addEventListener('load', () => {
        clearTimeout(delai);
        if (actif && actif.cadre === cadre) etat.textContent = '';
      }, { once: true });
      actif = { lecteur, etat, cadre, bouton, delai };
      bouton.setAttribute('aria-expanded', 'true');
      etat.textContent = 'Chargement du lecteur Instagram…';
      lecteur.replaceChildren(cadre);
      lecteur.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    });
  }
})();
(function () {
  if (!document.querySelector('details.repli, details.s2-volet')) return;
  function ouvrir() {
    var id; try { id = decodeURIComponent(location.hash.slice(1)); } catch (e) { return; } if (!id) return;
    var c = document.getElementById(id);
    if (!c && id.indexOf('configuration-') === 0) c = document.getElementById('configurations-modele');
    var d = c && c.closest ? c.closest('details.repli, details.s2-volet') : null;
    var ferme = d && !d.open;
    if (ferme) d.open = true;
    if (c && c.id !== id) c.scrollIntoView({behavior: 'instant'});
    else if (ferme) c.scrollIntoView();
  }
  ouvrir(); window.addEventListener('hashchange', ouvrir);
})();
(function () {
  var sel = '.galerie, .sequence-etapes, .modeles';
  function ecrire1(g, defile) {
    if (defile) {
      g.tabIndex = 0;
      var t = (g.closest ? g.closest('section') : g.parentNode).querySelector('.titre-section'); g.setAttribute('aria-label', 'Photos' + (t ? ' : ' + t.textContent.trim() : '') + ', à faire défiler');
    } else { g.removeAttribute('tabindex'); g.removeAttribute('aria-label'); }
  }
  function regler1(liste) {
    var d = liste.map(function (g) { return g.scrollWidth > g.clientWidth + 1; });
    liste.forEach(function (g, i) { ecrire1(g, d[i]); });
  }
  function regler() { regler1(Array.prototype.slice.call(document.querySelectorAll(sel))); }
  var gs = document.querySelectorAll(sel);
  if (gs.length && 'ResizeObserver' in window) {
    var ro = new ResizeObserver(function (es) { regler1(es.map(function (e) { return e.target; })); });
    Array.prototype.forEach.call(gs, function (g) { ro.observe(g); });
  } else regler();
  var attente = false;
  function apres() {
    if (!('ResizeObserver' in window)) { regler(); return; }
    if (attente) return; attente = true;
    var r = new ResizeObserver(function () { r.disconnect(); attente = false; regler(); }); r.observe(document.documentElement);
  }
  window.addEventListener('resize', apres);
  Array.prototype.forEach.call(document.querySelectorAll('details.repli'), function (d) { d.addEventListener('toggle', apres); });
})();
for (const bouton of document.querySelectorAll('[data-video-youtube]')) {
  bouton.hidden = false;
  bouton.addEventListener('click', () => {
    const lecteur = document.createElement('iframe');
    lecteur.title = bouton.dataset.titre;
    lecteur.src = 'https://www.youtube-nocookie.com/embed/' + bouton.dataset.videoYoutube + '?autoplay=1&rel=0';
    lecteur.allow = 'autoplay; fullscreen';
    lecteur.allowFullscreen = true;
    bouton.parentElement.replaceChildren(lecteur);
    lecteur.focus({ preventScroll: true });
  }, { once: true });
}
(function () {
  if (!('IntersectionObserver' in window)) return;
  Array.prototype.forEach.call(document.querySelectorAll('[data-sequence]'), function (b) {
    var vues = b.querySelectorAll('.sequence-vue'), etapes = b.querySelectorAll('.sequence-etape');
    if (!vues.length || vues.length !== etapes.length) return;
    b.classList.add('sequence--active');
    function choisir(i) {
      for (var k = 0; k < vues.length; k++) { vues[k].classList.toggle('actif', k === i); etapes[k].classList.toggle('actif', k === i); }
    }
    var o = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) choisir(Array.prototype.indexOf.call(etapes, e.target)); });
    }, { rootMargin: '-45% 0px -45% 0px', threshold: 0 });
    Array.prototype.forEach.call(etapes, function (e) { o.observe(e); });
  });
})();
(function () {
  var etat = function () { return (history.state && typeof history.state === 'object') ? history.state : {}; };
  var marquer = function (o) {
    try {
      var n = Object.assign({}, etat(), o);
      if (n.fonyCarte === null) delete n.fonyCarte;
      history.replaceState(n, '');
    } catch (err) {}
  };
  var principal = function (e) { return !e.defaultPrevented && !e.button && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey; };
  var cartes = 'main a.s2-carte[href], main .sc-carte a[href], main .immersion a[href], main .texte a[href]';
  document.addEventListener('click', function (e) {
    if (!principal(e)) return;
    var a = e.target.closest && e.target.closest(cartes);
    if (!a || a.hasAttribute('download') || (a.target && a.target !== '_self') || a.origin !== location.origin ||
        a.pathname === location.pathname || a.search || !/\/[a-z0-9-]+(?:\.html)?$/.test(a.pathname)) return;
    var liens = document.querySelectorAll(cartes);
    marquer({ fonyCarte: [Array.prototype.indexOf.call(liens, a), Math.round(a.getBoundingClientRect().top)] });
  });
  window.addEventListener('pageshow', function (e) {
    var position = etat().fonyCarte;
    if (!Array.isArray(position)) return;
    marquer({ fonyCarte: null });
    var nav = window.performance && performance.getEntriesByType && performance.getEntriesByType('navigation')[0];
    if (!e.persisted && nav && nav.type !== 'back_forward') return;
    requestAnimationFrame(function () {
      var liens = document.querySelectorAll(cartes), a = liens[position[0]];
      if (!a || document.querySelector('dialog[open]')) return;
      var question = a.closest('details.question');
      if (question && !question.open) question.open = true;
      if (!a.getClientRects().length) return;
      var atteignable = function (x) { return x.getAttribute('aria-hidden') !== 'true' && x.tabIndex >= 0 && x.getClientRects().length; };
      var cible = atteignable(a) ? a : Array.prototype.find.call(liens, function (x) {
        return x.href === a.href && atteignable(x) && x.closest('.immersion') === a.closest('.immersion');
      });
      if (!cible) return;
      var rect = a.getBoundingClientRect(), delta = rect.top - position[1];
      cible.focus({ preventScroll: true });
      if (Math.abs(delta) > 1) window.scrollBy({ top: delta, behavior: 'instant' });
    });
  });
  var liensRetour = document.querySelectorAll('[data-retour]'), lien = liensRetour[0];
  if (lien) {
    var noms = {}; try { noms = JSON.parse(lien.getAttribute('data-retour-noms') || '{}') || {}; } catch (err) { noms = {}; }
    if (noms.salon) {
      noms['salon-canapes-cuir-italiens'] = ['Canapés en cuir', 'aux canapés en cuir'];
      noms['salon-canapes-angle'] = ['Canapés d’angle', 'aux canapés d’angle'];
    }
    var cleDe = function (chemin) {
      var c = chemin.replace(/^.*\//, '').replace(/\.html$/, '') || 'index';
      if (Object.prototype.hasOwnProperty.call(noms, c)) return c;
      return /^catalogue(-|$)/.test(c) && noms.catalogue ? 'catalogue' : '';
    };
    var rang = 0, depuis = '', e0 = etat();
    if (e0.fonyFiche === location.pathname && typeof e0.fonyRang === 'number') { rang = e0.fonyRang; depuis = typeof e0.fonyDepuis === 'string' && noms[e0.fonyDepuis] ? e0.fonyDepuis : ''; }
    else {
      var d = null;
      try { d = new URL(document.referrer); } catch (err) { d = null; }
      depuis = (d && d.origin === location.origin && d.pathname !== location.pathname && history.length > 1) ? cleDe(d.pathname) : '';
      marquer({ fonyFiche: location.pathname, fonyRang: 0, fonyDepuis: depuis });
    }
    var suivre = function () {
      var e = etat();
      if (e.fonyFiche === location.pathname && typeof e.fonyRang === 'number') { rang = e.fonyRang; return; }
      if (e.s2Photos) return;
      rang += 1; marquer({ fonyFiche: location.pathname, fonyRang: rang, fonyDepuis: depuis });
    };
    window.addEventListener('hashchange', suivre);
    window.addEventListener('popstate', suivre);
    if (depuis) {
      var n = noms[depuis];
      Array.prototype.forEach.call(liensRetour, function (l) {
        var t = l.querySelector('[data-retour-texte]'), f = l.getAttribute('data-retour-forme');
        if (t) t.textContent = f === 'court' ? n[0] : f === 'point' ? 'Retour · ' + n[0] : 'Retour ' + n[1];
        l.addEventListener('click', function (e) {
          if (!principal(e) || history.length <= rang + 1) return;
          e.preventDefault();
          history.go(-(rang + 1));
        });
      });
    }
  }
  Array.prototype.forEach.call(document.querySelectorAll('[data-s2-galerie]'), function (g) {
    var piste = g.querySelector('.s2-galerie-piste'), c = document.querySelector('[data-s2-compteur]');
    if (!piste || !c || piste.children.length < 2) return;
    var rangEl = c.querySelector('[data-rang]'), bs = c.querySelectorAll('button'), n = piste.children.length;
    var reduit = function () { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (err) { return false; } };
    var courant = function () { return Math.max(0, Math.min(n - 1, Math.round(piste.scrollLeft / (piste.clientWidth || 1)))); };
    var vise = null, attente = false, ouvrirAutour = function () {};
    var verifierArret = function () {};
    if (['table-cattelan-tyron', 'salon-max-divani-emu', 'dressoir-cattelan-kayak', 'chaise-cattelan-scarlett'].indexOf(document.documentElement.getAttribute('data-page')) >= 0 && 'ResizeObserver' in window) {
      var hs = [], large = 0, doigt = false, minuterie = 0;
      var pret = function () {
        if (!large) return false;
        for (var k = 0; k < n; k++) if (!hs[k]) return false;
        return true;
      };
      var poser = function (h) { h = Math.round(h) + 'px'; if (piste.style.height !== h) piste.style.height = h; };
      var repos = function () { if (pret()) poser(hs[courant()]); };
      var ouvrir = function (a, z) {
        if (!pret()) return;
        a = Math.max(0, Math.min(a, z)); z = Math.min(n - 1, Math.max(a, z));
        var h = 0;
        for (var k = a; k <= z; k++) h = Math.max(h, hs[k]);
        poser(h);
      };
      ouvrirAutour = function (vers) { var i = courant(); ouvrir(Math.min(i, vers === undefined ? i - 1 : vers), Math.max(i, vers === undefined ? i + 1 : vers)); };
      verifierArret = function () {
        clearTimeout(minuterie);
        minuterie = setTimeout(function () {
          minuterie = 0;
          if (doigt) return;
          var i = courant();
          if (Math.abs(piste.scrollLeft - i * piste.clientWidth) > 1) {
            try { piste.scrollTo({ left: i * piste.clientWidth, behavior: reduit() ? 'instant' : 'smooth' }); } catch (err) { piste.scrollLeft = i * piste.clientWidth; }
            verifierArret();
            return;
          }
          repos();
        }, 150);
      };
      piste.addEventListener('touchstart', function () { doigt = true; clearTimeout(minuterie); ouvrirAutour(); }, { passive: true });
      ['touchend', 'touchcancel'].forEach(function (nom) { piste.addEventListener(nom, function () { doigt = false; verifierArret(); }, { passive: true }); });
      piste.addEventListener('wheel', function () { if (!minuterie) ouvrirAutour(); }, { passive: true });
      var mesure = new ResizeObserver(function (es) {
        large = piste.clientWidth;
        es.forEach(function (e) {
          hs[Array.prototype.indexOf.call(piste.children, e.target)] = e.target.offsetHeight;
        });
        if (!doigt && !minuterie) requestAnimationFrame(repos);
      });
      piste.setAttribute('data-s2-suit', '');
      large = piste.clientWidth;
      Array.prototype.forEach.call(piste.children, function (li, k) { hs[k] = li.offsetHeight; });
      repos();
      Array.prototype.forEach.call(piste.children, function (li) { mesure.observe(li); });
    }
    function fleches(i) {
      if (bs[0].disabled !== (i === 0)) bs[0].disabled = i === 0;
      if (bs[1].disabled !== (i === n - 1)) bs[1].disabled = i === n - 1;
    }
    function peindre() {
      attente = false;
      var i = courant();
      if (i === vise && Math.abs(piste.scrollLeft - vise * piste.clientWidth) <= 1) vise = null;
      if (rangEl.textContent !== String(i + 1)) rangEl.textContent = i + 1;
      fleches(vise === null ? i : vise);
    }
    function interrompre() { vise = null; fleches(courant()); }
    Array.prototype.forEach.call(bs, function (b) { b.addEventListener('click', function () {
      var rapide = reduit();
      var i = Math.max(0, Math.min(n - 1, (vise === null ? courant() : vise) + (+b.getAttribute('data-sens'))));
      vise = i; fleches(i);
      ouvrirAutour(i);
      try { piste.scrollTo({ left: i * piste.clientWidth, behavior: rapide ? 'instant' : 'smooth' }); } catch (err) { piste.scrollLeft = i * piste.clientWidth; }
      if (rapide) peindre();
      verifierArret();
    }); });
    ['pointerdown', 'wheel', 'keydown'].forEach(function (nom) { piste.addEventListener(nom, interrompre, { passive: true }); });
    piste.addEventListener('scroll', function () { verifierArret(); if (!attente) { attente = true; requestAnimationFrame(peindre); } }, { passive: true });
    c.hidden = false; peindre();
  });
  var racine = document.querySelector('.s2-fiche');
  if (racine && !racine.getAttribute('data-modele-id')) {
    var lc = document.querySelector('#configurations-catalogue a[href*="produit="], .s2-volet-lien a[href*="produit="]'), m = lc && /[#&]produit=([a-z0-9-]+)/.exec(lc.getAttribute('href'));
    if (m) racine.setAttribute('data-modele-id', m[1]);
  }
  var activerSelection = function (b) {
    var S = window.selectionFony, id = b.getAttribute('data-s2-selection') || (racine && racine.getAttribute('data-modele-id')) || '';
    if (b.getAttribute('data-s2-pret') || !id || !S || typeof S.ajouter !== 'function' || typeof S.retirer !== 'function' || typeof S.contient !== 'function') return;
    b.setAttribute('data-s2-pret', '1');
    var t = b.querySelector('[data-s2-selection-texte]'), dedans = false;
    var collection = b.hasAttribute('data-s2-collection');
    var peindre = function (oui) {
      dedans = !!oui; b.classList.toggle('s2-pilule--choisie', dedans);
      if (collection) { b.removeAttribute('aria-pressed'); if (t) t.textContent = dedans ? 'Ajouter un autre meuble' : 'Ajouter à ma sélection'; return; }
      b.setAttribute('aria-pressed', String(dedans)); if (t) t.textContent = dedans ? 'Retirer de ma sélection' : 'Ajouter à ma sélection';
    };
    var lire = function () { try { Promise.resolve(S.contient(id)).then(peindre, function () {}); } catch (err) {} };
    b.addEventListener('click', function () {
      var ajout = !dedans, dessin = b.querySelector('svg');
      var poser = function () { lire(); try { if (ajout && dessin && dessin.animate && !matchMedia('(prefers-reduced-motion: reduce)').matches && !document.documentElement.classList.contains('au-clavier')) dessin.animate([{ transform: 'scale(.72)' }, { transform: 'none' }], { duration: 220, easing: 'cubic-bezier(.23,1,.32,1)' }); } catch (err) {} };
      if (collection) {
        var voir = function () { lire(); try { document.dispatchEvent(new CustomEvent('fony:voir-selection', { detail: { id: id } })); } catch (err) {} };
        try { Promise.resolve(S.ajouter(id)).then(ajout ? poser : voir, lire); } catch (err) { lire(); }
        return;
      }
      try { Promise.resolve(dedans ? S.retirer(id) : S.ajouter(id)).then(poser, lire); } catch (err) { lire(); }
    });
    document.addEventListener('fony:selection', lire);
    b.hidden = false; lire();
  };
  var boutonsSelection = document.querySelectorAll('[data-s2-selection]');
  Array.prototype.forEach.call(boutonsSelection, activerSelection);
  if (boutonsSelection.length) window.addEventListener('load', function () { Array.prototype.forEach.call(boutonsSelection, activerSelection); });
  var ouvrirCible = function (defiler) {
    var id = location.hash.slice(1), cible = null;
    if (!id) return;
    try { cible = document.getElementById(decodeURIComponent(id)); } catch (err) { cible = null; }
    if (!cible) return;
    var ouvert = false, n = cible;
    for (; n; n = n.parentElement) if (n.tagName === 'DETAILS' && !n.open) { n.open = true; ouvert = true; }
    if (cible.tagName === 'DETAILS' && !cible.open) { cible.open = true; ouvert = true; }
    if (ouvert && defiler) { try { cible.scrollIntoView(); } catch (err) {} }
  };
  if (document.querySelector('.s2-volet')) {
    ouvrirCible(true);
    window.addEventListener('hashchange', function () { ouvrirCible(true); });
    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[href^="#"]');
      if (a && a.getAttribute('href') === location.hash) ouvrirCible(true);
    });
  }
  Array.prototype.forEach.call(document.querySelectorAll('[data-fleches]'), function (barre) {
    var liste = barre.parentNode.querySelector('.fiche-photos, .modeles'); if (!liste) return;
    var items = liste.children, rang = barre.querySelector('[data-rang]'), bs = barre.querySelectorAll('button');
    function courant() {
      var c = liste.scrollLeft + liste.clientWidth / 2, i, m = 0, best = 1e9;
      for (i = 0; i < items.length; i++) { var x = items[i].offsetLeft + items[i].offsetWidth / 2, e = Math.abs(x - c); if (e < best) { best = e; m = i; } }
      return m;
    }
    function lire() { var d = liste.scrollWidth > liste.clientWidth + 1; return { defile: d, i: d ? courant() : 0 }; }
    function ecrire(e) {
      barre.hidden = !e.defile; if (!e.defile) return;
      var i = e.i; if (rang.textContent !== String(i + 1)) rang.textContent = i + 1;
      bs[0].disabled = i === 0; bs[1].disabled = i === items.length - 1;
    }
    function maj() { ecrire(lire()); }
    liste._fiche = { lire: lire, ecrire: ecrire };
    Array.prototype.forEach.call(bs, function (b) { b.addEventListener('click', function () {
      var i = Math.max(0, Math.min(items.length - 1, courant() + (+b.getAttribute('data-sens'))));
      var doux = !(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
      var x = items[i].offsetLeft - (liste.clientWidth - items[i].offsetWidth) / 2;
      try { liste.scrollTo({ left: x, behavior: doux ? 'smooth' : 'auto' }); } catch (e) { liste.scrollLeft = x; }
      if (!('scrollBehavior' in document.documentElement.style)) liste.scrollLeft = x;
    }); });
    var attente; liste.addEventListener('scroll', function () { clearTimeout(attente); attente = setTimeout(maj, 180); }, { passive: true });
    window.addEventListener('resize', apres);
  });
  var enAttente = false;
  function apres() {
    if (!('ResizeObserver' in window)) { listes.forEach(function (l) { l._fiche.ecrire(l._fiche.lire()); }); return; }
    if (enAttente) return; enAttente = true;
    var r = new ResizeObserver(function () {
      r.disconnect(); enAttente = false;
      var l = listes.map(function (x) { return [x._fiche, x._fiche.lire()]; });
      l.forEach(function (x) { x[0].ecrire(x[1]); });
    });
    r.observe(document.documentElement);
  }
  var listes = [];
  Array.prototype.forEach.call(document.querySelectorAll('[data-fleches]'), function (barre) {
    var l = barre.parentNode.querySelector('.fiche-photos, .modeles'); if (l && l._fiche && listes.indexOf(l) < 0) listes.push(l);
  });
  if ('ResizeObserver' in window) {
    var ro = new ResizeObserver(function (es) {
      var l = es.map(function (e) { var c = e.target._fiche; return [c, c.lire()]; });
      l.forEach(function (x) { x[0].ecrire(x[1]); });
    });
    listes.forEach(function (l) { ro.observe(l); });
  } else listes.forEach(function (l) { l._fiche.ecrire(l._fiche.lire()); });
})();
(function () {
  var rangees = document.querySelectorAll('[data-catalogue]');
  if (!rangees.length) return;
  function poser(r) {
    Array.prototype.forEach.call(r.querySelectorAll('.differee [data-srcset], .differee [data-src]'), function (e) {
      if (e.hasAttribute('data-srcset')) { e.setAttribute('srcset', e.getAttribute('data-srcset')); e.removeAttribute('data-srcset'); }
      if (e.hasAttribute('data-src')) { e.setAttribute('src', e.getAttribute('data-src')); e.removeAttribute('data-src'); }
    });
  }
  var attendues = Array.prototype.filter.call(rangees, function (r) { return r.querySelector('.differee'); });
  if (attendues.length) {
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { poser(e.target); io.unobserve(e.target); } }); }, { rootMargin: '100% 0px' });
      attendues.forEach(function (r) { io.observe(r); });
    } else attendues.forEach(poser);
  }
  function doux() { return !(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches); }
  Array.prototype.forEach.call(rangees, function (r) {
    var liste = r.querySelector('.catalogue-liste'), cmd = r.querySelector('[data-commandes]'), barre = r.querySelector('[data-progres]');
    if (!liste) return;
    var items = liste.children, rang = cmd && cmd.querySelector('[data-rang]'), bs = cmd ? cmd.querySelectorAll('button') : [];
    var compte = cmd && cmd.querySelector('.catalogue-compte'), parler = false, annonce = null;
    if (compte) {
      annonce = document.createElement('span'); annonce.className = 'visuellement-cache'; annonce.setAttribute('aria-live', 'polite');
      cmd.appendChild(annonce);
    }
    function debut() { return parseFloat(getComputedStyle(liste).paddingLeft) || 0; }
    function max() { return liste.scrollWidth - liste.clientWidth; }
    function courant() {
      var x = liste.scrollLeft + debut(), i, m = 0, best = 1e9;
      for (i = 0; i < items.length; i++) { var e = Math.abs(items[i].offsetLeft - x); if (e < best) { best = e; m = i; } }
      return m;
    }
    function visibles() {
      var g = liste.scrollLeft, d = g + liste.clientWidth, a = -1, z = -1, i;
      for (i = 0; i < items.length; i++) {
        var l = items[i].offsetLeft, w = items[i].offsetWidth, vu = Math.min(d, l + w) - Math.max(g, l);
        if (vu >= w / 2 - 1) { if (a < 0) a = i; z = i; }
      }
      if (a < 0) a = z = courant();
      return [a, z];
    }
    function cible(i) { return Math.min(max(), Math.max(0, items[i].offsetLeft - debut())); }
    function aller(i) {
      i = Math.max(0, Math.min(items.length - 1, i));
      var x = cible(i);
      if (Math.abs(x - liste.scrollLeft) < 1) { maj(); return; }
      try { liste.scrollTo({ left: x, behavior: doux() ? 'smooth' : 'auto' }); } catch (e) { liste.scrollLeft = x; }
    }
    function voisine(sens) {
      var x = liste.scrollLeft, i;
      if (sens > 0) { for (i = 0; i < items.length; i++) if (cible(i) > x + 2) return i; return items.length - 1; }
      for (i = items.length - 1; i >= 0; i--) if (cible(i) < x - 2) return i; return 0;
    }
    function annoncer() { parler = true; }
    function lire() {
      var m = max(), e = { defile: m > 1 };
      if (!e.defile) return e;
      e.v = visibles(); e.sl = liste.scrollLeft; e.m = m;
      e.part = Math.min(1, (liste.scrollLeft + liste.clientWidth) / liste.scrollWidth).toFixed(4);
      return e;
    }
    function ecrire(e) {
      if (cmd) cmd.hidden = !e.defile;
      if (barre) barre.hidden = !e.defile;
      if (!e.defile) return;
      var v = e.v, t = v[0] === v[1] ? String(v[0] + 1) : (v[0] + 1) + '–' + (v[1] + 1);
      if (rang && rang.textContent !== t) rang.textContent = t;
      if (parler && annonce) { parler = false; annonce.textContent = (v[0] === v[1] ? 'Photo ' + (v[0] + 1) : 'Photos ' + (v[0] + 1) + ' à ' + (v[1] + 1)) + ' sur ' + items.length; }
      if (bs.length === 2) { bs[0].setAttribute('aria-disabled', e.sl <= 2 ? 'true' : 'false'); bs[1].setAttribute('aria-disabled', e.sl >= e.m - 2 ? 'true' : 'false'); }
      if (barre) barre.firstElementChild.style.setProperty('--part', e.part);
    }
    function maj() { ecrire(lire()); }
    liste._catalogue = { lire: lire, ecrire: ecrire };
    Array.prototype.forEach.call(bs, function (b) {
      b.addEventListener('click', function () { if (b.getAttribute('aria-disabled') === 'true') return; annoncer(); aller(voisine(+b.getAttribute('data-sens'))); });
    });
    liste.addEventListener('keydown', function (e) {
      if (e.target !== liste || e.altKey || e.ctrlKey || e.metaKey) return;
      var k = e.key, i = null;
      if (k === 'ArrowRight') i = voisine(1); else if (k === 'ArrowLeft') i = voisine(-1);
      else if (k === 'Home') i = 0; else if (k === 'End') i = items.length - 1;
      if (i === null) return;
      e.preventDefault(); annoncer(); aller(i);
    });
    liste.addEventListener('focusin', function (e) { if (e.target === liste) return; var li = e.target.closest('.catalogue-vue'); if (li) aller(Array.prototype.indexOf.call(items, li)); });
    var attente, img;
    liste.addEventListener('scroll', function () {
      if (barre && !img) { img = requestAnimationFrame(function () { img = 0; if (barre) barre.firstElementChild.style.setProperty('--part', Math.min(1, (liste.scrollLeft + liste.clientWidth) / liste.scrollWidth).toFixed(4)); }); }
      clearTimeout(attente); attente = setTimeout(maj, 120);
    }, { passive: true });
    window.addEventListener('resize', function () { clearTimeout(attente); attente = setTimeout(maj, 150); });
  });
  var listes = Array.prototype.filter.call(document.querySelectorAll('[data-catalogue] .catalogue-liste'), function (l) { return l._catalogue; });
  if ('ResizeObserver' in window) {
    var ro = new ResizeObserver(function (es) {
      var l = es.map(function (e) { var c = e.target._catalogue; return [c, c.lire()]; });
      requestAnimationFrame(function () {
        l.forEach(function (x) { x[0].ecrire(x[1]); });
      });
    });
    listes.forEach(function (l) { ro.observe(l); });
  } else listes.forEach(function (l) { l._catalogue.ecrire(l._catalogue.lire()); });
})();
(function () {
  var main = document.querySelector('main[class*="ambiance-"]');
  if (!document.querySelector('[data-quiz],[data-atelier],.es-apparait')) return;
  var calme = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var each = function (l, f) { Array.prototype.forEach.call(l, f); };
  if (!calme && 'IntersectionObserver' in window && main) {
    main.classList.add('js-espace');
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('es-vu'); io.unobserve(e.target); } });
    }, { threshold: 0.12 });
    each(document.querySelectorAll('.es-apparait'), function (el) { io.observe(el); });
  }
  each(document.querySelectorAll('[data-atelier]'), function (at) {
    at.classList.add('js-atelier');
    var blocs = at.querySelectorAll('[data-vue-bloc]');
    function couche(bloc, i) {
      each(bloc.querySelectorAll('.es-point'), function (p) { p.setAttribute('aria-pressed', p.getAttribute('data-couche') == i ? 'true' : 'false'); });
      each(bloc.querySelectorAll('.es-couche'), function (li) {
        var on = li.getAttribute('data-couche') == i;
        li.classList.toggle('est-active', on);
        li.querySelector('h4 button').setAttribute('aria-expanded', on ? 'true' : 'false');
        var corps = li.querySelector('.es-couche-corps');
        if (on) { corps.removeAttribute('inert'); corps.removeAttribute('aria-hidden'); } else { corps.setAttribute('inert', ''); corps.setAttribute('aria-hidden', 'true'); }
      });
    }
    each(blocs, function (bloc) {
      each(bloc.querySelectorAll('.es-point'), function (p) {
        p.hidden = false;
        p.addEventListener('click', function () { couche(bloc, p.getAttribute('data-couche')); });
      });
      each(bloc.querySelectorAll('.es-couche h4 button'), function (b) {
        b.addEventListener('click', function () { couche(bloc, b.closest('.es-couche').getAttribute('data-couche')); });
      });
      couche(bloc, 0);
    });
    var bascule = at.querySelector('[data-bascule]');
    if (!bascule) return;
    bascule.hidden = false;
    function vue(id, adresse) {
      each(bascule.querySelectorAll('button'), function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-vue') === id ? 'true' : 'false'); });
      each(blocs, function (bl) { bl.hidden = bl.getAttribute('data-vue-bloc') !== id; });
      if (adresse && history.replaceState) history.replaceState(null, '', '#' + id);
    }
    each(bascule.querySelectorAll('button'), function (b) {
      b.addEventListener('click', function () { vue(b.getAttribute('data-vue'), true); });
    });
    var h = ''; try { h = decodeURIComponent(location.hash.slice(1)); } catch (e) { h = ''; }
    var depart = at.querySelector('[data-vue-bloc="' + h.replace(/[^\w-]/g, '') + '"]');
    vue(depart ? h : blocs[0].getAttribute('data-vue-bloc'), false);
    each(document.querySelectorAll('a[href*="#"]'), function (a) {
      var cible = a.getAttribute('href').split('#')[1];
      if (cible && at.querySelector('[data-vue-bloc="' + cible.replace(/[^\w-]/g, '') + '"]') && a.pathname === location.pathname) {
        a.addEventListener('click', function () { vue(cible, false); });
      }
    });
  });
  each(document.querySelectorAll('[data-quiz]'), function (qz) {
    var qs = qz.querySelectorAll('.es-q'), res = qz.querySelector('[data-resume]'), barre = qz.querySelector('.es-progression span');
    if (!qs.length || !res) return;
    qz.classList.add('js-quiz');
    var rep = [];
    function montrer(i) { each(qs, function (q, k) { q.hidden = k !== i; }); }
    each(qs, function (q, i) {
      each(q.querySelectorAll('button'), function (b) {
        b.addEventListener('click', function () {
          rep[i] = b.textContent;
          barre.style.width = ((i + 1) / qs.length * 100) + '%';
          if (i + 1 < qs.length) { montrer(i + 1); var s = qs[i + 1].querySelector('button'); if (s) s.focus(); }
          else {
            montrer(-1);
            var ul = res.querySelector('ul'); ul.textContent = '';
            rep.forEach(function (r, k) {
              var li = document.createElement('li'), b2 = document.createElement('strong');
              b2.textContent = qs[k].getAttribute('data-etiquette') + ' : '; li.appendChild(b2); li.appendChild(document.createTextNode(r)); ul.appendChild(li);
            });
            res.hidden = false; res.querySelector('[tabindex]').focus();
          }
        });
      });
    });
    qz.querySelector('[data-recommencer]').addEventListener('click', function () {
      rep = []; res.hidden = true; barre.style.width = '0'; montrer(0); qs[0].querySelector('button').focus();
    });
    montrer(0);
  });
})();
(function () {
  var racine = document.documentElement, contenu = document.getElementById('contenu');
  var reduit = window.matchMedia ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  var plans = document.querySelectorAll('[data-plan]');
  var zones = [], fondus = [];
  function versLineaire(v) { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }
  function versSrgb(v) { v = Math.max(0, Math.min(1, v)); return Math.round(255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055)); }
  function lireCouleur(texte) {
    var m = /^#([0-9a-f]{6})$/i.exec((texte || '').trim());
    if (!m) return null;
    var n = parseInt(m[1], 16), r = versLineaire(n >> 16), g = versLineaire((n >> 8) & 255), b = versLineaire(n & 255);
    var l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
    var mm = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
    var s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
    var c = { L: 0.2104542553 * l + 0.7936177850 * mm - 0.0040720468 * s,
              a: 1.9779984951 * l - 2.4285922050 * mm + 0.4505937099 * s,
              b: 0.0259040371 * l + 0.7827717662 * mm - 0.8086757660 * s };
    c.sombre = luminance(c) < 0.18;
    return c;
  }
  function versRgbLineaire(c) {
    var l = Math.pow(c.L + 0.3963377774 * c.a + 0.2158037573 * c.b, 3);
    var m = Math.pow(c.L - 0.1055613458 * c.a - 0.0638541728 * c.b, 3);
    var s = Math.pow(c.L - 0.0894841775 * c.a - 1.2914855480 * c.b, 3);
    return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
            -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
            -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s];
  }
  function luminance(c) { var v = versRgbLineaire(c).map(function (x) { return Math.max(0, Math.min(1, x)); }); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; }
  function versHex(c) { return '#' + versRgbLineaire(c).map(function (x) { return (256 + versSrgb(x)).toString(16).slice(1); }).join(''); }
  function teintee(el) { return el.classList.contains('teinte') ? el : el.querySelector(':scope > .teinte[data-teinte]'); }
  function teinteDe(e) { return e.style.getPropertyValue('--teinte-section') || getComputedStyle(e).getPropertyValue('--teinte-section'); }
  var aTeintes = !!(contenu && contenu.querySelector(':scope > .teinte[data-teinte], :scope > .repli > .teinte[data-teinte]'));
  function preparerZones() {
    var parDefaut = lireCouleur(getComputedStyle(contenu).getPropertyValue('--fond'));
    Array.prototype.forEach.call(contenu.children, function (el) {
      if (/^(SCRIPT|TEMPLATE|STYLE|LINK)$/.test(el.tagName)) return;
      if (el.classList.contains('fondu')) { fondus.push({ el: el }); return; }
      var t = teintee(el);
      var sous = t ? t.querySelectorAll('[data-teinte-sous]') : [];
      if (sous.length) {
        Array.prototype.forEach.call(sous, function (e, k) {
          zones.push({ el: e, t: k ? null : t, bloc: el, premier: k === 0, dernier: k === sous.length - 1,
                       c: lireCouleur(teinteDe(e)) });
        });
        return;
      }
      zones.push({ el: el, t: t, c: t ? lireCouleur(teinteDe(t)) : parDefaut });
    });
    if (zones.some(function (z) { return !z.c; })) zones = [];
    if (!zones.length) fondus = [];
  }
  var vues = [];
  var hauteur = 0;
  function mesurer() {
    var y = window.scrollY;
    hauteur = window.innerHeight;
    zones.forEach(function (z) {
      var r = z.el.getBoundingClientRect(); z.haut = r.top + y; z.bas = r.bottom + y;
      if (z.bloc && z.bas > z.haut) { var rb = z.bloc.getBoundingClientRect(); if (z.premier) z.haut = rb.top + y; if (z.dernier) z.bas = rb.bottom + y; }
    });
    var rendues = [], propres = [];
    zones.forEach(function (z) {
      z.rangee = null; z.cVue = null;
      if (!(z.bas > z.haut)) return;
      var p = rendues[rendues.length - 1];
      if (p && z.bloc && p.bloc === z.bloc && z.haut < p.bas) { p.bas = Math.max(p.bas, z.bas); (p.rangee = p.rangee || [p]).push(z); return; }
      rendues.push(z);
    });
    rendues.forEach(function (z) { z.centre = (z.haut + z.bas) / 2; });
    for (var i = 0; i < rendues.length; i++) {
      if (!rendues[i].c.sombre) continue;
      var k = i; while (k + 1 < rendues.length && rendues[k + 1].c.sombre) k++;
      if (i > 0 && k + 1 < rendues.length && rendues[k].bas - rendues[i].haut < hauteur) propres = propres.concat(rendues.slice(i, k + 1));
      i = k;
    }
    zones.forEach(function (z) { z.propre = propres.indexOf(z) >= 0; });
    vues = rendues.filter(function (z) { return propres.indexOf(z) < 0; });
    if (!vues.length) vues = zones.slice(0, 1);
    fondus.forEach(function (f) { var r = f.el.getBoundingClientRect(); f.haut = r.top + y; f.bas = r.bottom + y; });
    vues.forEach(function (z, i) {
      z.seuil = null;
      if (!i || vues[i - 1].c.sombre === z.c.sombre) return;
      var A = vues[i - 1];
      fondus.forEach(function (f) { if (f.haut >= A.centre && f.bas <= z.centre) z.seuil = (f.haut + f.bas) / 2; });
      if (z.seuil === null) z.seuil = (A.bas + z.haut) / 2;
    });
    var cap = 0.75 * hauteur;
    fondus.forEach(function (f, j) {
      var avant = j ? fondus[j - 1].bas : 0, apres = j + 1 < fondus.length ? fondus[j + 1].haut : Infinity;
      f.hv = Math.round(Math.max(0, Math.min(cap, f.haut - avant))) + 'px'; f.bv = Math.round(Math.max(0, Math.min(cap, apres - f.bas))) + 'px';
    });
  }
  function ecrireMesure() {
    zones.forEach(function (z) { if (z.t) z.t.classList.toggle('teinte-propre', z.propre); });
    fondus.forEach(function (f) {
      if (f.h !== f.hv) { f.el.style.setProperty('--fondu-haut', f.hv); f.h = f.hv; }
      if (f.b !== f.bv) { f.el.style.setProperty('--fondu-bas', f.bv); f.b = f.bv; }
    });
  }
  function suivreRangees() {
    vues.forEach(function (z) {
      if (!z.rangee) return;
      var sc = z.el.parentElement;
      if (!sc || sc.scrollWidth <= sc.clientWidth + 1) { z.cVue = null; return; }
      var rs = sc.getBoundingClientRect(), m = rs.left + rs.width / 2;
      var cx = z.rangee.map(function (e) { var r = e.el.getBoundingClientRect(); return r.left + r.width / 2; });
      var n = cx.length, i;
      if (reduit.matches) {
        var k = 0; for (i = 1; i < n; i++) if (Math.abs(cx[i] - m) < Math.abs(cx[k] - m)) k = i;
        z.cVue = z.rangee[k].c; return;
      }
      if (m <= cx[0]) { z.cVue = z.rangee[0].c; return; }
      for (i = 0; i < n - 1 && cx[i + 1] <= m; i++) {}
      if (i === n - 1) { z.cVue = z.rangee[i].c; return; }
      var A = z.rangee[i].c, B = z.rangee[i + 1].c;
      if (A.sombre !== B.sombre) { z.cVue = m < (cx[i] + cx[i + 1]) / 2 ? A : B; return; }
      var t = (m - cx[i]) / (cx[i + 1] - cx[i]); t = t * t * (3 - 2 * t);
      z.cVue = melange(A, B, t);
    });
  }
  function cz(z) { return z.cVue || z.c; }
  function teinteA(m) {
    var zones = vues, n = zones.length, i;
    if (reduit.matches) {
      for (i = n - 1; i > 0 && (zones[i].seuil !== null ? zones[i].seuil : zones[i].haut) > m; i--) {}
      return cz(zones[i]);
    }
    if (m <= zones[0].centre) return cz(zones[0]);
    for (i = 0; i < n - 1 && zones[i + 1].centre <= m; i++) {}
    if (i === n - 1) return cz(zones[i]);
    var A = zones[i], B = zones[i + 1], cA = cz(A), cB = cz(B);
    if (cA.sombre !== cB.sombre) return m < (B.seuil !== null ? B.seuil : (A.bas + B.haut) / 2) ? cA : cB;
    if (B.centre <= A.centre) return cB;
    var t = (m - A.centre) / (B.centre - A.centre); t = t * t * (3 - 2 * t);
    t = Math.round(t * 24) / 24;
    return melange(cA, cB, t);
  }
  function melange(A, B, t) { return { L: A.L + (B.L - A.L) * t, a: A.a + (B.a - A.a) * t, b: A.b + (B.b - A.b) * t, sombre: A.sombre }; }
  var hexEnCours = '', sombreEnCours = null, retrait = 0;
  function peindre(y) {
    var c = teinteA(y + hauteur / 2), hex = versHex(c), sombre = luminance(c) < 0.18;
    if (sombre !== sombreEnCours) {
      racine.classList.add('teinte-bascule'); clearTimeout(retrait);
      retrait = setTimeout(function () { requestAnimationFrame(function () { racine.classList.remove('teinte-bascule'); }); }, 120);
    }
    if (hex !== hexEnCours) { racine.style.setProperty('--teinte', hex); hexEnCours = hex; }
    if (sombre !== sombreEnCours) {
      if (sombre) racine.setAttribute('data-teinte', 'sombre'); else racine.removeAttribute('data-teinte');
      sombreEnCours = sombre;
    }
  }
  function lirePlans() {
    var h = hauteur, valeurs = [];
    Array.prototype.forEach.call(plans, function (pl) {
      var r = pl.getBoundingClientRect();
      if (r.bottom < -h || r.top > 2 * h) return;
      valeurs.push([pl, Math.max(0, Math.min(1, (h - r.top) / (r.height + h))).toFixed(3)]);
    });
    return valeurs;
  }
  var ouverture = document.querySelector('.ouverture-photos'), parallaxe = false;
  var large = window.matchMedia ? matchMedia('(min-width: 961px)') : { matches: false };
  function regler() {
    var avant = parallaxe;
    parallaxe = !!ouverture && !reduit.matches && large.matches;
    racine.classList.toggle('parallaxe', parallaxe);
    if (avant && !parallaxe) ouverture.style.transform = '';
  }
  regler();
  if (!aTeintes && !plans.length && !ouverture) return;
  var demande = false, aMesurer = true, pret = false, classes = false, aHauteur = true;
  function maj() {
    demande = false;
    if (aHauteur) { aHauteur = false; hauteur = window.innerHeight; }
    if (!pret) { pret = true; if (aTeintes) preparerZones(); }
    var mesure = zones.length && aMesurer;
    if (mesure) { mesurer(); aMesurer = false; }
    if (zones.length) suivreRangees();
    var y = window.scrollY, valeurs = plans.length && !reduit.matches ? lirePlans() : [];
    if (zones.length && !classes) {
      classes = true;
      racine.classList.add('teintes-continues');
      if (fondus.length) racine.classList.add('teintes-fondues');
    }
    if (mesure) ecrireMesure();
    if (zones.length) peindre(y);
    valeurs.forEach(function (v) { v[0].style.setProperty('--p', v[1]); });
    if (parallaxe && y < hauteur) ouverture.style.transform = 'translateY(' + (y * 0.28) + 'px)';
  }
  function planifier() { if (!demande) { demande = true; requestAnimationFrame(maj); } }
  function remesurer() { aMesurer = true; planifier(); }
  var suivi = 'ResizeObserver' in window ? new ResizeObserver(function () { aMesurer = true; maj(); }) : null;
  function apres() {
    aMesurer = true;
    if (!suivi) { planifier(); return; }
    suivi.unobserve(document.body); suivi.observe(document.body);
  }
  addEventListener('scroll', planifier, { passive: true, capture: true });
  addEventListener('resize', function () { aHauteur = true; regler(); apres(); });
  if (reduit.addEventListener) reduit.addEventListener('change', function () { regler(); remesurer(); });
  if (large.addEventListener) large.addEventListener('change', function () { regler(); planifier(); });
  if (suivi) suivi.observe(document.body); else planifier();
  if (aTeintes) addEventListener('load', apres);
})();
(function () {
  var NS = 'http://www.w3.org/2000/svg';
  var reduit = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  var serie = 0;
  function noeud(nom, attrs, parent) {
    var n = document.createElementNS(NS, nom);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  }
  function html(nom, classe, texte, parent) {
    var n = document.createElement(nom);
    if (classe) n.className = classe;
    if (texte) n.textContent = texte;
    if (parent) parent.appendChild(n);
    return n;
  }
  function plat(n) { return Math.round(n * 100) / 100; }
  function dessiner(svg, forme, f) {
    var L = f.L, B = f.B, E = f.E, s = (E - L) / 2, r = forme === 'centre' ? 6 : 3;
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    var haut = forme === 'cercle' ? E : forme === 'rotation' ? Math.sqrt(L * L + B * B) : B;
    var vw = Math.max(E / .82, (haut / .83) * 4 / 3), vh = vw * 3 / 4;
    svg.setAttribute('viewBox', plat(-vw / 2) + ' ' + plat(-vh / 2) + ' ' + plat(vw) + ' ' + plat(vh));
    svg.style.setProperty('--ak-s', plat(s));
    function rect(parent, cls, x, y, w, h, rx) { return noeud('rect', { 'class': cls, x: plat(x), y: plat(y), width: plat(w), height: plat(h), rx: rx || 0 }, parent); }
    function groupe(cls, extra) { var g = noeud('g', { 'class': 'ak-mv ' + cls }, svg); if (extra) g.style.setProperty('--ak-delai', extra); return g; }
    if (forme === 'cercle') {
      var R = E / 2, h = B / 2, x = Math.sqrt(R * R - h * h);
      svg.style.setProperty('--ak-s', plat(R - h + .8));
      noeud('path', { 'class': 'ak-r', d: 'M' + plat(x) + ',' + plat(h) + ' A' + plat(R) + ',' + plat(R) + ' 0 0 1 ' + plat(-x) + ',' + plat(h) + ' Z' }, groupe('ak-h'));
      noeud('path', { 'class': 'ak-r', d: 'M' + plat(-x) + ',' + plat(-h) + ' A' + plat(R) + ',' + plat(R) + ' 0 0 1 ' + plat(x) + ',' + plat(-h) + ' Z' }, groupe('ak-b'));
      noeud('path', { 'class': 'ak-p', d: 'M' + plat(-x) + ',' + plat(-h) + ' L' + plat(x) + ',' + plat(-h) + ' A' + plat(R) + ',' + plat(R) + ' 0 0 1 ' + plat(x) + ',' + plat(h) + ' L' + plat(-x) + ',' + plat(h) + ' A' + plat(R) + ',' + plat(R) + ' 0 0 1 ' + plat(-x) + ',' + plat(-h) + ' Z' }, svg);
    } else if (forme === 'centre') {
      rect(groupe('ak-centre'), 'ak-r', -s, -B / 2, s * 2, B, 0);
      rect(groupe('ak-demi-g'), 'ak-p', -L / 2, -B / 2, L / 2, B, r);
      rect(groupe('ak-demi-d'), 'ak-p', 0, -B / 2, L / 2, B, r);
    } else {
      var seconde = forme === 'separees' ? ' ak-g-second' : '';
      rect(groupe('ak-d'), 'ak-r', L / 2, -B / 2, s, B, 1);
      rect(groupe('ak-g' + seconde), 'ak-r', -L / 2 - s, -B / 2, s, B, 1);
      rect(groupe(forme === 'rotation' ? 'ak-tourne' : ''), 'ak-p', -L / 2, -B / 2, L, B, r);
    }
  }
  function monter(bloc) {
    var table = bloc.querySelector('table[data-formats-akante]');
    if (!table) return;
    var formats = [];
    Array.prototype.forEach.call(table.querySelectorAll('tbody tr[data-ak-format]'), function (tr) {
      var n = tr.getAttribute('data-ak-format').split(' ').map(Number);
      if (n.length !== 3 || n.some(function (v) { return !(v > 0); }) || !tr.cells[1]) return;
      formats.push({ L: n[0], B: n[1], E: n[2], ferme: tr.cells[0].textContent.trim(), ouvert: tr.cells[1].textContent.trim() });
    });
    var forme = bloc.getAttribute('data-ak-forme'), nom = bloc.getAttribute('data-ak-modele') || 'la table';
    if (!formats.length || !document.createElementNS) return;
    var id = 'ak-schema-' + (++serie), choix = 0, ouvert = false;
    var voir = html('button', 'ak-voir', 'Voir l’ouverture', bloc);
    voir.type = 'button';
    voir.setAttribute('aria-expanded', 'false');
    voir.setAttribute('aria-controls', id);
    var panneau = html('div', 'ak-panneau', '', bloc);
    panneau.id = id;
    panneau.hidden = true;
    var groupeFormats = null;
    if (formats.length > 1) {
      groupeFormats = html('fieldset', 'ak-formats', '', panneau);
      html('legend', '', 'Format à montrer', groupeFormats);
      var liste = html('div', '', '', groupeFormats);
      formats.forEach(function (f, i) {
        var label = html('label', '', '', liste), radio = html('input', '', '', label);
        radio.type = 'radio'; radio.name = id + '-format'; radio.checked = i === 0;
        radio.addEventListener('change', function () { if (radio.checked) { choix = i; afficher(true); } });
        html('span', '', f.ferme, label);
      });
    }
    var vue = html('div', 'ak-vue', '', panneau);
    var svg = noeud('svg', { role: 'img', focusable: 'false' }, vue);
    var mesure = html('p', 'ak-mesure', '', panneau), mf = html('span', '', '', mesure), mo = html('span', '', '', mesure);
    html('p', 'ak-note', 'Schéma indicatif, vue de dessus : le mouvement est simplifié.', panneau);
    var actions = html('div', 'ak-actions', '', panneau);
    var rejouer = html('button', 'ak-rejouer', '', actions), retour = html('button', 'ak-retour', 'Revenir aux dimensions', actions);
    rejouer.type = retour.type = 'button';
    var annonce = html('p', 'visuellement-cache', '', panneau);
    annonce.setAttribute('role', 'status');
    function etat(e) { vue.setAttribute('data-etat', e); }
    function libelle() {
      rejouer.textContent = reduit.matches ? (vue.getAttribute('data-etat') === 'ouverte' ? 'Voir la table fermée' : 'Voir la table ouverte') : 'Revoir l’ouverture';
    }
    function afficher(dire) {
      var f = formats[choix];
      dessiner(svg, forme, f);
      svg.setAttribute('aria-label', 'Schéma de la table ' + nom + ' vue de dessus : fermée ' + f.ferme + ', ouverte ' + f.ouvert + '.');
      mf.textContent = 'Fermée : ' + f.ferme;
      mo.textContent = 'Ouverte : ' + f.ouvert;
      vue.classList.add('ak-sans-mouvement');
      etat('fermee');
      void svg.getBoundingClientRect();
      if (!reduit.matches) {
        vue.classList.remove('ak-sans-mouvement');
        etat('ouverte');
      } else vue.classList.remove('ak-sans-mouvement');
      libelle();
      if (dire) annonce.textContent = 'Schéma de la table ' + nom + ', ' + (reduit.matches ? 'fermée ' + f.ferme : 'ouverture de ' + f.ferme + ' à ' + f.ouvert) + '.';
    }
    function cadrer(debut, fin, commande) {
      var style = getComputedStyle(document.documentElement);
      var haut = parseFloat(style.scrollPaddingTop) || 0;
      var bas = window.innerHeight - (parseFloat(style.scrollPaddingBottom) || 0);
      var a = debut.getBoundingClientRect().top - haut;
      var b = fin.getBoundingClientRect().bottom - bas;
      var delta = b > a ? (commande === debut ? a : b) : Math.min(a, Math.max(0, b));
      if (Math.abs(delta) > 1) window.scrollBy({ top: delta, behavior: 'instant' });
    }
    function basculer() {
      cadrer(vue, rejouer, rejouer);
      if (reduit.matches) {
        var f = formats[choix], ouvre = vue.getAttribute('data-etat') !== 'ouverte';
        etat(ouvre ? 'ouverte' : 'fermee');
        libelle();
        annonce.textContent = 'Table ' + nom + (ouvre ? ' ouverte : ' + f.ouvert : ' fermée : ' + f.ferme) + '.';
      } else afficher(true);
    }
    function ouvrir() {
      ouvert = true;
      panneau.hidden = false;
      voir.setAttribute('aria-expanded', 'true');
      afficher(true);
      cadrer(voir, retour, voir);
    }
    function fermer() {
      ouvert = false;
      panneau.hidden = true;
      voir.setAttribute('aria-expanded', 'false');
      annonce.textContent = '';
    }
    voir.addEventListener('click', function () { if (ouvert) fermer(); else ouvrir(); });
    rejouer.addEventListener('click', basculer);
    retour.addEventListener('click', function () {
      fermer();
      voir.focus({ preventScroll: true });
      cadrer(table, voir, voir);
    });
    var change = function () { if (ouvert) afficher(false); else libelle(); };
    if (reduit.addEventListener) reduit.addEventListener('change', change); else if (reduit.addListener) reduit.addListener(change);
  }
  Array.prototype.forEach.call(document.querySelectorAll('.ak-ouverture'), monter);
})();
