(() => {
"use strict";

function lienMessageWhatsApp(numero, message) {
  if (!/^https:\/\/wa\.me\/[1-9]\d{6,14}$/.test(numero)) throw new Error("Numéro WhatsApp international invalide.");
  const lien = numero + "?text=" + encodeURIComponent(message);
  // Pour un lien très long, le client copie le message complet dans la conversation.
  const aCopier = lien.length > 6000;
  return {message, aCopier, url: aCopier ? numero : lien};
}

function lienVersion(produit, variante) {
  if (!variante || variante.cle === null) return produit.pageCatalogue || "/catalogue#carte=" + encodeURIComponent(produit.id);
  const cle = variante.cle;
  if (cle === "composition-magasin" || !produit.pageCatalogue || ["cattelan-kayak", "cattelan-botero", "cattelan-napoleon"].includes(produit.id)) {
    return "/catalogue#" + new URLSearchParams({produit:produit.id, variante:cle});
  }
  const route = produit.pageCatalogue;
  if (/(^|\/)catalogue-modele-/.test(route)) return route + "?" + new URLSearchParams({variante:cle}) + "#discussion-" + cle;
  if (/(^|\/)(salon-(max-divani|nicoletti)-|tables-akante-)/.test(route)) {
    return route + "#configuration-" + encodeURIComponent(cle);
  }
  return route;
}

function adresseFiche(produit, variante) {
  const url = new URL(lienVersion(produit, variante), "https://fony.be/");
  url.pathname = url.pathname.replace(/\.html$/, "");
  return url.href;
}

function articleWhatsApp(produit, variante, quantite, url) {
  const pied = variante.pietement;
  const configuration = [variante.libelleChoix || variante.finition,
    pied && (/^(?:pi[eéè]tement|pieds|roulettes)\b/i.test(pied) ? pied : "Piètement " + pied)].filter(Boolean).join(" · ");
  const formats = new Set((produit.variantes || []).map(v => v.dimensions).filter(Boolean));
  return {quantite, nom: produit.marque + " " + produit.modele, configuration,
    dimensions: formats.size > 1 ? variante.dimensions : "", url};
}

function preparerDemande(numero, lignes, {question = false} = {}) {
  if (!numero || !lignes.length) return null;
  const articles = lignes.map(ligne => {
    if (!ligne.nom || !/^https:\/\/fony\.be\//.test(ligne.url)) throw new Error("Modèle ou lien FONY manquant.");
    if (question && ligne.quantite == null && !ligne.configuration) return ligne.nom + "\n" + ligne.url;
    if (!Number.isSafeInteger(ligne.quantite) || ligne.quantite < 1) {
      throw new Error("Quantité à vérifier avant de préparer le message WhatsApp.");
    }
    const dimensions = ligne.dimensions && !String(ligne.configuration || "").includes(ligne.dimensions) ? ligne.dimensions : "";
    return [ligne.quantite + " × " + ligne.nom, ligne.configuration, dimensions].filter(Boolean).join(" · ")
      + "\n" + ligne.url;
  });
  const intro = question ? "Bonjour FONY, je souhaite des renseignements sur ce modèle :"
    : "Bonjour FONY, pourriez-vous me conseiller sur cette sélection ?";
  return lienMessageWhatsApp(numero, intro + "\n\n" + articles.join("\n\n"));
}

function questionPerfecta(id) {
  return id === "perfecta-claudio" || id === "perfecta-vienna";
}

function preparerDiscussion(numero, modele, variante, url, quantite) {
  if (questionPerfecta(modele.id)) {
    if (!numero) return null;
    const fiche = new URL(url, "https://fony.be/");
    if (fiche.origin !== "https://fony.be") throw new Error("Lien de fiche FONY invalide.");
    const base = "https://fony.be/catalogue-modele-" + modele.id;
    let sujet;
    if (modele.id === "perfecta-claudio") {
      if (quantite != null && (!Number.isSafeInteger(quantite) || quantite < 1)) throw new Error("Quantité à vérifier.");
      sujet = quantite == null ? "la chaise" : quantite + (quantite === 1 ? " chaise" : " chaises");
      sujet += " Perfecta Claudio";
    } else {
      sujet = "la table Perfecta Vienna";
      const format = /^(\d+ × \d+) cm, ouverte (\d+ × \d+) cm$/.exec(variante?.dimensions || "");
      if (format) sujet += " de " + format[1] + " cm, extensible à " + format[2] + " cm";
      else variante = null;
    }
    const cle = variante?.clePublique || variante?.cle;
    if (variante?.finition && /^(?:vicenza-anthracite-|coque-taupe-anthracite$)/.test(cle)) sujet += " · " + variante.finition;
    const destination = cle ? adresseFiche({...modele, pageCatalogue:base}, {cle}) : base;
    return lienMessageWhatsApp(numero, "Bonjour FONY, je souhaite un renseignement sur " + sujet + ".\n" + destination);
  }
  return preparerDemande(numero, [articleWhatsApp(modele, variante, quantite ?? variante.minimum ?? variante.pas ?? 1, url)], {question: true});
}

globalThis.whatsappCatalogue = Object.freeze({articleWhatsApp, preparerDemande, adresseFiche, lienVersion, questionPerfecta, preparerDiscussion});

"use strict";

(() => {
  const config = {"whatsapp":"https://wa.me/3264460772","telephone":{"affiche":"064 46 07 72","international":"+3264460772","international_affiche":"+32 64 46 07 72"},"donnees":"/assets/selection.ea48bf1fd8bfd665.json","modeles":{"dario":{"url":"/catalogue-modele-dario","cle":"","minimum":2,"pas":2},"coffee":{"url":"/salon-max-divani-coffee","cle":"","minimum":1,"pas":1},"curry":{"url":"/salon-max-divani-curry","cle":"","minimum":1,"pas":1},"dana":{"url":"/salon-max-divani-dana","cle":"","minimum":1,"pas":1},"emu":{"url":"/salon-max-divani-emu","cle":"","minimum":1,"pas":1},"salon-alma":{"url":"/catalogue-modele-salon-alma","cle":"","minimum":1,"pas":1},"gala":{"url":"/salon-max-divani-gala","cle":"","minimum":1,"pas":1},"osaka":{"url":"/salon-max-divani-osaka","cle":"","minimum":1,"pas":1},"tata":{"url":"/salon-max-divani-tata","cle":"","minimum":1,"pas":1},"zebra":{"url":"/salon-max-divani-zebra","cle":"","minimum":1,"pas":1},"memphis":{"url":"/salon-nicoletti-memphis","cle":"","minimum":1,"pas":1},"oakland":{"url":"/salon-nicoletti-oakland","cle":"","minimum":1,"pas":1},"kuma":{"url":"/salon-max-divani-kuma","cle":"","minimum":1,"pas":1},"nest":{"url":"/salon-max-divani-nest","cle":"","minimum":1,"pas":1},"willy":{"url":"/salon-max-divani-willy","cle":"","minimum":1,"pas":1},"kheops":{"url":"/tables-akante-kheops","cle":"","minimum":1,"pas":1},"phoenix":{"url":"/tables-akante-phoenix","cle":"","minimum":1,"pas":1},"missouri":{"url":"/tables-akante-missouri","cle":"","minimum":1,"pas":1},"milazzo":{"url":"/tables-akante-milazzo","cle":"","minimum":1,"pas":1},"austin":{"url":"/tables-akante-austin","cle":"","minimum":1,"pas":1},"ontario":{"url":"/tables-akante-ontario","cle":"","minimum":1,"pas":1},"influence":{"url":"/tables-akante-influence","cle":"","minimum":1,"pas":1},"vancouver":{"url":"/tables-akante-vancouver","cle":"","minimum":1,"pas":1},"galet":{"url":"/catalogue-modele-galet","cle":"","minimum":1,"pas":1},"venezia":{"url":"/catalogue-modele-venezia","cle":"verre-gris-fume-90-cm","minimum":1,"pas":1},"tamara":{"url":"/catalogue-modele-tamara","cle":"marbre-mat-90-cm-inox-poli","minimum":1,"pas":1},"goliath":{"url":"/catalogue-modele-goliath","cle":"fiorentino-140-70-cm-acier-noir","minimum":1,"pas":1},"canvas":{"url":"/catalogue-modele-canvas","cle":"","minimum":1,"pas":1},"tyron":{"url":"/table-cattelan-tyron","cle":"plateau-ceramique-format-decor-et-finition-du-pied-a-preciser","minimum":1,"pas":1},"perfecta-onyx":{"url":"/catalogue-modele-perfecta-onyx","cle":"","minimum":1,"pas":1},"perfecta-vienna":{"url":"/catalogue-modele-perfecta-vienna","cle":"","minimum":1,"pas":1},"perfecta-sunny":{"url":"/catalogue-modele-perfecta-sunny","cle":"revetement-et-pietement-a-preciser","minimum":1,"pas":1},"perfecta-bar-claudio":{"url":"/catalogue-modele-perfecta-bar-claudio","cle":"coloris-et-pietement-a-preciser","minimum":1,"pas":1},"perfecta-claudio":{"url":"/catalogue-modele-perfecta-claudio","cle":"coloris-et-pietement-a-preciser","minimum":1,"pas":1},"perfecta-bar-elite":{"url":"/catalogue-modele-perfecta-bar-elite","cle":"coloris-et-pietement-a-preciser","minimum":1,"pas":1},"perfecta-bar-girona":{"url":"/catalogue-modele-perfecta-bar-girona","cle":"coloris-et-pietement-a-preciser","minimum":1,"pas":1},"modulax-bari":{"url":"/catalogue-modele-modulax-bari","cle":"revetement-et-finition-a-preciser","minimum":1,"pas":1},"modulax-flavia":{"url":"/catalogue-modele-modulax-flavia","cle":"revetement-et-finition-a-preciser","minimum":1,"pas":1},"modulax-lecce":{"url":"/catalogue-modele-modulax-lecce","cle":"revetement-et-finition-a-preciser","minimum":1,"pas":1},"modulax-harmony":{"url":"/catalogue-modele-modulax-harmony","cle":"revetement-et-finition-a-preciser","minimum":1,"pas":1},"modulax-gabrielle":{"url":"/catalogue-modele-modulax-gabrielle","cle":"revetement-et-finition-a-preciser","minimum":1,"pas":1},"modulax-julien":{"url":"/catalogue-modele-modulax-julien","cle":"revetement-et-finition-a-preciser","minimum":1,"pas":1},"modulax-pavia":{"url":"/catalogue-modele-modulax-pavia","cle":"revetement-et-finition-a-preciser","minimum":1,"pas":1},"modulax-bar-bari":{"url":"/catalogue-modele-modulax-bar-bari","cle":"revetement-et-finition-a-preciser","minimum":1,"pas":1},"modulax-bar-lazio":{"url":"/catalogue-modele-modulax-bar-lazio","cle":"revetement-et-finition-a-preciser","minimum":1,"pas":1},"modulax-bar-messina":{"url":"/catalogue-modele-modulax-bar-messina","cle":"revetement-et-finition-a-preciser","minimum":1,"pas":1},"movis-egg":{"url":"/catalogue-modele-movis-egg","cle":"format-et-decor-du-plateau-a-preciser","minimum":1,"pas":1},"movis-cahors":{"url":"/catalogue-modele-movis-cahors","cle":"format-et-finition-a-preciser","minimum":1,"pas":1},"movis-walk":{"url":"/catalogue-modele-movis-walk","cle":"revetement-et-finition-a-preciser","minimum":1,"pas":1},"sedit-gold":{"url":"/catalogue-modele-sedit-gold","cle":"ceramique-marbree-format-et-decor-a-preciser","minimum":1,"pas":1},"sedit-arcus":{"url":"/catalogue-modele-sedit-arcus","cle":"","minimum":1,"pas":1},"cattelan-napoleon":{"url":"/tables-cattelan#napoleon","cle":"","minimum":1,"pas":1},"cattelan-botero":{"url":"/tables-cattelan#botero","cle":"","minimum":1,"pas":1},"radius":{"url":"/catalogue-modele-radius","cle":"","minimum":1,"pas":1},"movis-riga-buffet":{"url":"/catalogue-modele-movis-riga-buffet","cle":"chene-noueux-niche-centrale-et-tiroirs-gris","minimum":1,"pas":1},"movis-riga-vaisselier":{"url":"/catalogue-modele-movis-riga-vaisselier","cle":"chene-noueux-vitrine-centrale-eclairee","minimum":1,"pas":1},"cattelan-kayak":{"url":"/dressoir-cattelan-kayak","cle":"","minimum":1,"pas":1},"tomasella-atlante":{"url":"/catalogue-modele-tomasella-atlante","cle":"composition-tv-modules-et-finitions-a-preciser","minimum":1,"pas":1},"van-landschoot-superqueen":{"url":"/catalogue-modele-van-landschoot-superqueen","cle":"","minimum":1,"pas":1},"time":{"url":"/catalogue-modele-time","cle":"composition-murale-modules-et-finitions-a-preciser","minimum":1,"pas":1},"corinto":{"url":"/catalogue-modele-corinto","cle":"lit-tapisse-couchage-et-revetement-a-preciser","minimum":1,"pas":1},"doxa":{"url":"/catalogue-modele-doxa","cle":"composition-modulaire-dimensions-et-amenagement-a-preciser","minimum":1,"pas":1},"imagine":{"url":"/catalogue-modele-imagine","cle":"","minimum":1,"pas":1},"maxfurn-chaise-argentina":{"url":"/catalogue-modele-maxfurn-chaise-argentina","cle":"","minimum":2,"pas":2},"maxfurn-chaise-jane":{"url":"/catalogue-modele-maxfurn-chaise-jane","cle":"movie-anthracite-67-pietement-pivotant-noir","minimum":2,"pas":2},"maxfurn-chaise-mace":{"url":"/catalogue-modele-maxfurn-chaise-mace","cle":"zorro-anthracite-pieds-noirs","minimum":2,"pas":2},"maxfurn-chaise-miracle":{"url":"/catalogue-modele-maxfurn-chaise-miracle","cle":"softyl-steel-pieds-noirs","minimum":2,"pas":2},"maxfurn-chaise-niels":{"url":"/catalogue-modele-maxfurn-chaise-niels","cle":"chicago-anthracite-pieds-noirs","minimum":2,"pas":2},"maxfurn-chaise-palmas":{"url":"/catalogue-modele-maxfurn-chaise-palmas","cle":"miami-ash-pietement-pivotant-noir","minimum":2,"pas":2},"maxfurn-chaise-peak":{"url":"/catalogue-modele-maxfurn-chaise-peak","cle":"softyl-steel-pieds-noirs","minimum":2,"pas":2},"maxfurn-chaise-puck":{"url":"/catalogue-modele-maxfurn-chaise-puck","cle":"zorro-anthracite-pieds-noirs","minimum":2,"pas":2},"maxfurn-chaise-puebla":{"url":"/catalogue-modele-maxfurn-chaise-puebla","cle":"miami-ash-pietement-pivotant-noir","minimum":2,"pas":2},"maxfurn-chaise-raf":{"url":"/catalogue-modele-maxfurn-chaise-raf","cle":"","minimum":2,"pas":2},"maxfurn-chaise-reverse":{"url":"/catalogue-modele-maxfurn-chaise-reverse","cle":"","minimum":2,"pas":2},"maxfurn-chaise-rikki":{"url":"/catalogue-modele-maxfurn-chaise-rikki","cle":"zorro-anthracite-pieds-noirs","minimum":2,"pas":2},"maxfurn-chaise-scala":{"url":"/catalogue-modele-maxfurn-chaise-scala","cle":"luxor-anthracit-pieds-noirs","minimum":2,"pas":2},"maxfurn-chaise-splash":{"url":"/catalogue-modele-maxfurn-chaise-splash","cle":"luxor-cognac-pieds-noirs","minimum":2,"pas":2},"maxfurn-chaise-tesla":{"url":"/catalogue-modele-maxfurn-chaise-tesla","cle":"softyl-cognac-pieds-noirs","minimum":2,"pas":2},"maxfurn-chaise-torro":{"url":"/catalogue-modele-maxfurn-chaise-torro","cle":"luxor-anthracit-pieds-noirs","minimum":2,"pas":2},"maxfurn-chaise-trafford":{"url":"/catalogue-modele-maxfurn-chaise-trafford","cle":"interieur-art-anthracite-67-exterieur-chicago-anthracite-pietement-pivotant-noir","minimum":2,"pas":2},"maxfurn-bar-argentina":{"url":"/catalogue-modele-maxfurn-bar-argentina","cle":"sneak-natural-01-pieds-noirs","minimum":2,"pas":2},"maxfurn-bar-bologna":{"url":"/catalogue-modele-maxfurn-bar-bologna","cle":"miami-ash-pieds-noirs","minimum":2,"pas":2},"maxfurn-bar-dex":{"url":"/catalogue-modele-maxfurn-bar-dex","cle":"","minimum":2,"pas":2},"maxfurn-bar-jamaica":{"url":"/catalogue-modele-maxfurn-bar-jamaica","cle":"","minimum":2,"pas":2},"cattelan-scarlett":{"url":"/chaise-cattelan-scarlett","cle":"chaise-en-cuir-avec-accoudoirs-et-pieds-en-metal","minimum":1,"pas":1},"lievens-lyra":{"url":"/catalogue-modele-lievens-lyra","cle":"","minimum":1,"pas":1},"lievens-colargo":{"url":"/catalogue-modele-lievens-colargo","cle":"","minimum":1,"pas":1},"confortluxe-gus":{"url":"/catalogue-modele-confortluxe-gus","cle":"","minimum":1,"pas":1},"confortluxe-mare":{"url":"/catalogue-modele-confortluxe-mare","cle":"","minimum":1,"pas":1},"van-landschoot-boxspring-2c-fixe":{"url":"/catalogue-modele-van-landschoot-boxspring-2c-fixe","cle":"ensemble-fixe","minimum":1,"pas":1},"van-landschoot-boxspring-2c-electrique":{"url":"/catalogue-modele-van-landschoot-boxspring-2c-electrique","cle":"ensemble-electrique","minimum":1,"pas":1},"confortluxe-calpe":{"url":"/catalogue-modele-confortluxe-calpe","cle":"","minimum":1,"pas":1},"confortluxe-gus-lift":{"url":"/catalogue-modele-confortluxe-gus-lift","cle":"releveur","minimum":1,"pas":1},"lievens-solara":{"url":"/catalogue-modele-lievens-solara","cle":"","minimum":1,"pas":1},"lievens-pacho":{"url":"/catalogue-modele-lievens-pacho","cle":"jupiter","minimum":1,"pas":1},"lievens-renoir":{"url":"/catalogue-modele-lievens-renoir","cle":"firenze","minimum":1,"pas":1},"lievens-tempest":{"url":"/catalogue-modele-lievens-tempest","cle":"artico","minimum":1,"pas":1},"lievens-tokyo":{"url":"/catalogue-modele-lievens-tokyo","cle":"elcor","minimum":1,"pas":1},"salon-nola":{"url":"/catalogue-modele-salon-nola","cle":"angle-260-230","minimum":1,"pas":1},"salon-sienna":{"url":"/catalogue-modele-salon-sienna","cle":"angle-298-170","minimum":1,"pas":1},"marnix":{"url":"/collections-salle-a-manger/marnix","minimum":1,"pas":1,"cles":["dressoir-189","dressoir-248","vitrine-130","meuble-tv-130","meuble-tv-175"]},"valerio":{"url":"/collections-salle-a-manger/valerio","minimum":1,"pas":1,"cles":["dressoir-3-portes-3-tiroirs","dressoir-4-portes","bar-haut"]}}};
  if (!config.modeles || window.selectionFony) return;
  const empreinteAlias = function empreinteAlias(cle) {
    let valeur = 0x811c9dc5;
    for (let i = 0; i < cle.length; i++) valeur = Math.imul(valeur ^ cle.charCodeAt(i), 0x01000193);
    return "~" + (valeur >>> 0).toString(36);
  };
  const stockage = "fony.catalogue.devis.v1";
  const origine = "https://fony.be";
  const a = (objet, cle) => objet && Object.hasOwn(objet, cle);
  const rappel = e => e?.rappel === "tyron" && Object.keys(e).length === 1;
  let chargement;
  const routes = new Map();

  function chemin(url) {
    return url.pathname.replace(/\.html$/, "").replace(/\/$/, "") + url.hash;
  }
  for (const [id, modele] of Object.entries(config.modeles)) {
    const route = chemin(new URL(modele.url, origine));
    if (!routes.has(route)) routes.set(route, id);
    else routes.set(route, null);
  }

  function identifier(valeur) {
    if (typeof valeur !== "string") return null;
    if (a(config.modeles, valeur)) return valeur;
    if (!/^(?:\/|https?:\/\/)/.test(valeur)) return null;
    try {
      const url = new URL(valeur, origine);
      if (url.origin !== origine && url.origin !== window.location?.origin) return null;
      const route = chemin(url);
      if (routes.has(route)) return routes.get(route);
      // Un repère de la fiche (configuration, galerie…) garde le modèle de cette page.
      // Les pages partagées entre deux modèles exigent leur fragment distinctif.
      return routes.get(route.split("#")[0]) || null;
    } catch { return null; }
  }

  function lire() {
    const source = localStorage.getItem(stockage);
    const lignes = source === null ? [] : JSON.parse(source);
    if (!Array.isArray(lignes) || !lignes.every(e => rappel(e) || Array.isArray(e) && e.length === 3
        && typeof e[0] === "string" && (typeof e[1] === "string" || e[1] === null)
        && (typeof e[2] === "number" || typeof e[2] === "string"))) {
      throw new Error("Format de sélection inconnu.");
    }
    return {source, lignes};
  }

  function quantiteValide(q, minimum, pas) {
    const n = Number(q);
    return /^\d+$/.test(String(q)) && Number.isSafeInteger(n) && n >= minimum && (n - minimum) % pas === 0;
  }
  function ligneComptable(e) {
    if (!Array.isArray(e) || e[0] === "tyron" || !a(config.modeles, e[0])) return false;
    const m = config.modeles[e[0]];
    const [minimum, pas] = a(m.quantites, e[1]) ? m.quantites[e[1]] : [m.minimum, m.pas];
    return quantiteValide(e[2], minimum, pas);
  }

  function compter() {
    try { return lire().lignes.filter(ligneComptable).reduce((total, e) => total + Number(e[2]), 0); }
    catch { return 0; }
  }
  function contient(modele) {
    const id = identifier(modele);
    try { return lire().lignes.some(e => e[0] === id && ligneComptable(e)); }
    catch { return false; }
  }

  function signaler() { document.dispatchEvent(new Event("fony:selection")); }

  function enregistrer(source, lignes) {
    const valeur = JSON.stringify(lignes);
    if (localStorage.getItem(stockage) !== source) return false;
    localStorage.setItem(stockage, valeur);
    signaler();
    return true;
  }

  function collectionValide(id, cle) {
    if (typeof id !== "string" || !a(config.modeles, id)) return false;
    const cles = config.modeles[id].cles;
    return cles && (cle === null || cles.includes(cle));
  }

  function preciser(id, cle, depuis = null) {
    if (!collectionValide(id, cle) || !collectionValide(id, depuis) || cle === depuis) return false;
    try {
      const {source, lignes} = lire();
      const ligne = lignes.find(e => e[0] === id && e[1] === depuis);
      if (!ligne || !ligneComptable(ligne)) return false;
      const cible = lignes.find(e => e[0] === id && e[1] === cle);
      if (cible) {
        if (cle === null || !ligneComptable(cible)) return false;
        const total = Number(ligne[2]) + Number(cible[2]);
        if (!Number.isSafeInteger(total)) return false;
        cible[2] = total;
        lignes.splice(lignes.indexOf(ligne), 1);
      } else {
        ligne[1] = cle;
      }
      return enregistrer(source, lignes);
    } catch { return false; }
  }

  function changerQuantite(id, cle, quantite) {
    if (!collectionValide(id, cle)) return false;
    const {minimum, pas} = config.modeles[id];
    if (!quantiteValide(quantite, minimum, pas)) return false;
    try {
      const {source, lignes} = lire();
      const ligne = lignes.find(e => e[0] === id && e[1] === cle);
      if (!ligne || Number(ligne[2]) === Number(quantite)) return false;
      ligne[2] = Number(quantite);
      return enregistrer(source, lignes);
    } catch { return false; }
  }

  function modifier(modele, ajout, ...choix) {
    const id = identifier(modele);
    if (!id || id === "tyron") return false;
    try {
      const {source, lignes} = lire();
      const m = config.modeles[id];
      let suite;
      if (ajout) {
        if (lignes.some(e => Array.isArray(e) && e[0] === id && (!m.cles || e[1] === null))) return false;
        // null fait passer les anciennes pages en lecture seule. Elles ne peuvent pas effacer ce choix.
        suite = [...lignes, [id, m.cle || null, m.minimum]];
      } else {
        if (choix.length && !collectionValide(id, choix[0])) return false;
        suite = lignes.filter(e => {
          if (e[0] !== id) return true;
          if (choix.length) return e[1] !== choix[0];
          if (m.cles) return false;
          return e[1] !== null && e[1] !== (m.cle || null);
        });
        if (suite.length === lignes.length) return false;
      }
      return enregistrer(source, suite);
    } catch { return false; }
  }

  function charger() {
    if (!chargement) {
      const signal = AbortSignal.timeout(15000);
      chargement = fetch(config.donnees, {signal}).then(async reponse => {
        if (!reponse.ok) throw new Error("Fiches indisponibles.");
        const modeles = await reponse.json();
        if (!modeles || typeof modeles !== "object" || Array.isArray(modeles)
            || Object.keys(config.modeles).some(id => id !== "tyron" && !modeles[id]?.variantes)) {
          throw new Error("Fiches illisibles.");
        }
        return modeles;
      }).catch(erreur => { chargement = undefined; throw erreur; });
    }
    return chargement;
  }

  // Les anciens favoris visent une ligne, sans ajouter ni choisir de variante.
  // La table d'alias est celle de cette fiche uniquement, chargée à la demande.
  async function retrouverConfiguration() {
    const {pathname, hash} = location;
    const prefixe = "configuration-";
    if (!hash.startsWith("#" + prefixe)) return;
    const id = routes.get(pathname.replace(/\.html$/, ""));
    if (!id) return;
    try {
      const ancien = decodeURIComponent(hash.slice(1));
      if (ancien === prefixe || document.getElementById(ancien)) return;
      const modele = (await charger())[id];
      if (location.hash !== hash || location.pathname !== pathname || document.getElementById(ancien)) return;
      const cle = modele?.alias?.[empreinteAlias(ancien.slice(prefixe.length))];
      if (!cle || !a(modele.variantes, cle) || !/^[a-z0-9-]+$/.test(cle)) return;
      const cible = prefixe + cle;
      const lignes = document.querySelectorAll("#" + cible);
      if (lignes.length !== 1 || !lignes[0].matches("main table tbody tr")) return;
      const ligne = lignes[0];
      history.replaceState(history.state, "", "#" + cible);
      const volet = ligne.closest("details");
      if (volet) volet.open = true;
      if (document.activeElement === document.body) {
        ligne.tabIndex = -1;
        ligne.focus({preventScroll: true});
      }
      ligne.scrollIntoView({block: "center", inline: "nearest", behavior: "instant"});
    } catch { /* Fragment illisible ou bibliothèque indisponible : laisser la fiche consultable. */ }
  }
  if (window.location && document.getElementById?.("configurations-modele")) {
    window.addEventListener("hashchange", retrouverConfiguration);
    retrouverConfiguration();
  }

  function variante(p, cle) {
    if (a(p.variantes, cle)) return p.variantes[cle];
    const alias = empreinteAlias(cle);
    if (a(p.alias, alias) && a(p.variantes, p.alias[alias])) return p.variantes[p.alias[alias]];
    throw new Error("Cette version ne figure plus dans le Catalogue.");
  }
  function preparerLigne(p, id, v, quantite) {
    return {
      fiche: {id, nom: p.nom, marque: p.marque, version: v?.version || p.attente || "Version à préciser avec le magasin",
        quantite, url: new URL(v?.url || p.url, origine).href, photo: v?.photo || p.photo || ""},
      configuration: v?.configuration || p.attente?.toLowerCase() || "", dimensions: v?.dimensions || ""
    };
  }

  function estCourant(etat) {
    try { return Boolean(etat) && localStorage.getItem(stockage) === etat.source; }
    catch { return false; }
  }

  // Les boutons conservent cet instantané en mémoire. Aucune ancienne référence ne passe dans le HTML.
  async function analyser(etat) {
    const entrees = etat.lignes.filter(e => Array.isArray(e) && e[0] !== "tyron");
    if (!entrees.length) return [];
    const modeles = await charger();
    const identites = new Map();
    const lignes = entrees.map((entree, i) => {
      const [id, cle, q] = entree;
      const p = a(config.modeles, id) && a(modeles, id) ? modeles[id] : null;
      const canonique = cle === null || a(p?.variantes, cle) ? cle : p?.alias?.[empreinteAlias(cle)] || cle;
      const identite = JSON.stringify([id, canonique]);
      identites.set(identite, (identites.get(identite) || 0) + 1);
      const v = a(p?.variantes, canonique) ? p.variantes[canonique] : null;
      let erreur = "";
      if (!p) erreur = "Ce modèle ne figure plus dans le Catalogue.";
      else if (cle !== null && !v) erreur = "Cette version n’est plus disponible dans le Catalogue.";
      else if (!quantiteValide(q, (v || config.modeles[id]).minimum, (v || config.modeles[id]).pas)) erreur = "Quantité à vérifier.";
      const ligne = p ? preparerLigne(p, id, v, Number(q)) : {fiche: {nom: "Choix n° " + (i + 1)}};
      if (!erreur && config.modeles[id].cles) {
        ligne.fiche.cle = canonique;
        ligne.fiche.choix = config.modeles[id].cles.map(cle => ({cle, libelle: p.variantes[cle].version}));
      }
      return {...ligne, identite, entree, erreur};
    });
    for (const ligne of lignes) {
      if (identites.get(ligne.identite) > 1) ligne.erreur = "Plusieurs lignes correspondent à ce choix.";
      else ligne.retirer = () => {
        if (!estCourant(etat)) return false;
        try { return enregistrer(etat.source, etat.lignes.filter(e => e !== ligne.entree)); }
        catch { return false; }
      };
    }
    return lignes;
  }

  async function lignesDetaillees() {
    const etat = lire(), lignes = await analyser(etat);
    if (!estCourant(etat)) return lignesDetaillees();
    const probleme = lignes.find(ligne => ligne.erreur);
    if (probleme) throw new Error(probleme.erreur);
    return lignes;
  }

  function article({fiche, configuration, dimensions}) {
    return {nom: fiche.marque + " " + fiche.nom, quantite: fiche.quantite, configuration, dimensions, url: fiche.url};
  }
  async function lister() { return (await lignesDetaillees()).map(ligne => ligne.fiche); }
  async function brouillon(lignes) {
    lignes = lignes || await lignesDetaillees();
    if (lignes.some(ligne => ligne.erreur)) return "";
    const articles = lignes.map(article);
    return globalThis.whatsappCatalogue.preparerDemande(config.whatsapp, articles)?.message || "";
  }
  async function brouillonModele(modele) {
    const id = identifier(modele);
    if (!id) return "";
    const modeles = await charger();
    if (!a(modeles, id)) return "";
    const p = modeles[id], m = config.modeles[id];
    let cle = m.cle || null, quantite = m.minimum;
    let choix = [];
    try { choix = lire().lignes.filter(e => Array.isArray(e) && e[0] === id && id !== "tyron"); }
    catch { /* La question sur la fiche reste possible, même si sa sélection est illisible. */ }
    if (choix.length === 1) [, cle, quantite] = choix[0];
    else if (choix.length > 1) cle = null;
    const v = cle === null ? null : variante(p, cle);
    const regle = v || (m.cles && m);
    if (regle && !quantiteValide(quantite, regle.minimum, regle.pas)) throw new Error("Quantité à vérifier dans le Catalogue.");
    if (globalThis.whatsappCatalogue.questionPerfecta(id)) {
      const explicite = choix.length === 1 && cle !== null;
      const version = explicite && v ? {...v, cle: a(p.variantes, cle) ? cle : p.alias[empreinteAlias(cle)]} : null;
      return globalThis.whatsappCatalogue.preparerDiscussion(config.whatsapp, {id}, version, version?.url || p.url,
        choix.length === 1 ? Number(quantite) : null)?.message || "";
    }
    const ligne = article(preparerLigne(p, id, v, regle ? Number(quantite) : null));
    return globalThis.whatsappCatalogue.preparerDemande(config.whatsapp, [ligne], {question: true})?.message || "";
  }

  window.addEventListener("storage", evenement => {
    if (evenement.key !== stockage && evenement.key !== null) return;
    if (evenement.storageArea && evenement.storageArea !== localStorage) return;
    signaler();
  });
  window.selectionFony = Object.freeze({telephone: config.telephone, compter, contient, lire, analyser, estCourant, ajouter: modele => modifier(modele, true),
    retirer: (modele, ...choix) => modifier(modele, false, ...choix), preciser, changerQuantite, lister, brouillon, brouillonModele,
    lienWhatsApp: texte => config.whatsapp && typeof texte === "string" && texte.trim() ? lienMessageWhatsApp(config.whatsapp, texte).url : ""});
})();

})();
