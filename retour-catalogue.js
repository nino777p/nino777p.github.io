"use strict";

(() => {
  const variante = new URLSearchParams(location.search).get("variante");
  const actions = [...document.querySelectorAll("[data-discussion-variante]")];
  const choix = actions.find(action => action.dataset.discussionVariante === variante);
  const [generale] = document.querySelectorAll("[data-discussion-generale]");
  if (generale) generale.hidden = Boolean(choix);
  for (const action of actions) action.hidden = (Boolean(choix) || Boolean(generale)) && action !== choix;
  if (variante !== null && !choix) {
    const adresse = new URL(location.href);
    adresse.searchParams.delete("variante");
    // Une variante de discussion périmée ne doit pas effacer l'ancre du tableau.
    if (!adresse.hash.startsWith("#configuration-")) adresse.hash = "";
    try { history.replaceState(history.state, "", adresse.href); }
    catch { /* En lecture locale, la fiche et ses liens restent utilisables. */ }
  }
  // Une seule invitation pour les versions visibles. Conserver intégralement les liens
  // et leur nom accessible, et le bouton initial pour une arrivée ciblée ou sans script.
  const visibles = [...document.querySelectorAll("[data-discussion-variante]:not([hidden])")];
  if (visibles.length > 1) {
    const liensVersions = visibles.map(bloc => bloc.querySelector("a[href]"));
    const debut = liensVersions[0]?.textContent.split(" · ")[0];
    const prefixe = debut + " · ";
    if (debut && liensVersions.every(lien => lien?.textContent.startsWith(prefixe) &&
        lien.textContent.length > prefixe.length)) {
      const groupe = document.createElement("div");
      groupe.setAttribute("data-discussions", "");
      const titre = document.createElement("h2");
      titre.textContent = debut;
      groupe.append(titre);
      visibles[0].before(groupe);
      visibles.forEach((bloc, i) => {
        const lien = liensVersions[i];
        lien.setAttribute("aria-label", lien.textContent);
        lien.textContent = lien.textContent.slice(prefixe.length);
        groupe.append(bloc);
      });
    }
  }

  const liens = document.querySelectorAll("[data-retour-modele]");
  if (!liens.length) return;
  const {retourModele: modele, filtresRetour} = liens[0].dataset;
  const url = new URL(liens[0].href);
  if (filtresRetour) url.hash = filtresRetour;
  const famille = url.href;
  const cle = "fony.catalogue.retour";
  let contexte;

  try {
    // Une arrivée directe ultérieure sur la même fiche garde le lien de famille.
    const passage = JSON.parse(sessionStorage.getItem(cle));
    sessionStorage.removeItem(cle);
    const retour = passage?.modele === modele ? passage : history.state?.retourCatalogue;
    if (retour?.modele === modele && /^\/catalogue(?:\.html)?\/?$/.test(retour.origine)
        && Date.now() - retour.date < 30 * 60 * 1000
        && (history.state?.retourCatalogue === retour || document.referrer
            && new URL(document.referrer).origin === url.origin && new URL(document.referrer).pathname === retour.origine)) {
      contexte = retour;
      history.replaceState({...history.state, retourCatalogue: retour}, "");
      const filtres = new URLSearchParams(retour.filtres);
      filtres.set(retour.depuisIndex ? "lien-fiche" : "carte", modele);
      url.hash = filtres;
      if (retour.vue) url.searchParams.set("vue", retour.vue);

    }
  } catch { /* Stockage indisponible : le lien garde la famille. */ }
  for (const lien of liens) {
    lien.href = url.href;
    if (contexte) lien.addEventListener("click", e => {
      if (e.defaultPrevented || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      if (Date.now() - contexte.date >= 30 * 60 * 1000) { lien.href = famille; return; }
      try { sessionStorage.setItem("fony.catalogue.revenir", JSON.stringify(contexte)); }
      catch { lien.href = famille; }
    });
    if (lien.dataset.libelleRetour !== undefined) {
      lien.textContent = contexte ? "Retour au Catalogue" : lien.dataset.libelleRetour || lien.textContent;
    }
  }
})();
