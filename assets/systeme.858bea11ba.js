(function () {
  var reduit = false; try { reduit = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
  var FL = '<svg viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M6 3l5 5-5 5"/></svg>',
      PAUSE = '<svg viewBox="0 0 12 12" aria-hidden="true" focusable="false"><rect x="1.5" y="1" width="3.2" height="10"/><rect x="7.3" y="1" width="3.2" height="10"/></svg>',
      LIRE = '<svg viewBox="0 0 12 12" aria-hidden="true" focusable="false"><path d="M2.5 1v10l8.5-5z"/></svg>';
  function bouton(classe, nom, dessin) {
    var b = document.createElement('button'); b.type = 'button'; b.className = classe; b.setAttribute('aria-label', nom); b.innerHTML = dessin; return b;
  }
  Array.prototype.forEach.call(document.querySelectorAll('[data-s2-rail]'), function (zone) {
    var rail = zone.querySelector('.s2-rail'), outils = zone.querySelector('[data-s2-outils]'); if (!rail) return;
    var pas = function () { var li = rail.children[0]; return li ? li.getBoundingClientRect().width + parseFloat(getComputedStyle(rail).columnGap || 0) : rail.clientWidth; };
    var max = function () { return rail.scrollWidth - rail.clientWidth; };
    if (max() <= 4) return;
    rail.tabIndex = 0;
    var progres = document.createElement('div'); progres.className = 's2-progres'; progres.setAttribute('aria-hidden', 'true');
    var trait = document.createElement('span'); progres.appendChild(trait); rail.after(progres);
    var avant, apres, attente = false;
    function peindre() {
      attente = false;
      var m = max(), x = rail.scrollLeft, part = rail.clientWidth / rail.scrollWidth;
      trait.style.transform = 'translateX(' + (m > 0 ? (x / m) * (1 - part) * 100 / part : 0) + '%) scaleX(' + part + ')';
      if (avant) { avant.disabled = x <= 2; apres.disabled = x >= m - 2; }
    }
    function demander() { if (!attente) { attente = true; requestAnimationFrame(peindre); } }
    function aller(sens) { rail.scrollBy({ left: sens * pas(), behavior: reduit ? 'auto' : 'smooth' }); }
    if (outils) {
      var fl = document.createElement('span'); fl.className = 's2-rail-outils s2-rail-fleches';
      avant = bouton('s2-rond', 'Photos précédentes', FL); avant.firstChild.style.transform = 'scaleX(-1)';
      apres = bouton('s2-rond', 'Photos suivantes', FL);
      avant.addEventListener('click', function () { arreter(); aller(-1); }); apres.addEventListener('click', function () { arreter(); aller(1); });
      fl.appendChild(avant); fl.appendChild(apres); outils.appendChild(fl);
    }
    rail.addEventListener('scroll', demander, { passive: true }); window.addEventListener('resize', demander); peindre();
    var minuterie = null, vu = false, enPause = false, fini = false, pause = null;
    function arreter() { fini = true; if (minuterie) clearInterval(minuterie); minuterie = null; if (pause) { pause.remove(); pause = null; } }
    if (!zone.hasAttribute('data-s2-auto') || reduit || !('IntersectionObserver' in window)) return;
    pause = bouton('s2-rond s2-rond--petit', 'Mettre le défilement des photos en pause', PAUSE);
    pause.addEventListener('click', function (e) {
      e.stopPropagation(); enPause = !enPause; pause.innerHTML = enPause ? LIRE : PAUSE;
      pause.setAttribute('aria-label', enPause ? 'Reprendre le défilement des photos' : 'Mettre le défilement des photos en pause');
    });
    if (outils) outils.insertBefore(pause, outils.firstChild);
    ['pointerdown', 'touchstart', 'wheel', 'keydown'].forEach(function (ev) { rail.addEventListener(ev, arreter, { passive: true, once: true }); });
    rail.addEventListener('focusin', arreter, { once: true });
    new IntersectionObserver(function (es) { vu = es[es.length - 1].isIntersecting; }, { threshold: .5 }).observe(rail);
    minuterie = setInterval(function () {
      if (fini || enPause || !vu || document.hidden) return;
      if (rail.scrollLeft >= max() - 2) rail.scrollTo({ left: 0, behavior: 'smooth' }); else aller(1);
    }, +zone.getAttribute('data-s2-auto') || 5000);
  });
})();
(function () {
  var liens = document.querySelectorAll('a[data-s2-photo]'); if (!liens.length || !window.HTMLDialogElement) return;
  var reduit = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)');
  var FL = '<svg viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M6 3l5 5-5 5"/></svg>',
      X = '<svg viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M3 3l10 10M13 3L3 13"/></svg>';
  var boite = null, piste, compte, av, ap, origine = null, dernier = -1, vise = null;
  function bouton(classe, nom, dessin) {
    var b = document.createElement('button'); b.type = 'button'; b.className = classe; b.setAttribute('aria-label', nom); b.innerHTML = dessin; return b;
  }
  function borner(i) { return Math.max(0, Math.min(liens.length - 1, i)); }
  function rang() { return borner(Math.round(piste.scrollLeft / piste.clientWidth)); }
  function apercu(i) {
    if (!liens[i]) return;
    var im = piste.children[i].firstChild, petit = liens[i].querySelector('img');
    if (!petit || im.hasAttribute('src')) return;
    if (petit.complete && petit.naturalWidth && petit.currentSrc) im.src = petit.currentSrc;
    else if (!petit.complete && !im.attendApercu) {
      im.attendApercu = true;
      petit.addEventListener('load', function () {
        im.attendApercu = false;
        if (boite.open && Math.abs(rang() - i) <= 1) apercu(i);
      }, { once: true });
    }
  }
  function charger(i) {
    apercu(i);
    var im = piste.children[i].firstChild;
    if (im.src === liens[i].href || im.enCours) return;
    im.enCours = true;
    var grand = new Image();
    grand.alt = im.alt; grand.decoding = 'async';
    function installer() { im.replaceWith(grand); }
    function echec() { im.enCours = false; }
    grand.src = liens[i].href;
    if (grand.decode) grand.decode().then(installer, echec);
    else { grand.onload = installer; grand.onerror = echec; }
  }
  function dire() {
    if (!boite.open || !piste.clientWidth) return;
    var i = rang();
    if (vise !== null && Math.abs(piste.scrollLeft - vise * piste.clientWidth) < 1) vise = null;
    if (i === dernier) return;
    dernier = i;
    charger(i); apercu(i - 1); apercu(i + 1);
    compte.textContent = (i + 1) + ' / ' + liens.length;
    if (vise === null) fleches(i);
  }
  function fleches(i) {
    av.setAttribute('aria-disabled', i === 0);
    ap.setAttribute('aria-disabled', i === liens.length - 1);
  }
  function avancer(sens) {
    var depart = vise === null ? rang() : vise, i = borner(depart + sens);
    if (i === depart) return;
    charger(i);
    var doux = vise === null && !(reduit && reduit.matches);
    vise = i; fleches(i);
    piste.scrollTo({ left: i * piste.clientWidth, behavior: doux ? 'smooth' : 'instant' });
    if (!doux) dire();
  }
  function agrandir(depart, i) {
    var fin = piste.children[i].firstChild.getBoundingClientRect();
    if (!fin.width || !fin.height || !depart.width || !depart.height) return;
    var k = depart.width / fin.width;
    if (k > 1 || Math.abs(depart.height - k * fin.height) > 3) return;
    var x = depart.left + depart.width / 2 - fin.left - fin.width / 2;
    var y = depart.top + depart.height / 2 - fin.top - fin.height / 2;
    piste.style.setProperty('--s2-depart', 'translate(' + x + 'px,' + y + 'px) scale(' + k + ')');
    piste.classList.add('s2-agrandir');
  }
  function finirEntree() { piste.classList.remove('s2-agrandir'); }
  function construire() {
    boite = document.createElement('dialog'); boite.className = 's2-vision'; boite.setAttribute('aria-label', 'Photos du modèle');
    var haut = document.createElement('div'); haut.className = 's2-vision-haut';
    var fermer = bouton('s2-rond', 'Fermer les photos', X); fermer.addEventListener('click', function () { boite.close(); }); haut.appendChild(fermer);
    piste = document.createElement('ul'); piste.className = 's2-vision-piste'; piste.tabIndex = 0; piste.setAttribute('aria-label', 'Photos, à faire défiler');
    Array.prototype.forEach.call(liens, function (a) {
      var li = document.createElement('li'), im = document.createElement('img'), petit = a.querySelector('img');
      im.alt = petit ? petit.alt : ''; im.decoding = 'async';
      if (+a.dataset.s2Large > 0 && +a.dataset.s2Haut > 0) {
        li.style.setProperty('--photo-largeur', +a.dataset.s2Large + 'px');
        li.style.setProperty('--photo-rapport', +a.dataset.s2Large / +a.dataset.s2Haut);
      }
      li.appendChild(im); piste.appendChild(li);
    });
    var bas = document.createElement('div'); bas.className = 's2-vision-bas';
    av = bouton('s2-rond s2-vision-fleche', 'Photo précédente', FL); av.firstChild.style.transform = 'scaleX(-1)';
    ap = bouton('s2-rond s2-vision-fleche', 'Photo suivante', FL);
    compte = document.createElement('span'); compte.setAttribute('aria-live', 'polite');
    av.addEventListener('click', function () { avancer(-1); }); ap.addEventListener('click', function () { avancer(1); });
    bas.appendChild(av); bas.appendChild(compte); bas.appendChild(ap);
    boite.appendChild(haut); boite.appendChild(piste); boite.appendChild(bas); document.body.appendChild(boite);
    var attente = false;
    function interrompre() { vise = null; fleches(rang()); }
    piste.addEventListener('pointerdown', interrompre, { passive: true });
    piste.addEventListener('wheel', interrompre, { passive: true });
    piste.addEventListener('scroll', function () { if (!attente) { attente = true; requestAnimationFrame(function () { attente = false; dire(); }); } }, { passive: true });
    ['pointerdown', 'wheel', 'keydown'].forEach(function (nom) { boite.addEventListener(nom, finirEntree, { passive: true }); });
    piste.addEventListener('animationend', finirEntree);
    piste.addEventListener('animationcancel', finirEntree);
    window.addEventListener('resize', finirEntree);
    boite.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { e.preventDefault(); avancer(1); } else if (e.key === 'ArrowLeft') { e.preventDefault(); avancer(-1); }
    });
    boite.addEventListener('click', function (e) { if (e.target === piste || e.target.tagName === 'LI') boite.close(); });
    boite.addEventListener('close', function () {
      finirEntree(); document.documentElement.style.overflow = '';
      if (history.state && history.state.s2Photos) { rendre = origine; history.back(); }
      if (origine) origine.focus({ preventScroll: true });
    });
  }
  var rendre = null;
  window.addEventListener('popstate', function () {
    if (boite && boite.open) boite.close();
    if (rendre) { var r = rendre; rendre = null; setTimeout(function () { r.focus({ preventScroll: true }); }, 0); }
  });
  Array.prototype.forEach.call(liens, function (a, i) {
    a.addEventListener('click', function (e) {
      if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault(); if (!boite) construire();
      var image = a.querySelector('img');
      var depart = e.detail && image && image.naturalWidth && !(reduit && reduit.matches) &&
        (!window.visualViewport || visualViewport.scale === 1) && image.getBoundingClientRect();
      origine = a; document.documentElement.style.overflow = 'hidden'; boite.showModal();
      dernier = -1; vise = null;
      piste.scrollTo({ left: i * piste.clientWidth, behavior: 'instant' }); dire();
      try { history.pushState({ s2Photos: 1 }, ''); } catch (err) {}
      if (depart) agrandir(depart, i);
    });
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
;(() => {
  const liens = document.querySelectorAll('.salon-edition .se-modele, .ma-edition .se-modele');
  if (!liens.length || !window.IntersectionObserver || !Element.prototype.animate) return;
  const calme = matchMedia('(prefers-reduced-motion: reduce)');
  if (calme.matches) return;
  const entree = new IntersectionObserver(items => {
    for (const item of items) {
      if (!item.isIntersecting) continue;
      const lien = item.target;
      entree.unobserve(lien);
      if (calme.matches || lien.matches(':focus') || item.boundingClientRect.top < 0) continue;
      lien.animate([{transform:'translateY(12px)', opacity:.76}, {transform:'none', opacity:1}],
                   {duration:420, easing:'cubic-bezier(.23,1,.32,1)'});
    }
  });
  liens.forEach(lien => entree.observe(lien));
  const souris = matchMedia('(hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference)');
  if (!souris.matches) return;
  for (const lien of liens) {
    if (!lien.dataset.seVue) continue;
    let attente;
    const annuler = () => clearTimeout(attente);
    const demander = () => {
      annuler();
      attente = setTimeout(() => {
        if (!souris.matches || !lien.matches(':hover,:focus-visible') || lien.querySelector('.se-autre')) return;
        const vue = new Image();
        vue.alt = '';
        vue.decoding = 'async';
        vue.className = 'se-autre';
        vue.onload = () => requestAnimationFrame(() => vue.classList.add('se-prete'));
        vue.onerror = () => vue.remove();
        lien.querySelector('.se-photo').append(vue);
        vue.src = lien.dataset.seVue;
      }, 120);
    };
    lien.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') demander(); });
    lien.addEventListener('focus', demander);
    lien.addEventListener('pointerleave', annuler);
    lien.addEventListener('blur', annuler);
  }
})();
;(() => {
  for (const bouton of document.querySelectorAll('.ma-rallonges .ma-ouvrir')) {
    const lien = bouton.previousElementSibling;
    if (!lien || !lien.dataset.seVue) continue;
    bouton.hidden = false;
    const titre = bouton.innerHTML;
    bouton.addEventListener('click', async () => {
      if (bouton.hasAttribute('aria-busy')) return;
      const ouvrir = bouton.getAttribute('aria-pressed') !== 'true';
      let vue = lien.querySelector('.se-autre');
      if (!vue) {
        vue = new Image();
        vue.alt = '';
        vue.className = 'se-autre';
        vue.src = lien.dataset.seVue;
        lien.querySelector('.se-photo').append(vue);
      }
      bouton.setAttribute('aria-busy','true');
      try {
        await vue.decode();
        vue.classList.add('se-prete');
        if (bouton.hasAttribute('aria-label')) { bouton.innerHTML = titre; bouton.removeAttribute('aria-label'); }
        vue.classList.toggle('ma-ouverte', ouvrir);
        bouton.setAttribute('aria-pressed', String(ouvrir));
      } catch {
        vue.remove();
        bouton.setAttribute('aria-pressed','false');
        bouton.textContent = 'Réessayer';
        bouton.setAttribute('aria-label','Réessayer la vue ouverte de ' + lien.getAttribute('aria-label'));
      } finally {
        bouton.removeAttribute('aria-busy');
      }
    });
  }
})();
