"use strict";

(() => {
  const variante = new URLSearchParams(location.search).get("variante");
  // La page porte déjà les montants de la fabrication. Retirer les annonces
  // périmées, même dans un onglet laissé ouvert ou restauré depuis le cache.
  const annonces = [...document.querySelectorAll("[data-prix-janvier]")].filter(bloc => bloc.dataset.prixJanvier);
  if (annonces.length) {
    const calendrier = new Intl.DateTimeFormat("sv-SE", { timeZone:"Europe/Brussels",
      year:"numeric", month:"2-digit", day:"2-digit" });
    const horloge = new Intl.DateTimeFormat("en-GB", {timeZone:"Europe/Brussels",
      hourCycle:"h23", hour:"2-digit", minute:"2-digit", second:"2-digit"});
    let rappel;
    function afficherPrix() {
      const maintenant = new Date();
      const jour = calendrier.format(maintenant);
      const cible = variante || location.hash.match(/^#(?:configuration|prix)-([a-z0-9-]+)$/)?.[1];
      for (const bloc of annonces) {
        const d = bloc.dataset;
        bloc.hidden = Boolean(cible && cible !== d.prixJanvier)
          || Boolean(d.fin && (jour < d.annonce || jour > d.fin));
      }
      clearTimeout(rappel);
      if (annonces.some(bloc => bloc.dataset.fin && jour <= bloc.dataset.fin)) {
        const [h,m,s] = horloge.format(maintenant).split(":").map(Number);
        rappel = setTimeout(afficherPrix, (86400 - h*3600 - m*60 - s)*1000 - maintenant.getMilliseconds() + 50);
      }
    }
    afficherPrix();
    window.addEventListener("hashchange", afficherPrix);
    window.addEventListener("pageshow", afficherPrix);
    window.addEventListener("focus", afficherPrix);
    document.addEventListener("visibilitychange", () => { if (!document.hidden) afficherPrix(); });
  }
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
