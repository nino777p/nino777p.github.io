"use strict";

(() => {
  let variante = new URLSearchParams(location.search).get("variante");
  if (variante !== null && !document.getElementById("configuration-" + variante)) {
    const adresse = new URL(location.href);
    adresse.searchParams.delete("variante");
    if (adresse.hash.startsWith("#discussion-")) adresse.hash = "";
    try { history.replaceState(history.state, "", adresse.href); }
    catch { /* En lecture locale, la fiche et ses liens restent utilisables. */ }
    variante = null;
  }
  // La page porte déjà les montants de la fabrication. Retirer les annonces
  // périmées, même dans un onglet laissé ouvert ou restauré depuis le cache.
  const programme = new Map((globalThis.tarifsFiche || []).map(x => [x.cle, x]));
  const annonces = [...document.querySelectorAll("[data-prix-janvier], [data-prix-differe]")]
    .filter(bloc => bloc.dataset.prixJanvier || bloc.dataset.prixDiffere);
  if (annonces.length) {
    const calendrier = new Intl.DateTimeFormat("sv-SE", { timeZone:"Europe/Brussels",
      year:"numeric", month:"2-digit", day:"2-digit" });
    const horloge = new Intl.DateTimeFormat("en-GB", {timeZone:"Europe/Brussels",
      hourCycle:"h23", hour:"2-digit", minute:"2-digit", second:"2-digit"});
    const schema = programme.size && [...document.querySelectorAll('script[type="application/ld+json"]')]
      .find(s => s.textContent.includes('"@graph"') && s.textContent.includes('"Product"'));
    const graphe = schema && JSON.parse(schema.textContent);
    const autres = graphe && graphe["@graph"].filter(x =>
      ![...programme.values()].some(t => t.produit["@id"] === x["@id"]));
    let rappel;
    function afficherPrix() {
      const maintenant = new Date();
      const jour = calendrier.format(maintenant);
      const cible = variante || location.hash.match(/^#(?:configuration|prix)-([a-z0-9-]+)$/)?.[1];
      const produits = [];
      for (const bloc of annonces) {
        const d = bloc.dataset;
        const cle = d.prixJanvier || d.prixDiffere;
        const relais = programme.get(cle);
        // Garder les deux dimensions visibles pour comparer leurs prix.
        if (!relais) {
          bloc.hidden = Boolean(cible && cible !== cle && annonces.length === 1)
            || Boolean(d.fin && (jour < d.annonce || jour > d.fin));
          continue;
        }
        const {prix, produit} = relais;
        const apres = jour > prix.fin;
        const tarif = apres ? prix.apres : jour >= prix.annonce && prix;
        bloc.hidden = !tarif;
        bloc.querySelector("strong").textContent = tarif ? tarif.valeur : "";
        if (!tarif) continue;
        d.prixJanvier = cle;
        d.tarifSelection = apres || !prix.libelle ? "simple" : prix.petitPrix ? "petit" : "janvier";
        for (const texte of bloc.querySelectorAll(".prix-libelle, .prix-validite, s")) texte.hidden = apres;
        const offers = {...produit.offers, price:tarif.montantTVAC};
        if (apres) {
          delete offers.validFrom;
          delete offers.priceValidUntil;
        }
        produits.push({...produit, offers});
      }
      if (schema) schema.textContent = JSON.stringify({...graphe, "@graph":[...produits, ...autres]});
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
