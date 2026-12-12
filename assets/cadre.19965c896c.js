/* Menu du téléphone et de la tablette : ouvrir, fermer (bouton, lien, touche Échap).
   (18/11/2026, audit U1) Menu ouvert : le reste de la page est rendu inerte (contenu, pied, bandeau de contact, bandeau cookies), le
   focus va au premier lien, Tab et Maj+Tab bouclent entre les liens du menu et le bouton « Fermer » ; à la fermeture,
   tout redevient actif et le focus revient au bouton. */
(function () {
  var entete = document.querySelector('.entete'), bouton = document.querySelector('.menu-bouton');
  if (!entete || !bouton) return;
  var texte = bouton.querySelector('.menu-bouton-texte'), nav = document.getElementById('navigation');
  var dehors = ['main', '.pied', '.s2-bandeau', '.promo', '.evitement', '.consentement'];   // + bandeau cookies (09/12/2026)
  function visible(e) { return e && e.offsetParent !== null && getComputedStyle(e).visibility !== 'hidden'; }
  function entrees() {     // les entrées du menu lui-même
    // (19/11/2026, Codex R1) les liens d'un panneau replié sont en visibility:hidden : hors de la boucle
    return Array.prototype.filter.call(nav.querySelectorAll('a[href], button:not([disabled])'), visible);
  }
  function focalisables() {
    // (21/11/2026, constat de Codex) menu ouvert, la boucle du clavier suit l'ordre de l'écran : d'abord les commandes
    // visibles de la barre (logo, Catalogue, « Le magasin », puis « Fermer »), ensuite les entrées du menu. Le menu reste
    // un panneau dépliable (aria-expanded), pas une fenêtre modale : son bouton « Fermer » est dans la barre.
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
    if (ouvert && !etait) { var l = entrees(); if (l.length) l[0].focus(); }   // à l'ouverture : la première entrée du menu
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
