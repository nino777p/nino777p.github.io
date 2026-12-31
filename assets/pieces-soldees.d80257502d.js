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
