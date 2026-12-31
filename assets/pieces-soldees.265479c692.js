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
  function actualiser() {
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
    if (!liste || visibles.length === liste.numberOfItems) return;
    liste.itemListElement = visibles.map((carte, i) => ({
      '@type': 'ListItem', position: i + 1, item: produits.get(carte.id)
    }));
    liste.numberOfItems = visibles.length;
    bloc.textContent = JSON.stringify(donnees);
  }
  actualiser();
  new MutationObserver(actualiser).observe(document.documentElement, {attributeFilter: ['data-soldes-etat']});
})();
