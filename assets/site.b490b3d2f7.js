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
    var barre = [entete.querySelector('.entete-barre a.logo'), entete.querySelector('.entete-catalogue:not([hidden])'),
                 entete.querySelector('.entete-actions .entete-magasin')].filter(visible);
    barre.push(bouton);
    return barre.concat(entrees().filter(function (e) { return barre.indexOf(e) < 0; }));
  }
  function regler(ouvert, rendre) {
    var etait = entete.classList.contains('menu-ouvert');
    entete.classList.toggle('menu-ouvert', ouvert);
    document.documentElement.classList.toggle('menu-ouvert-page', ouvert);
    bouton.setAttribute('aria-expanded', ouvert ? 'true' : 'false');
    if (texte) texte.textContent = ouvert ? 'Fermer' : 'Menu';
    dehors.forEach(function (s) {
      Array.prototype.forEach.call(document.querySelectorAll(s), function (e) {
        if (ouvert) e.setAttribute('inert', ''); else e.removeAttribute('inert');
      });
    });
    if (ouvert && !etait) { var l = entrees(); if (l.length) l[0].focus(); }
    if (!ouvert && etait && rendre) bouton.focus();
  }
  bouton.addEventListener('click', function () { regler(!entete.classList.contains('menu-ouvert'), true); });
  nav.addEventListener('click', function (e) { if (e.target.closest('a[href]')) regler(false, false); });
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
  var pixel = bandeau && bandeau.getAttribute('data-pixel');
  var version = bandeau && bandeau.getAttribute('data-version');
  var production = ['fony.be', 'www.fony.be'].indexOf(location.hostname) > -1;
  var choixPage = null;
  function lire() {
    if (choixPage) return choixPage;
    try {
      var c = JSON.parse(localStorage.getItem(CLE) || 'null');
      if (c && (c.choix === 'accepte' || c.choix === 'refuse') && Date.now() - c.le < DUREE && valable(c)) return c.choix;
    } catch (e) {}
    return null;
  }
  function valable(c) { return c.choix === 'refuse' || (c.pixel === pixel && c.version === version); }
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
  function echeance() {
    try { var c = JSON.parse(localStorage.getItem(CLE) || 'null'); return c ? c.le + DUREE : 0; } catch (e) { return 0; }
  }
  var actif = false, sdk = false, initie = false;
  var minuterie = null;
  function planifier() {
    clearTimeout(minuterie);
    minuterie = setTimeout(function () { aligner(); }, Math.min(Math.max(echeance() - Date.now(), 0) + 1000, 2147483647));
  }
  function charger() {
    if (actif || !pixel || choixPage) return;
    actif = true;
    planifier();
    if (!production) { fonyMeta('PageView'); return; }
    if (sdk) {
      window.fbq('consent', 'grant');
      if (!initie) { window.fbq('set', 'autoConfig', false, pixel); window.fbq('init', pixel); initie = true; }
      fonyMeta('PageView');
      return;
    }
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
  var fonyMeta = window.fonyMeta = function (evenement, details) {
    if (!actif) return;
    if (lire() !== 'accepte') { aligner(); return; }
    if (production && window.fbq) window.fbq('track', evenement, details || {});
    else { fonyMeta.journal.push([evenement, details || {}]); if (window.console) console.info('[pixel Meta, aperçu] ' + evenement, details || {}); }
  };
  fonyMeta.journal = [];
  fonyMeta.accepte = function () { return actif && lire() === 'accepte'; };
  if (!bandeau || !pixel) {
    try { localStorage.removeItem(CLE); } catch (e) {}
    effacerCookies();
    return;
  }
  function effacerCookies() {
    if (!production) return;
    try {
      ['_fbp', '_fbc'].forEach(function (nom) {
        ['', location.hostname, '.fony.be'].forEach(function (d) {
          document.cookie = nom + '=; Max-Age=0; path=/' + (d ? '; domain=' + d : '');
        });
      });
    } catch (e) {}
  }
  function lireStocke() {
    try {
      var c = JSON.parse(localStorage.getItem(CLE) || 'null');
      return c && (c.choix === 'accepte' || c.choix === 'refuse') && Date.now() - c.le < DUREE && valable(c) ? c.choix : null;
    } catch (e) { return 'illisible'; }
  }
  var saisie = false;
  ['input', 'change', 'click'].forEach(function (t) {
    document.addEventListener(t, function (e) {
      if (e.isTrusted && e.target.closest && e.target.closest(t === 'click' ? '[data-quiz] button' : '[data-formulaire]')) saisie = true;
    }, true);
  });
  function saisieEnCours() { return saisie; }
  var recharge = false;
  function retirer(explicite) {
    if (explicite || accordBrut() !== 'accepte') effacerCookies();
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
      if (!window.fbq.callMethod && window.fbq.queue) { window.fbq.queue.length = 0; initie = false; }
      window.fbq('consent', 'revoke');
    } catch (e) {}
    if (nonEcarte) { avertir(); return; }
    if (!saisieEnCours()) { recharge = true; location.reload(); }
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
      var cle = 'fony.cookies.vu.' + pixel + '.' + version;
      if (sessionStorage.getItem(cle)) return false;
      sessionStorage.setItem(cle, '1');
    } catch (e) {}
    return true;
  }
  function montrer() {
    avantOuverture = document.activeElement;
    bandeau.hidden = false;
  }
  function cacher() {
    gerer = false;
    bandeau.hidden = true;
    if (avantOuverture && avantOuverture.focus && document.contains(avantOuverture)) avantOuverture.focus({ preventScroll: true });
    avantOuverture = null;
  }
  Array.prototype.forEach.call(bandeau.querySelectorAll('[data-consentement-choix]'), function (b) {
    b.addEventListener('click', function () {
      var choix = b.getAttribute('data-consentement-choix');
      var garde = ecrire(choix);
      if (choix === 'refuse' && !garde && canal) try { canal.postMessage({ choix: 'refuse', le: Date.now() }); } catch (e) {}
      cacher();
      if (choix === 'accepte') { if (garde) charger(); } else retirer(true);
    });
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
    if (!bandeau || !pixel) return;
    var choix = lire();
    if (choix === 'accepte') { if (!gerer) bandeau.hidden = true; charger(); if (actif) planifier(); return; }
    retirer(choix === 'refuse');
    if (choix === 'refuse') { if (!gerer) bandeau.hidden = true; } else if (bandeau.hidden && !recharge && premiereFois()) montrer();
  }
  var canal = null;
  try { canal = new BroadcastChannel('fony-cookies'); } catch (e) {}
  if (canal) canal.onmessage = function (e) {
    if (!e.data || e.data.choix !== 'refuse' || dateChoix() > e.data.le) return;
    choixPage = 'refuse';
    gerer = false;
    if (!bandeau.hidden && !averti) bandeau.hidden = true;
    retirer(true);
  };
  addEventListener('storage', function (e) { if (e.key === CLE || e.key === null) { choixPage = null; gerer = false; aligner(); } });
  var visibleAvantDepart = false;
  addEventListener('pagehide', function () { visibleAvantDepart = !bandeau.hidden; });
  addEventListener('pageshow', function (e) {
    if (!e.persisted) return;
    if (visibleAvantDepart && !bandeau.hidden && !gerer && !averti && !lire()) bandeau.hidden = true;
    var avant = actif;
    aligner();
    if (avant && actif) fonyMeta('PageView');
  });
  document.addEventListener('visibilitychange', function () { if (!document.hidden) aligner(); });
  function clic(e) {
    if (e.type === 'auxclick' && e.button !== 1) return;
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
  else { effacerCookies(); if (!choix && premiereFois()) montrer(); }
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
  var b = document.querySelector('[data-s2-bandeau]'); if (!b) return;
  var fin = document.querySelector('[data-s2-fin]') || document.querySelector('.pied');
  if (fin) fin = fin.querySelector('a[href^="tel:"],a[href^="https://wa.me"]') || fin;
  var formulaires = document.querySelectorAll('main form');
  var etroit = window.matchMedia('(max-width:960px)');
  var saisie = false, vu = null, attente = false, gene = null;
  function ouvertureGenee() {
    if (gene !== null) return gene;
    gene = false;
    var bas = window.innerHeight - 12, haut = bas - 52, l = window.innerWidth;
    for (var i = 0; i < 36 && !gene; i++) {
      var pile = document.elementsFromPoint(16 + (l - 32) * (i % 12) / 11, haut - 6 + 26 * Math.floor(i / 12));
      for (var k = 0; k < pile.length && !gene; k++) {
        var e = pile[k];
        if (e.closest('.s2-bandeau,.consentement,.entete')) continue;
        if (e.closest('h1') || (e.closest('main') && e.closest('.bouton,.s2-bouton'))) gene = true;
      }
    }
    return gene;
  }
  b.hidden = false; b.classList.add('s2-pret');
  function etat() {
    attente = false;
    var vv = window.visualViewport, clavier = saisie || !!(vv && vv.scale <= 1.01 && vv.height < window.innerHeight * .72);
    var haut = fin ? fin.getBoundingClientRect().top : Infinity;
    var montrer = etroit.matches && !clavier && haut > window.innerHeight - 40 && haut + window.scrollY - window.innerHeight > window.innerHeight / 2;
    if (montrer && window.scrollY < 24 && ouvertureGenee()) montrer = false;
    for (var i = 0; montrer && i < formulaires.length; i++) { var r = formulaires[i].getBoundingClientRect(); if (r.top < window.innerHeight && r.bottom > 0) montrer = false; }
    if (montrer !== vu) { vu = montrer; b.classList.toggle('s2-visible', montrer); document.documentElement.classList.toggle('bandeau-monte', montrer); }
  }
  function demander() { if (!attente) { attente = true; requestAnimationFrame(etat); } }
  window.addEventListener('scroll', demander, { passive: true });
  window.addEventListener('resize', function () { gene = null; demander(); }); window.addEventListener('load', function () { gene = null; demander(); });
  document.addEventListener('focusin', function (e) { saisie = /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) && e.target.type !== 'checkbox' && e.target.type !== 'radio'; demander(); });
  document.addEventListener('focusout', function () { saisie = false; demander(); });
  if (window.visualViewport) visualViewport.addEventListener('resize', demander);
  etat();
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
  document.addEventListener('pointerdown', function (e) { charger(cible(e)); }, { passive: true });
  document.addEventListener('pointerover', function (e) {
    if (e.pointerType !== 'mouse') return;
    var h = cible(e); clearTimeout(minuteur);
    if (h) minuteur = setTimeout(function () { charger(h); }, 120);
  }, { passive: true });
  document.addEventListener('pointerout', function () { clearTimeout(minuteur); }, { passive: true });
})();
(function () {
  var lignes = document.querySelectorAll('[data-horaires] [data-jours]'); if (!lignes.length) return;
  var jour; try { jour = new Intl.DateTimeFormat('en-US', { weekday: 'long', timeZone: 'Europe/Brussels' }).format(new Date()); } catch (e) { return; }
  Array.prototype.forEach.call(lignes, function (l) {
    if ((' ' + l.getAttribute('data-jours') + ' ').indexOf(' ' + jour + ' ') < 0) return;
    l.classList.add('aujourdhui');
    var dt = l.querySelector('dt'), m = document.createElement('span');
    m.className = 'pratique-auj'; m.textContent = 'aujourd’hui'; dt.appendChild(m);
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
    if (interet && pieces[projet]) interet.value = pieces[projet];
    var message = f.querySelector('textarea[name=message]'), modele = null, demande = null;
    try { var q = new URLSearchParams(location.search); modele = q.get('modele'); demande = q.get('demande'); } catch (e) {}
    if (message && modele && !message.value.trim()) {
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
        if (!(window.fonyMeta && window.fonyMeta.accepte())) return;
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
    if (Date.now() - m.le < 3600000 && window.fonyMeta) window.fonyMeta('Lead', { content_name: m.type });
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
  if (!document.querySelector('details.repli')) return;
  function ouvrir() {
    var id; try { id = decodeURIComponent(location.hash.slice(1)); } catch (e) { return; } if (!id) return;
    var c = document.getElementById(id), d = c && c.closest ? c.closest('details.repli') : null;
    if (d && !d.open) { d.open = true; c.scrollIntoView(); }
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
  var lien = document.querySelector('[data-retour]');
  if (lien) {
    var d = '';
    try { d = new URL(document.referrer); } catch (e) { d = null; }
    if (d && d.origin === location.origin && d.pathname !== location.pathname && history.length > 1) {
      var t = lien.querySelector('[data-retour-texte]'); if (t) t.textContent = 'Retour à ma sélection';
      lien.addEventListener('click', function (e) {
        if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault(); history.back();
      });
    }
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
      l.forEach(function (x) { x[0].ecrire(x[1]); });
    });
    listes.forEach(function (l) { ro.observe(l); });
  } else listes.forEach(function (l) { l._catalogue.ecrire(l._catalogue.lire()); });
})();
(function () {
  var main = document.querySelector('main[class*="ambiance-"]');
  if (!document.querySelector('.es-barre')) return;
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
