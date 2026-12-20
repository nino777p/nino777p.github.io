"use strict";

(() => {
  // Le raccord fournit le chemin de cette page, sans les données de navigation.
  const route = document.currentScript.dataset.route;
  if (location.origin !== "https://fony.be" || window.top !== window
      || !/^\/catalogue(?:-modele-[a-z0-9-]+)?$/.test(route)) return;
  const titres = {
    "whatsapp-fiche": "WhatsApp (fiche technique)", "whatsapp-panneau": "WhatsApp (panneau)",
    "whatsapp-ma-selection": "WhatsApp (ma sélection)", "whatsapp-fin": "WhatsApp (fin de page)",
    "whatsapp-bandeau": "WhatsApp (bandeau)", whatsapp:"WhatsApp",
    appel:"Appel", "appel-fin":"Appel (fin de page)", "appel-bandeau":"Appel (bandeau)",
    itineraire:"Itinéraire", "itineraire-fin":"Itinéraire (fin de page)",
    "chez-vous-fin":"Visite chez vous (fin de page)", email:"E-mail", "mon-projet":"Mon projet",
    facebook:"Facebook", instagram:"Instagram"
  };

  function mesurer(params) {
    try {
      if (localStorage.getItem("skipgc") === "t") return;
      const url = new URL("https://fony.goatcounter.com/count");
      url.search = new URLSearchParams(params);
      fetch(url, {mode:"no-cors", credentials:"omit", referrerPolicy:"no-referrer",
        cache:"no-store", keepalive:true}).catch(() => {});
    } catch { /* Si la mesure est indisponible, le lien continue de fonctionner. */ }
  }

  if (location.hash === "#toggle-goatcounter") {
    try {
      if (localStorage.getItem("skipgc") === "t") localStorage.removeItem("skipgc");
      else localStorage.setItem("skipgc", "t");
    } catch { /* Stockage bloqué. */ }
  }
  function compterPageVisible() {
    if (document.visibilityState !== "visible") return;
    document.removeEventListener("visibilitychange", compterPageVisible);
    mesurer({p:route, t:"Catalogue FONY"});
  }
  document.addEventListener("visibilitychange", compterPageVisible);
  compterPageVisible();

  function compterLien(e) {
    if (e.type === "auxclick" ? e.button !== 1 : e.button !== 0) return;
    const lien = e.target.closest?.("a[data-goatcounter-click]");
    if (!lien || e.defaultPrevented || lien.closest("[hidden], [aria-disabled=true]")
        || !lien.hasAttribute("href")) return;
    const nom = lien.dataset.goatcounterClick;
    if (!Object.hasOwn(titres, nom)) return;
    if (nom.startsWith("whatsapp") && !/^https:\/\/wa\.me\/\d+(?:\?|$)/.test(lien.href)) return;
    setTimeout(() => {
      if (!e.defaultPrevented) mesurer({p:nom, t:titres[nom], r:route, e:"true"});
    }, 0);
  }
  document.addEventListener("click", compterLien);
  document.addEventListener("auxclick", compterLien);
})();
