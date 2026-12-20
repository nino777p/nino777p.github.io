(() => {
  'use strict';
  const catalogue = document.querySelector('#compositions');
  if (!catalogue) return;
  const selection = catalogue.querySelector('#ma-selection');
  const panier = selection.querySelector('.sc-panier');
  const lienDevis = selection.querySelector('.sc-devis');
  const raccourci = catalogue.querySelector('.sc-raccourci');
  const annonce = catalogue.querySelector('#sc-annonce');
  const selectModele = catalogue.querySelector('#sc-modele');
  const cartes = Array.from(catalogue.querySelectorAll('.sc-carte'));
  const catalogueVersions = new Map();
  const lignes = new Map();
  const anciennes = {"coffee-112-112": "coffee-pouf-carre", "coffee-216-112": "coffee-deux-places", "coffee-236-112": "coffee-trois-places", "coffee-316-316": "coffee-angle", "coffee-322": "coffee-trois-places-avec-chaise-longue", "curry-109-98": "curry-fauteuil", "curry-172-98": "curry-deux-places", "curry-202-98": "curry-trois-places-deux-grandes-assises-relax-en-option", "dana-104-93-fixe": "dana-fauteuil-fixe-revetement-a-choisir", "dana-104-93-pivotant": "dana-fauteuil-pivotant-a-360-revetement-a-choisir", "dana-90-58": "dana-petit-pouf", "dana-90-70": "dana-pouf", "emu-196-109": "emu-deux-places", "emu-204-109": "emu-deux-places-avec-deux-relax", "emu-216-109": "emu-trois-places", "emu-234-109": "emu-trois-places-avec-deux-relax", "emu-285-238": "emu-angle", "emu-291-171": "emu-trois-places-avec-chaise-longue", "emu-295-238": "emu-angle-avec-un-relax", "emu-80-80": "emu-pouf-carre", "gala-100-100": "gala-pouf-carre", "gala-125-105": "gala-fauteuil", "gala-252-105": "gala-canape-deux-places", "gala-292-160": "gala-canape-avec-chaise-longue", "gala-299-160": "gala-trois-places-avec-chaise-longue", "gala-378-277": "gala-angle", "gala-418-291": "gala-grand-angle", "osaka-102-159-243": "osaka-chaise-longue-accoudoir-a-droite-sur-le-plan", "osaka-102-159-244": "osaka-chaise-longue-accoudoir-a-gauche-sur-le-plan", "osaka-172-95": "osaka-deux-places-largeur-172-cm", "osaka-204-95": "osaka-trois-places-largeur-204-cm", "tata-305": "tata-trois-places-avec-relax-et-chaise-longue", "tata-370-230": "tata-composition-d-angle-l-370-p-230-cm", "tata-370-260": "tata-composition-d-angle-l-370-p-260-cm", "tata-439-224": "tata-composition-d-angle-l-439-p-224-cm", "zebra-186-110": "zebra-deux-places-fixe", "zebra-194-110": "zebra-deux-places-avec-deux-relax", "zebra-206-110": "zebra-trois-places-fixe", "zebra-214-110": "zebra-trois-places-avec-deux-relax", "zebra-287-238": "zebra-angle-fixe-avec-chaise-longue", "zebra-291-238": "zebra-angle-avec-un-relax-electrique", "kuma-206": "kuma-deux-places-avec-deux-relax", "kuma-227": "kuma-deux-places-et-chaise-longue", "kuma-231": "kuma-trois-places-avec-deux-relax", "kuma-277": "kuma-trois-places-avec-relax-et-chaise-longue", "kuma-362-289": "kuma-angle-avec-deux-relax", "nest-242": "nest-trois-places-avec-un-relax", "nest-287": "nest-trois-places-avec-relax-et-chaise-longue", "nest-297-249": "nest-angle-avec-un-relax", "willy-172": "willy-deux-places", "willy-196": "willy-deux-places-avec-deux-relax", "willy-232": "willy-trois-places-avec-deux-relax", "willy-268": "willy-trois-places-avec-relax-et-chaise-longue", "willy-358-286": "willy-angle-avec-relax"};
  const cleSession = 'fony.salons.compositions.v1';

  function montrerPlan(carte) {
    const option = carte.querySelector('.sc-select-version').selectedOptions[0];
    const dessin = carte.querySelector('.sc-plan img');
    dessin.alt = option.dataset.alt;
    carte.querySelector('.sc-dimensions').textContent = option.dataset.dimensions;
    dessin.src = '/assets/salons-composition/plans/' + option.value + '.svg';
  }

  cartes.forEach(carte => {
    const select = carte.querySelector('.sc-select-version');
    const versions = carte.querySelector('details');
    select.querySelectorAll('option').forEach(option => {
      catalogueVersions.set(option.value, {
        modele: carte.dataset.modele,
        version: option.dataset.version,
        dimensions: option.dataset.dimensions,
      });
    });
    select.addEventListener('change', () => montrerPlan(carte));
    versions.addEventListener('toggle', () => {
      if (versions.open) montrerPlan(carte);
    });
    carte.querySelector('.sc-config').hidden = false;
    carte.querySelector('[data-ajouter]').addEventListener('click', () => {
      const id = select.value;
      const quantite = (lignes.get(id) || 0) + 1;
      if (!Number.isSafeInteger(quantite)) return;
      lignes.set(id, quantite);
      mettreAJour();
      annonce.textContent = carte.dataset.modele + ' ajouté à la sélection. Quantité ' + quantite + '.';
    });
  });

  function dansSession() {
    try { sessionStorage.setItem(cleSession, JSON.stringify(Array.from(lignes))); } catch {}
  }

  function ouvrirModele() {
    const carte = cartes.find(carte => '#' + carte.id === location.hash);
    if (!carte) return;
    carte.querySelector('details').open = true;
    selectModele.value = carte.id;
  }
  selectModele.parentElement.hidden = false;
  selectModele.addEventListener('change', () => {
    if (!selectModele.value) return;
    const carte = document.getElementById(selectModele.value);
    carte.querySelector('details').open = true;
    location.hash = carte.id;
    carte.scrollIntoView({ block: 'start' });
    carte.querySelector('summary').focus({ preventScroll: true });
  });
  addEventListener('hashchange', ouvrirModele);
  ouvrirModele();

  function majLien() {
    const url = new URL('/magasin-contact', location.href);
    url.searchParams.set('projet', 'salon');
    url.searchParams.set('demande', 'devis');
    url.searchParams.set('composition', Array.from(lignes, ([id, n]) => id + '~' + n).join(','));
    url.hash = 'visite';
    lienDevis.href = url.pathname + url.search + url.hash;
    dansSession();
  }

  function creerLigne(id, nombre) {
    const { modele, version, dimensions } = catalogueVersions.get(id);
    const li = document.createElement('li');
    const article = document.createElement('div');
    article.className = 'sc-article';
    const titre = document.createElement('strong');
    titre.textContent = modele + ' · ' + version;
    const cotes = document.createElement('span');
    cotes.textContent = dimensions;
    article.append(titre, cotes);

    const quantite = document.createElement('label');
    quantite.className = 'sc-quantite';
    quantite.textContent = 'Quantité';
    const champ = document.createElement('input');
    champ.type = 'number';
    champ.min = '1';
    champ.step = '1';
    champ.value = nombre;
    champ.setAttribute('aria-label', 'Quantité pour ' + modele + ', ' + version);
    champ.addEventListener('input', () => {
      if (Number.isSafeInteger(champ.valueAsNumber) && champ.valueAsNumber >= 1) {
        lignes.set(id, champ.valueAsNumber);
        majLien();
      }
    });
    champ.addEventListener('change', () => { champ.value = lignes.get(id); });
    quantite.append(champ);
    const retirer = document.createElement('button');
    retirer.type = 'button';
    retirer.className = 'sc-retirer';
    retirer.textContent = 'Retirer';
    retirer.setAttribute('aria-label', 'Retirer ' + modele + ', ' + version);
    retirer.addEventListener('click', () => {
      lignes.delete(id);
      mettreAJour();
      annonce.textContent = modele + ' retiré de la sélection.';
      (lignes.size ? selection.querySelector('h2') : selectModele).focus();
    });
    li.append(article, quantite, retirer);
    return li;
  }

  function mettreAJour() {
    panier.replaceChildren(...Array.from(lignes, ([id, n]) => creerLigne(id, n)));
    selection.hidden = raccourci.hidden = !lignes.size;
    cartes.forEach(carte => { carte.querySelector('.sc-revoir').hidden = !lignes.size; });
    majLien();
  }

  try {
    const stock = JSON.parse(sessionStorage.getItem(cleSession));
    if (Array.isArray(stock)) {
      stock.forEach(entree => {
        if (!Array.isArray(entree)) return;
        const [cle, quantite] = entree;
        const id = Object.hasOwn(anciennes, cle) ? anciennes[cle] : cle;
        if (catalogueVersions.has(id) && Number.isSafeInteger(quantite) && quantite > 0) lignes.set(id, quantite);
      });
    }
  } catch {}
  mettreAJour();
})();
