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
  var precedente;
  function actualiser() {
    var source = document.querySelector('[data-soldes]'); if (!source) return;
    var d = (source.getAttribute('data-soldes') || '').split(' '); if (d.length !== 3) return;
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
    var phase = jour < d[0] ? 'avant' : jour < d[1] ? 'annonce' : jour <= d[2] ? 'encours' : 'apres';
    Array.prototype.forEach.call(document.querySelectorAll('[data-soldes-phase]'), function (e) {
      e.hidden = (' ' + e.getAttribute('data-soldes-phase') + ' ').indexOf(' ' + phase + ' ') < 0;
    });
    document.documentElement.setAttribute('data-soldes-etat', phase);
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
  'use strict';
  var photos = 'a[href]:is(.s2-carte:not(.s2-carte--texte),.s2-cadre[data-s2-photo],.entree)';
  var commandes = [
    photos,
    'button:not(.carte-produit)', 'summary', '[role="button"]', '[role="tab"]',
    'input:is([type="submit"],[type="button"],[type="reset"],[type="image"])',
    'a[href]:is(.bouton,.s2-bouton,.s2-lien,.lien-fleche,.hab-choix,.hab-long,.hab-autre)',
    'a[href]:is(.action-principale,.action-secondaire,.sc-action,.sc-fiche,.avis-etoiles-lien)',
    'a[href]:is(.entete-catalogue,.entete-magasin,.logo,.pied-logo,.s2-pilule)',
    ':is(.navigation,.entete-infos,.s2-bandeau,.catalogue-panneau,.moment-pieces,.partage) a[href]',
    ':is(.pied-reseaux,.s2-retour-haut,.s2-retour-info,.fiche-retour,.fiche-actions) a[href]'
  ].join(',');
  var cible, pointeur, touche, x, y;
  var options = {capture:true, passive:true};
  function fin() {
    if (!cible) return;
    if (cible.getAttribute('data-fony-appui') === 'accueil') cible.removeAttribute('data-appui');
    cible.removeAttribute('data-fony-appui');
    cible = pointeur = touche = null;
  }
  function debut(e) {
    var el = e.target;
    if (!(el instanceof Element) || el.closest('textarea,select,[contenteditable="true"]')) return;
    el = el.closest(commandes);
    if (!el || el.closest(':disabled,[aria-disabled="true"],[inert],[hidden]')) return;
    if (e.key === ' ' && el.matches('a[href]:not([role="button"])')) return;
    cible = el;
    if (el.matches('html[data-page="index"] .ouverture a.bouton[href="#pieces"]')) {
      el.setAttribute('data-appui', '');
      el.setAttribute('data-fony-appui', 'accueil');
    } else {
      el.setAttribute('data-fony-appui', el.matches(photos) ? 'photo' : '');
    }
  }
  if (window.PointerEvent) {
    document.addEventListener('pointerdown', function (e) {
      fin();
      if (!e.isPrimary || e.button !== 0) return;
      debut(e);
      if (!cible) return;
      pointeur = e.pointerId;
      x = e.clientX;
      y = e.clientY;
    }, options);
    document.addEventListener('pointermove', function (e) {
      if (!cible || e.pointerId !== pointeur || e.pointerType === 'mouse') return;
      if (Math.hypot(e.clientX - x, e.clientY - y) > 10) fin();
    }, options);
    document.addEventListener('pointerout', function (e) {
      if (cible && e.pointerId === pointeur && !cible.contains(e.relatedTarget)) fin();
    }, options);
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (nom) {
      document.addEventListener(nom, function (e) {
        if (e.pointerId === pointeur) fin();
      }, options);
    });
  }
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') return fin();
    if (e.repeat || e.isComposing || e.ctrlKey || e.metaKey || e.altKey ||
        (e.key !== 'Enter' && e.key !== ' ')) return;
    fin();
    debut(e);
    if (cible) touche = e.key;
  }, options);
  document.addEventListener('keyup', function (e) {
    if (e.key === touche) fin();
  }, options);
  document.addEventListener('focusout', function () {
    if (touche) fin();
  }, options);
  window.addEventListener('blur', fin);
  window.addEventListener('pagehide', fin);
  document.addEventListener('visibilitychange', fin);
})();
(function () {
  var h = document.documentElement;
  document.addEventListener('keydown', function (e) { if (!e.metaKey && !e.ctrlKey && !e.altKey) h.classList.add('au-clavier'); }, true);
  document.addEventListener('pointerdown', function () { h.classList.remove('au-clavier'); }, true);
})();
(function () {
  var b = document.querySelector('[data-s2-bandeau]'); if (!b) return;
  var fin = document.querySelector('[data-s2-fin]') || document.querySelector('.pied');
  if (fin) fin = fin.querySelector('a[href^="tel:"],a[href^="https://wa.me"]') || fin;
  var formulaires = document.querySelectorAll('main form');
  var etroit = window.matchMedia('(max-width:960px)');
  var saisie = false, vu = null, replie = false, attente = false, gene = null, dernierY = window.scrollY, etaitRetiree = false;
  var enZoom = false;
  var rond = b.querySelector('.s2-bandeau-rond');
  function finirRemontee() { rond.classList.remove('s2-remonte'); }
  if (rond) {
    rond.addEventListener('animationend', finirRemontee);
    (rond.closest('a') || rond).addEventListener('pointerdown', finirRemontee, { passive: true });
  }
  function ouvertureGenee() {
    if (gene !== null) return gene;
    gene = false;
    var H = window.innerHeight, rb = b.getBoundingClientRect(), hautBarre = H - b.offsetHeight;
    if (!b.offsetHeight) return gene;
    var zones = [{ g: rb.left, d: rb.right, h: hautBarre - 4 }];
    if (rond) { var rr = rond.getBoundingClientRect(); zones.push({ g: rr.left - 9, d: rr.right + 9, h: hautBarre + (rr.top - rb.top) - 9 }); }
    var zone = document.querySelector('main') || document.body, l = zone.querySelectorAll('h1,a[href],button,summary,input,select,textarea,[role="button"]');
    for (var i = 0; i < l.length && !gene; i++) {
      var e = l[i], r = e.getBoundingClientRect();
      if (r.width < 2 || r.height < 2 || r.top >= H || r.bottom <= 0) continue;
      if (r.top >= hautBarre - 2 && !(e.classList.contains('bouton') && e.closest('.ouverture'))) continue;
      if (e.tagName !== 'H1' && (r.height > 96 || e.querySelector('img,picture,video'))) continue;
      if (e.closest('.s2-bandeau,.consentement,dialog,[hidden]')) continue;
      if (e.checkVisibility && !e.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) continue;
      for (var k = 0; k < zones.length && !gene; k++) { var z = zones[k]; if (r.bottom > z.h && r.right > z.g && r.left < z.d) gene = true; }
    }
    return gene;
  }
  function remesurer() { gene = null; demander(); }
  b.hidden = false; b.classList.add('s2-pret');
  var consentement = document.querySelector('[data-consentement]');
  function etat() {
    attente = false;
    var y = Math.max(0, window.scrollY), vv = window.visualViewport;
    if (vv && Math.abs(vv.scale - 1) > .01) { enZoom = true; return; }
    if (enZoom) {
      enZoom = false; dernierY = y; gene = null;
    }
    var d = y - dernierY;
    if (Math.abs(d) >= 10) {
      replie = d > 0 && y > 65;
      dernierY = y;
    }
    if (y <= 65) replie = false;
    if (b.contains(document.activeElement)) replie = false;
    var clavier = saisie || !!(vv && vv.scale <= 1.01 && vv.height < window.innerHeight * .72);
    var haut = fin ? fin.getBoundingClientRect().top : Infinity;
    var montrer = etroit.matches && !clavier && haut > window.innerHeight - 40 && haut + y - window.innerHeight > window.innerHeight / 2;
    if (consentement && !consentement.hidden) montrer = false;
    if (montrer && y < 24 && ouvertureGenee()) montrer = false;
    for (var i = 0; montrer && i < formulaires.length; i++) { var r = formulaires[i].getBoundingClientRect(); if (r.top < window.innerHeight && r.bottom > 0) montrer = false; }
    b.classList.toggle('s2-replie', montrer && replie);
    if (rond && (replie || !montrer)) finirRemontee();
    if (rond && montrer && !replie && etaitRetiree && !b.contains(document.activeElement) && !document.documentElement.classList.contains('au-clavier')
        && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      rond.classList.add('s2-remonte');
    }
    etaitRetiree = montrer && replie;
    var monte = montrer && !replie;
    if (monte !== vu) { vu = monte; document.documentElement.classList.toggle('bandeau-monte', monte); }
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
  function compter(nom) { try { if (window.goatcounter && goatcounter.count) goatcounter.count({ path: nom, title: 'WhatsApp (panneau)', event: true }); } catch (e) {} }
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
      if (rdv && !e.defaultPrevented && !e.button && !e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey &&
          rdv.origin === location.origin && rdv.pathname === location.pathname && rdv.search === location.search &&
          rdv.hash === '#visite') fermer();
      var a = e.target.closest('[data-action]'); if (!a) return;
      var f = a.getAttribute('data-action');
      if (f === 'selection') { e.preventDefault(); demanderSelection(); }
      else if (f === 'whatsapp') { e.preventDefault(); ouvrirWhatsapp(true); }
      else if (f === 'autre') {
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
  function choixSelection(n, action) {
    return '<button type="button" class="hab-choix" data-action="' + action + '">Ma sélection (' + n + ')' + icone('droite') + '</button>';
  }
  function ouvrirWhatsapp(depuisPanneau) {
    var c = contexte(), n = nombre(), page = messagePage(), titre = 'Comment vous aider ?', corps = '';
    var visite = D.waVisite || 'Bonjour, j’aimerais préparer ma visite au magasin.', question = D.waQuestion || page;
    if (c === 'fiche') {
      var m = modele(), s = S(), autres = s && n > 0 && !(n === 1 && m && s.contient && s.contient(m.id));
      if (!autres) {
        if (depuisPanneau) { compter('whatsapp-panneau'); window.open(wa(page), '_blank', 'noopener'); fermer(); }
        return false;
      }
      titre = 'Votre question concerne…';
      corps = choixWa(cePronom(m && m.type) + (m && m.nom ? ' · ' + m.nom : ''), page, 'whatsapp-panneau');
    } else if (c === 'piece' || c === 'espace') {
      titre = titrePage() || titre;
      corps = choixWa('Être conseillé pour cette pièce', page, 'whatsapp-panneau') + choixWa('Préparer ma visite', visite, 'whatsapp-panneau');
    } else {
      corps = choixWa('Préparer ma visite', visite, 'whatsapp-panneau') + choixWa('Poser une question', c === 'accueil' ? question : page, 'whatsapp-panneau');
    }
    var ok = montrer('WhatsApp', titre, corps);
    if (ok && S()) {
      d.insertAdjacentHTML('beforeend', '<div data-groupe></div>');
      lireGroupe(d.querySelector('[data-groupe]'), false);
    }
    return ok;
  }
  function adresseProjet() {
    return (projet && projet.getAttribute('href')) || D.projet || '/magasin-contact#visite';
  }
  function ouvrirProjet() {
    var c = contexte(), m = c === 'fiche' ? modele() : null;
    var sujet = (m && m.nom) || D.modeleNom || D.besoin || (c === 'piece' || c === 'espace' ? titrePage() : '');
    var rendezVous = adresseProjet();
    var corps = '<p class="hab-phrase">' + (sujet ? 'Votre projet · ' + echapper(sujet) : 'Quelle est la prochaine étape de votre projet ?') + '</p>'
      + '<a class="hab-choix" data-rendez-vous href="' + echapper(rendezVous) + '">Préparer un rendez-vous' + icone('aller') + '</a>'
      + (S() ? choixSelection(nombre(), 'selection') : '')
      + '<button type="button" class="hab-choix" data-action="whatsapp">Écrire sur WhatsApp' + icone('message') + '</button>';
    return montrer('FONY Meubles', 'Mon projet', corps);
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
    var contacts = '<a class="hab-choix" href="' + echapper(adresseProjet()) + '">Préparer un rendez-vous</a>' + tel;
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
    if (lienWa) lienWa.addEventListener('click', function (e) { if (ouvrirWhatsapp(false)) e.preventDefault(); });
    var projet = b.querySelector('.s2-bandeau-projet');
    if (projet) projet.addEventListener('click', function (e) { if (ouvrirProjet()) e.preventDefault(); });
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
