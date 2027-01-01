(function () {
  const cartes = Array.from(document.querySelectorAll('#selection li[data-modele]'));
  const bloc = document.querySelector('script[type="application/ld+json"]');
  const donnees = bloc && JSON.parse(bloc.textContent);
  const liste = donnees?.['@graph']?.find(n => n['@type'] === 'ItemList');
  const attente = document.getElementById('pieces-differees');
  const produits = new Map();
  if (liste) {
    const articles = liste.itemListElement.map(ligne => ligne.item);
    if (attente) articles.push(...JSON.parse(attente.textContent));
    for (const article of articles) produits.set(article.url.split('#')[1], article);
  }
  const titre = document.getElementById('pieces-en-soldes');
  const choix = titre?.querySelector('.choix-pieces');
  const pieces = cartes.filter(c => c.hasAttribute('data-piece-soldee'));
  const duos = new Set(pieces.filter(c => c.hasAttribute('data-duo-soldes')));
  const larges = new Set(pieces.filter(c => c.hasAttribute('data-large-soldes')));
  const boutons = Array.from(choix?.querySelectorAll('button') || []);
  const demande = new URLSearchParams(location.search).get('type');
  let type = boutons.some(b => b.dataset.filtrePiece === demande) ? demande : '';
  function filtrer() {
    for (const bouton of boutons) {
      bouton.setAttribute('aria-pressed', String(bouton.dataset.filtrePiece === type));
    }
    const groupe = pieces.filter(c => !type || c.dataset.typeMeuble === type);
    const n = groupe.length;
    const fin = [0, 4, 2][n % 3];
    for (const carte of pieces) {
      carte.hidden = titre.hidden || !!type && carte.dataset.typeMeuble !== type;
    }
    groupe.forEach((carte, i) => {
      carte.toggleAttribute('data-duo-soldes', type ? i >= n - fin : duos.has(carte));
      carte.toggleAttribute('data-large-soldes', type ? n % 2 && i === n - 1 : larges.has(carte));
    });
  }
  if (choix) {
    for (const bouton of boutons) {
      bouton.addEventListener('click', () => {
        type = bouton.dataset.filtrePiece;
        actualiser();
      });
    }
    choix.hidden = false;
  }
  function actualiser() {
    if (choix) filtrer();
    const visibles = cartes.filter(carte => !carte.hidden);
    const premiere = visibles[0]?.querySelector('img');
    const ancienne = document.querySelector('#selection img[fetchpriority="high"]');
    if (ancienne !== premiere) {
      if (ancienne) {
        ancienne.removeAttribute('fetchpriority');
        ancienne.loading = 'lazy';
      }
      if (premiere) {
        premiere.setAttribute('fetchpriority', 'high');
        premiere.loading = 'eager';
      }
    }
    if (!liste || (visibles.length === liste.numberOfItems &&
        visibles.every((c, i) => liste.itemListElement[i].item === produits.get(c.id)))) return;
    liste.itemListElement = visibles.map((carte, i) => ({
      '@type': 'ListItem', position: i + 1, item: produits.get(carte.id)
    }));
    liste.numberOfItems = visibles.length;
    bloc.textContent = JSON.stringify(donnees);
  }
  actualiser();
  new MutationObserver(actualiser).observe(document.documentElement, {attributeFilter: ['data-soldes-etat']});
})();
(function () {
  if (typeof HTMLDialogElement !== 'function') return;
  const entete = document.getElementById('pieces-en-soldes');
  const liens = document.querySelectorAll('.prix-ouvrir');
  if (!entete || !liens.length) return;
  const aide = document.createElement('p');
  aide.className = 'prix-pieces-aide';
  aide.textContent = matchMedia('(pointer:coarse)').matches ? 'Touchez une pièce pour voir sa fiche.' : 'Cliquez sur une pièce pour voir sa fiche.';
  entete.append(aide);
  const boite = document.createElement('dialog');
  boite.className = 'fiche-piece';
  boite.setAttribute('aria-labelledby', 'fiche-piece-nom');
  boite.innerHTML = '<div class="fiche-piece-fermer"><button type="button" aria-label="Fermer la fiche">×</button></div><div class="fiche-piece-corps"></div>';
  document.body.append(boite);
  const corps = boite.querySelector('.fiche-piece-corps');
  let origine = null, ajoutee = false, place = null;
  entete.parentElement.setAttribute('data-fiches', '');
  const garder = () => { if (place !== null) scrollTo({top: place, behavior: 'instant'}); };
  function carteDe(ancre) {
    const c = ancre.length > 1 && document.getElementById(decodeURIComponent(ancre.slice(1)));
    return c && c.hasAttribute('data-piece-soldee') && !entete.hidden ? c : null;
  }
  function montrer(carte) {
    const photo = document.createElement('div');
    photo.className = 'fiche-piece-photo';
    const image = carte.querySelector('.prix-photo picture, .prix-photo img').cloneNode(true);
    for (const n of [image, ...image.querySelectorAll('source, img')]) {
      if (n.sizes) n.sizes = '(min-width:900px) 620px, 100vw';
      if (n.tagName === 'IMG') n.loading = 'eager';
    }
    photo.append(image);
    const texte = document.createElement('div');
    texte.className = 'fiche-piece-texte';
    texte.append(carte.querySelector('.prix-etiquette').cloneNode(true));
    const nom = document.createElement('h2');
    nom.id = 'fiche-piece-nom';
    nom.tabIndex = -1;
    nom.textContent = carte.querySelector('h2').textContent;
    texte.append(nom, carte.querySelector('.prix-montants').cloneNode(true));
    const dates = entete.querySelector('.prix-pieces-dates');
    if (dates && !dates.hidden) texte.append(dates.cloneNode(true));
    texte.append(carte.querySelector('.prix-composition').cloneNode(true));
    texte.querySelector('.prix-whatsapp')?.removeAttribute('data-goatcounter-bound');
    corps.replaceChildren(photo, texte);
    const compteur = window.goatcounter;
    if (compteur && !compteur.no_events) compteur.bind_events?.();
    origine = carte.querySelector('.prix-ouvrir');
    document.documentElement.style.overflow = 'hidden';
    if (!boite.open) boite.showModal();
    boite.scrollTop = 0;
    nom.focus({preventScroll: true});
  }
  function fermer() {
    if (ajoutee) history.back();
    else {
      history.replaceState(null, '', location.pathname + location.search);
      boite.close();
    }
  }
  boite.addEventListener('close', () => {
    document.documentElement.style.overflow = '';
    ajoutee = false;
    garder();
    requestAnimationFrame(() => { garder(); place = null; history.scrollRestoration = 'auto'; });
    if (origine) origine.focus({preventScroll: true});
  });
  boite.addEventListener('cancel', e => { e.preventDefault(); fermer(); });
  boite.querySelector('button').addEventListener('click', fermer);
  boite.addEventListener('click', e => { if (e.target === boite) fermer(); });
  for (const lien of liens) {
    lien.setAttribute('aria-haspopup', 'dialog');
    lien.addEventListener('click', e => {
      if (e.ctrlKey || e.metaKey || e.shiftKey || e.button) return;
      e.preventDefault();
      place = scrollY;
      history.scrollRestoration = 'manual';
      history.pushState({fichePiece: 1}, '', lien.hash);
      history.scrollRestoration = 'manual';
      montrer(lien.closest('li'));
      ajoutee = true;
    });
  }
  function suivre() {
    const carte = carteDe(location.hash);
    if (carte) {
      ajoutee = !!history.state?.fichePiece;
      if (ajoutee && place === null) { place = scrollY; history.scrollRestoration = 'manual'; }
      montrer(carte);
    }
    else if (boite.open) boite.close();
  }
  window.addEventListener('popstate', suivre);
  window.addEventListener('hashchange', suivre);
  if (carteDe(location.hash)) suivre();
})();
