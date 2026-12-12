/* Rail à glisser (système « showroom », 12/12/2026). Le glissement est natif (scroll-snap) : ce script n'ajoute que les
   flèches (ordinateur), le trait de progression et, sur demande (data-s2-auto), l'avance lente quand on n'y touche pas
   (décision de nino du 12/12) : arrêt définitif dès qu'on touche, glisse, survole au clavier ou clique ; petite icône de
   pause ; en pause hors de l'écran ; rien du tout si l'on a demandé moins d'animations. */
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
    if (max() <= 4) return;                                   // tout tient : ni flèches, ni trait, ni avance
    rail.tabIndex = 0;                                        // un rail qui défile se parcourt aussi au clavier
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
    /* avance lente, seulement si demandée */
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

/* Visionneuse (système « showroom », 12/12/2026). Chaque photo de la fiche est un lien vers sa grande image
   (a[data-s2-photo]) : sans script, le lien ouvre l'image. Avec script, un toucher ouvre toutes les photos de la page en
   plein écran, entières (jamais recadrées), à glisser une par une ; compteur, croix, flèches. Le geste « retour » ferme.
   Le zoom par pincement reste celui du navigateur. */
(function () {
  var liens = document.querySelectorAll('a[data-s2-photo]'); if (!liens.length || !window.HTMLDialogElement) return;
  var reduit = false; try { reduit = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
  var FL = '<svg viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M6 3l5 5-5 5"/></svg>',
      X = '<svg viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M3 3l10 10M13 3L3 13"/></svg>';
  var boite = null, piste, compte, origine = null;
  function bouton(classe, nom, dessin) {
    var b = document.createElement('button'); b.type = 'button'; b.className = classe; b.setAttribute('aria-label', nom); b.innerHTML = dessin; return b;
  }
  function rang() { return Math.round(piste.scrollLeft / piste.clientWidth); }
  function dire() { compte.textContent = (rang() + 1) + ' / ' + liens.length; }
  function aller(i, doux) { piste.scrollTo({ left: Math.max(0, Math.min(liens.length - 1, i)) * piste.clientWidth, behavior: doux && !reduit ? 'smooth' : 'auto' }); }
  function construire() {
    boite = document.createElement('dialog'); boite.className = 's2-vision'; boite.setAttribute('aria-label', 'Photos du modèle');
    var haut = document.createElement('div'); haut.className = 's2-vision-haut';
    var fermer = bouton('s2-rond', 'Fermer les photos', X); fermer.addEventListener('click', function () { boite.close(); }); haut.appendChild(fermer);
    piste = document.createElement('ul'); piste.className = 's2-vision-piste'; piste.tabIndex = 0; piste.setAttribute('aria-label', 'Photos, à faire défiler');
    Array.prototype.forEach.call(liens, function (a) {
      var li = document.createElement('li'), im = document.createElement('img'), petit = a.querySelector('img');
      im.alt = petit ? petit.alt : ''; im.decoding = 'async'; im.loading = 'lazy'; im.src = a.href;
      if (a.dataset.s2Large) { im.width = +a.dataset.s2Large; im.height = +a.dataset.s2Haut; }
      li.appendChild(im); piste.appendChild(li);
    });
    var bas = document.createElement('div'); bas.className = 's2-vision-bas';
    var av = bouton('s2-rond s2-vision-fleche', 'Photo précédente', FL); av.firstChild.style.transform = 'scaleX(-1)';
    var ap = bouton('s2-rond s2-vision-fleche', 'Photo suivante', FL);
    compte = document.createElement('span'); compte.setAttribute('aria-live', 'polite');
    av.addEventListener('click', function () { aller(rang() - 1, true); }); ap.addEventListener('click', function () { aller(rang() + 1, true); });
    bas.appendChild(av); bas.appendChild(compte); bas.appendChild(ap);
    boite.appendChild(haut); boite.appendChild(piste); boite.appendChild(bas); document.body.appendChild(boite);
    var attente = false;
    piste.addEventListener('scroll', function () { if (!attente) { attente = true; requestAnimationFrame(function () { attente = false; dire(); }); } }, { passive: true });
    boite.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { e.preventDefault(); aller(rang() + 1, true); } else if (e.key === 'ArrowLeft') { e.preventDefault(); aller(rang() - 1, true); }
    });
    boite.addEventListener('click', function (e) { if (e.target === piste || e.target.tagName === 'LI') boite.close(); });
    boite.addEventListener('close', function () {
      boite.classList.remove('s2-ouverte'); document.documentElement.style.overflow = '';
      if (history.state && history.state.s2Photos) history.back();     // fermée par la croix ou Échap : on retire l'étape ajoutée
      if (origine) origine.focus({ preventScroll: true });
    });
  }
  window.addEventListener('popstate', function () { if (boite && boite.open) boite.close(); });
  Array.prototype.forEach.call(liens, function (a, i) {
    a.addEventListener('click', function (e) {
      if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;   // nouvel onglet : on laisse faire
      e.preventDefault(); if (!boite) construire();
      origine = a; document.documentElement.style.overflow = 'hidden'; boite.showModal(); aller(i, false); dire();
      try { history.pushState({ s2Photos: 1 }, ''); } catch (err) {}    // « retour » (bouton Android, geste iPhone) ferme les photos
      requestAnimationFrame(function () { boite.classList.add('s2-ouverte'); });
    });
  });
})();
