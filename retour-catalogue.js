"use strict";

(() => {
  const variante = new URLSearchParams(location.search).get("variante");
  if (variante) {
    const actions = [...document.querySelectorAll("[data-discussion-variante]")];
    const choix = actions.find(action => action.dataset.discussionVariante === variante);
    if (choix) for (const action of actions) action.hidden = action !== choix;
  }
  const liens = document.querySelectorAll("[data-retour-modele]");
  if (!liens.length) return;
  const {retourModele: modele, filtresRetour} = liens[0].dataset;
  const url = new URL(liens[0].href);
  if (filtresRetour) url.hash = filtresRetour;
  const cle = "fony.catalogue.retour";
  let depuisCatalogue = false;
  try {
    // Une arrivée directe ultérieure sur la même fiche garde le lien de famille.
    const passage = JSON.parse(sessionStorage.getItem(cle));
    sessionStorage.removeItem(cle);
    const retour = passage?.modele === modele ? passage : history.state?.retourCatalogue;
    if (retour?.modele === modele) {
      history.replaceState({...history.state, retourCatalogue: retour}, "");
      const filtres = new URLSearchParams(retour.filtres);
      filtres.set(retour.depuisIndex ? "lien-fiche" : "carte", modele);
      url.hash = filtres;
      if (retour.vue) url.searchParams.set("vue", retour.vue);
      depuisCatalogue = true;
    }
  } catch { /* Stockage indisponible : le lien garde la famille. */ }
  for (const lien of liens) {
    lien.href = url.href;
    if (lien.dataset.libelleRetour !== undefined) {
      lien.textContent = depuisCatalogue ? "Retour au Catalogue" : lien.dataset.libelleRetour || lien.textContent;
    }
  }
})();
