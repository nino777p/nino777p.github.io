window.bilanDevis = function bilanDevis(lignes) {
  let centimes = 0;
  let aChiffrer = 0;
  for (const ligne of lignes) {
    if (!Number.isSafeInteger(ligne.quantite) || ligne.quantite < 1) throw new Error("Quantité incorrecte.");
    if (ligne.prix == null) { aChiffrer += 1; continue; }
    if (!Number.isFinite(ligne.prix) || ligne.prix <= 0) throw new Error("Prix incorrect.");
    const unitaire = Math.round(ligne.prix * 100);
    if (Math.abs(ligne.prix * 100 - unitaire) > 0.00001) throw new Error("Prix à arrondir au centime.");
    const montant = unitaire * ligne.quantite;
    if (!Number.isSafeInteger(montant) || !Number.isSafeInteger(centimes + montant)) throw new Error("Montant trop grand.");
    centimes += montant;
  }
  return { montant: lignes.length > aChiffrer ? centimes / 100 : null,
    complet: lignes.length > 0 && aChiffrer === 0, aChiffrer };
};
"use strict";

// Fonctions communes au navigateur et aux simulations locales du Catalogue.
globalThis.moteurCatalogue = (() => {
  function normaliser(texte) {
    return String(texte ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "")
      .toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  }
  // FNV-1a sur les unités UTF-16, identique lors de la fabrication et de la relecture.
  function empreinteAlias(cle) {
    let valeur = 0x811c9dc5;
    for (let i = 0; i < cle.length; i++) valeur = Math.imul(valeur ^ cle.charCodeAt(i), 0x01000193);
    return "~" + (valeur >>> 0).toString(36);
  }
  // La clé historique sert à relire un enregistrement. Seule la clé publique sort dans un lien.
  function versionsPubliques(variantes, modele) {
    const registre = globalThis.identifiantsCatalogue || {};
    const connues = Object.hasOwn(registre, modele) ? registre[modele] : {};
    const versions = variantes.map(v => {
      const ancienne = String(v.idVariante || v.reference || v.id || normaliser(v.finition) || "modele");
      const base = [v.finition || "Modèle", v.pietement].filter(Boolean).join(" · ");
      const historique = [ancienne, v.codeVersion].find(cle => cle && Object.hasOwn(connues, cle));
      return {...v, ancienne, base, clePublique: v.clePublique || (historique && connues[historique])};
    });
    const slug = texte => normaliser(texte.replaceAll("œ", "oe").replaceAll("Œ", "OE")).replaceAll(" ", "-");
    const groupes = new Map();
    for (const v of versions) {
      const memes = versions.filter(w => slug(w.base) === slug(v.base));
      v.libelleChoix = v.finition || "À préciser en magasin";
      if (memes.some(w => w.dimensions !== v.dimensions) && v.dimensions && !v.libelleChoix.includes(v.dimensions)) {
        v.libelleChoix += " · " + v.dimensions;
      }
      const racine = slug([v.libelleChoix, v.pietement].filter(Boolean).join(" ")) || "modele";
      if (!groupes.has(racine)) groupes.set(racine, []);
      groupes.get(racine).push(v);
    }
    const reserves = new Set([...Object.values(connues), ...versions.map(v => v.clePublique).filter(Boolean)]);
    for (const [racine, groupe] of groupes) {
      groupe.sort((a, b) => a.ancienne < b.ancienne ? -1 : a.ancienne > b.ancienne ? 1 : 0);
      let suffixe = 2;
      for (const v of groupe) {
        if (!v.clePublique) {
          let cle = racine;
          while (reserves.has(cle) || (cle !== racine && groupes.has(cle))) cle = racine + "-" + suffixe++;
          v.clePublique = cle;
          reserves.add(cle);
        }
        const numero = v.clePublique.startsWith(racine + "-") && v.clePublique.slice(racine.length + 1);
        if (groupe.length > 1 && numero && /^\d+$/.test(numero)) {
          v.libelleChoix += " · Version " + numero;
        }
        delete v.base;
      }
    }
    return versions;
  }

  function indexerRecherche(produits, attributs, index = new WeakMap()) {
    for (const p of produits) {
      const commun = [p.rayon, p.famille, p.marque, p.modele, p.resume].join(" ");
      for (const v of p.variantes) index.set(v, normaliser([commun, v.finition, v.pietement, v.reference,
        ...["couleur", "matiere", "style"].flatMap(f => attributs(p, v, f))].join(" ")));
    }
    return index;
  }
  function paginer(entrees, page, taille = 24) {
    const pages = Math.max(1, Math.ceil(entrees.length / taille));
    const courante = Math.min(pages, Math.max(1, Number.isSafeInteger(page) ? page : 1));
    const debut = (courante - 1) * taille;
    return {page:courante, pages, debut, fin:Math.min(debut + taille, entrees.length),
      entrees:entrees.slice(debut, debut + taille)};
  }
  function panacher(entrees, prixGrille, attributs, comparer) {
    const groupes = new Map();
    const tries = [...entrees].sort((a, b) => (prixGrille(a.choix) ?? Infinity) -
      (prixGrille(b.choix) ?? Infinity) || comparer(a.p.modele, b.p.modele));
    for (const entree of tries) {
      const montant = prixGrille(entree.choix);
      const tranche = montant == null ? "" : montant < 150 ? "1" : montant < 500 ? "2" : montant < 1000 ? "3" : "4";
      const cle = JSON.stringify([entree.p.famille, tranche,
        ...["couleur", "matiere", "style"].map(f => attributs(entree.p, entree.choix, f))]);
      if (!groupes.has(cle)) groupes.set(cle, {entrees:[], index:0});
      groupes.get(cle).entrees.push(entree);
    }
    const resultat = [];
    let actifs = [...groupes.values()];
    // Chaque passage consomme une entrée ; les groupes épuisés sont retirés.
    while (actifs.length) {
      const suivants = [];
      for (const groupe of actifs) {
        resultat.push(groupe.entrees[groupe.index++]);
        if (groupe.index < groupe.entrees.length) suivants.push(groupe);
      }
      actifs = suivants;
    }
    return resultat;
  }
  function adapterImage(img, source, petite, images) {
    const meta = images?.[source.image];
    if (!meta) { img.src = source.image; return; }
    const [id, largeur, hauteur] = meta;
    const chemin = taille => "assets/catalogue-vignettes/" + id + "-" + taille + ".webp";
    const sources = new Map([480, 720, 1400].map(taille =>
      [Math.max(1, Math.round(largeur * Math.min(1, taille / Math.max(largeur, hauteur)))), chemin(taille)]));
    img.width = largeur; img.height = hauteur;
    img.sizes = petite ? "(max-width: 760px) 46vw, (max-width: 1100px) 30vw, 340px" : "(max-width: 760px) 90vw, 700px";
    img.srcset = [...sources].map(([largeur, chemin]) => chemin + " " + largeur + "w").join(", ");
    img.src = chemin(petite ? 480 : 1400);
  }
  return {empreinteAlias, versionsPubliques, normaliser, indexerRecherche, paginer, panacher, adapterImage};
})();

"use strict";

globalThis.creerBibliothequeCatalogue = (manifest, recevoirIndex, fetcher = (...args) => fetch(...args)) => {
  const enCours = new Map(), partiesChargees = new Set(), details = new Map();
  function compartiment(id) {
    let h = 0;
    for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) & 255;
    return h.toString(16).padStart(2, "0");
  }
  async function documentJSON(entree) {
    if (!entree || !/^assets\/catalogue-(?:index|fiches|routes)\/[a-z0-9-]+\.json$/.test(entree.url))
      throw new Error("Fiche indisponible");
    if (!enCours.has(entree.url)) {
      const demande = (async () => {
        const controle = new AbortController(), delai = setTimeout(()=>controle.abort(),15000);
        try {
          const reponse = await fetcher(entree.url,{signal:controle.signal});
          if (!reponse.ok) throw new Error("Téléchargement interrompu");
          const donnees = await reponse.json();
          if (donnees.revision !== entree.revision) throw new Error("Version du catalogue différente");
          return donnees;
        } finally { clearTimeout(delai); }
      })();
      enCours.set(entree.url, demande);
      demande.finally(() => enCours.delete(entree.url)).catch(() => {});
    }
    return enCours.get(entree.url);
  }
  async function chargerIndex(rayon = "") {
    const attendues = manifest.parties.filter(p => !rayon || p.rayon === rayon);
    let position = 0;
    async function travail() {
      while (position < attendues.length) {
        const partie = attendues[position++];
        if (partiesChargees.has(partie.url)) continue;
        const d = await documentJSON(partie);
        if (!Array.isArray(d.produits) || d.produits.some(p => p.rayon !== partie.rayon)) throw new Error("Index invalide");
        recevoirIndex(d.produits, d.images || {});
        partiesChargees.add(partie.url);
      }
    }
    await Promise.all(Array.from({length:Math.min(4, attendues.length)}, travail));
  }
  function indexCharge(rayon = "") {
    return manifest.parties.filter(p => !rayon || p.rayon === rayon).every(p => partiesChargees.has(p.url));
  }
  async function chargerDetail(p) {
    const entree = p.detailCatalogue;
    if (details.has(entree.url)) {
      const d = details.get(entree.url); details.delete(entree.url); details.set(entree.url, d); return d;
    }
    const d = await documentJSON(entree);
    if (d.produit?.id !== p.id || !Array.isArray(d.produit.variantes)) throw new Error("Identité de fiche différente");
    details.set(entree.url, d);
    while (details.size > 32) details.delete(details.keys().next().value);
    return d;
  }
  async function chargerParId(id) {
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id)) throw new Error("Modèle introuvable");
    const absent = () => Object.assign(new Error("Modèle retiré du catalogue"),{code:"MODELE_RETIRE"});
    if (!manifest.routes[compartiment(id)]) throw absent();
    const annuaire = await documentJSON(manifest.routes[compartiment(id)]);
    const entree = annuaire.routes?.[id];
    if (!entree) throw absent();
    const d = await chargerDetail({id,detailCatalogue:entree});
    return {...d, produit:{...d.produit,detailCatalogue:entree,rangCatalogue:entree.rangCatalogue}};
  }
  return {chargerIndex,indexCharge,chargerDetail,chargerParId};
};

"use strict";

(() => {
  const {lienVersion, adresseFiche, questionPerfecta} = globalThis.whatsappCatalogue;
  const parId = id => document.getElementById(id);
  const recherche = parId("recherche"), famille = parId("famille"), marque = parId("marque");
  const budget = parId("budget"), tri = parId("tri"), grille = parId("grille");
  const facettes = ["couleur", "matiere", "style"].map(parId).filter(Boolean);
  const style = parId("style");
  const commercial = parId("selection-commerciale");
  const motifDestockage = parId("motif-destockage");
  const collections = { prix: "Sélection prix", "en-vue": "Modèles en vue", "meilleures-ventes": "Meilleures ventes FONY", promotions: "Promotions FONY" };
  const fiche = parId("fiche"), devis = parId("devis");
  const lienWhatsApp = parId("envoyer-whatsapp");
  const rendezVous = parId("rendez-vous-selection");
  const lignes = parId("lignes-devis"), etat = parId("etat-devis");
  const boutonsRayons = [...parId("rayons").querySelectorAll("[data-rayon]")];
  const boutonsVues = [...document.querySelectorAll("#navigation-commerciale [data-vue]")];
  const commerce = window.commerceFony || {};
  const catalogueProgressif = window.catalogueBibliotheque;
  const campagne = commerce.evenement;
  const titresVues = { offres: "Offres", destockage: "Déstockage", evenement: campagne?.titre };
  const motifs = { "fin-de-serie": "Fin de série", "dernieres-pieces": "Dernières pièces" };
  const titreInitial = parId("titre-rayon").textContent;
  const rayonInitial = parId("rayon-courant").textContent;
  const stockage = document.body.dataset.stockageDevis || "fony.apercu.boutique.devis.v1";
  const session = "boutique-" + Date.now();
  const euro = {format: montant => new Intl.NumberFormat("fr-FR", {
    minimumFractionDigits: Number.isInteger(montant) ? 0 : 2, maximumFractionDigits: 2
  }).format(montant) + " €"};
  const ordre = new Intl.Collator("fr-BE", { sensitivity: "base", numeric: true });
  const {normaliser, indexerRecherche, paginer, adapterImage} = globalThis.moteurCatalogue;
  const jourBelge = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Brussels", year: "numeric", month: "2-digit", day: "2-digit" });
  const prixDuJour = v => v.offre?.prix ?? v.prix;
  const estChaise = p => /^Chaises?(?: |$)/i.test(p.famille);
  const unite = p => estChaise(p) ? "TVAC par chaise" : "TVAC par pièce";
  const prixUnitaire = (p, montant) => montant == null ? "" : euro.format(montant) + " " + unite(p);
  function explicationDevis(p, livraisonPerfecta) {
    const debut = p.rayon === "Salon" ? "Le prix dépend de la composition et du revêtement." : "Le prix dépend des dimensions et de la finition.";
    return [debut, "Choisissez votre version et ajoutez-la à votre sélection pour en parler avec nous.", (livraisonPerfecta ? "" : window.contactFony?.livraison)].filter(Boolean).join(" ");
  }
  const tarif = (p, v) => (v.offre ? "Offre FONY · " : "") + prixUnitaire(p, prixDuJour(v));
  function dateISO(texte) {
    if (typeof texte !== "string" || !/^\d{4}-\d\d-\d\d$/.test(texte)) return false;
    const date = new Date(texte + "T00:00:00Z");
    return Number.isFinite(date.valueOf()) && date.toISOString().slice(0, 10) === texte;
  }
  const entierPositif = (valeur, repli) => Number.isSafeInteger(Number(valeur)) && Number(valeur) > 0 ? Number(valeur) : repli;
  function donneesVariante(p, v) {
    const prix = v.prix == null || v.prix === "" || !Number.isFinite(Number(v.prix)) ? null : Number(v.prix);
    const correspond = ligne => v.reference && ligne.produit === p.id && ligne.reference === v.reference;
    const stock = commerce.destockage?.find(correspond);
    // L’assembleur conserve les offres embarquées uniquement pour les anciens lots hors registre.
    const centralisees = commerce.offres?.filter(correspond);
    const offres = centralisees?.length ? centralisees : v.offres || [];
    return {
      ...v, cle: v.clePublique, prix,
      destockage: stock && Object.hasOwn(motifs, stock.motif) ? motifs[stock.motif] : "",
      offres: offres.filter(o => dateISO(o.debut) && dateISO(o.fin) && o.debut <= o.fin
        && Number.isFinite(o.prix) && o.prix > 0 && o.prix < prix),
      pas: entierPositif(v.pas, 1), minimum: entierPositif(v.minimum, entierPositif(v.pas, 1))
    };
  }
  function preparerModele(p) {
    if (catalogueProgressif) {
      p = {...p}; delete p.galerie; delete p.caracteristiques; delete p.planTechnique;
      p.variantes = p.variantes.map(v => {const copie = {...v}; delete copie.planTechnique; return copie;});
    }
    const options = p.variantes?.length ? p.variantes : [{ finition: "À préciser en magasin", prix: null }];
    const variantes = globalThis.moteurCatalogue.versionsPubliques(options, p.id).map(v => donneesVariante(p, v));
    if (p.ficheSalon?.conseilComposition) {
      variantes.push(donneesVariante(p, {
        id: "composition-magasin", clePublique: "composition-magasin", libelleChoix: "Composition à définir ensemble en magasin", finition: "Composition à définir ensemble en magasin", prix: null
      }));
    }
    return { ...p, variantes };
  }
  const produits = (window.produitsFony || []).map(preparerModele);
  const modeles = new Map(produits.map(p => [p.id, p]));
  const textesRecherche = indexerRecherche(produits, attributs);
  const collectionsAPreciser = {"marnix":{"nom":"Marnix","marque":"Bauwens","url":"/collections-salle-a-manger/marnix","minimum":1,"pas":1,"attente":"Meuble et largeur à préciser","choix":[{"cle":"dressoir-189","libelle":"Dressoir · 189 cm","url":"/collections-salle-a-manger/marnix#dressoir-189-cm"},{"cle":"dressoir-248","libelle":"Dressoir · 248 cm","url":"/collections-salle-a-manger/marnix#dressoir-248-cm"},{"cle":"vitrine-130","libelle":"Vitrine · 130 cm","url":"/collections-salle-a-manger/marnix#vitrine-130-cm"},{"cle":"meuble-tv-130","libelle":"Meuble TV · 130 cm","url":"/collections-salle-a-manger/marnix#meuble-tv-130-cm"},{"cle":"meuble-tv-175","libelle":"Meuble TV · 175 cm","url":"/collections-salle-a-manger/marnix#meuble-tv-175-cm"}]},"valerio":{"nom":"Valerio","marque":"Bauwens","url":"/collections-salle-a-manger/valerio","minimum":1,"pas":1,"attente":"Meuble à préciser","choix":[{"cle":"dressoir-3-portes-3-tiroirs","libelle":"Dressoir · 237 cm · 3 portes et 3 tiroirs","url":"/collections-salle-a-manger/valerio#dressoir-3-portes-3-tiroirs"},{"cle":"dressoir-4-portes","libelle":"Dressoir · 237 cm · 4 portes","url":"/collections-salle-a-manger/valerio#dressoir-4-portes"},{"cle":"bar-haut","libelle":"Bar haut · 134 cm","url":"/collections-salle-a-manger/valerio#bar-haut"}]}};
  const panier = new Map();
  let rayon = "", produitOuvert, choixOuvert, choixAdresse, optionsFiche = [];
  let retourFiche, retourDevis, rafraichirFiche, jour = "";
  let rappelSelection;
  let vue = "catalogue", evenementVisible = false;
  let pageCourante = 1, resultatsCourants = [], rechercheEnAttente;
  let revisionAffichage = 0, revisionFiche = 0, restauration = Promise.resolve();
  const bibliotheque = catalogueProgressif ? globalThis.creerBibliothequeCatalogue(catalogueProgressif, (nouveaux, images) => {
    const ajoutes = nouveaux.filter(p => !modeles.has(p.id)).map(preparerModele);
    for (const p of ajoutes) { produits.push(p); modeles.set(p.id, p); }
    produits.sort((a,b) => a.rangCatalogue - b.rangCatalogue);
    indexerRecherche(ajoutes, attributs, textesRecherche);
    Object.assign(window.imagesCatalogue, images);
  }) : null;
  // (11/12/2026, lot vitesse) Téléchargements d'avance : de simples requêtes qui remplissent le cache du navigateur, sans toucher
  // à l'état de la page. Les index des rayons après l'affichage (le premier filtre n'attend plus le réseau), la fiche d'un
  // modèle dès l'appui sur sa carte ou après un court survol à la souris. Coupé avec l'économiseur de données.
  const connexion = (typeof navigator !== "undefined" && navigator.connection) || {};
  const economie = connexion.saveData || /(^|-)2g$/.test(connexion.effectiveType || "");
  const dejaDemande = new Set();
  function prechauffer(url) {
    if (economie || !url || dejaDemande.has(url) || typeof fetch !== "function") return Promise.resolve();
    dejaDemande.add(url);
    try { return fetch(url, { priority: "low" }).then(r => r.arrayBuffer()).catch(() => { dejaDemande.delete(url); }); }
    catch { dejaDemande.delete(url); return Promise.resolve(); }
  }
  if (bibliotheque && !economie && typeof window !== "undefined" && typeof window.addEventListener === "function") {
    window.addEventListener("load", () => setTimeout(() => {
      const auRepos = window.requestIdleCallback || (f => setTimeout(f, 300));
      // Une partie à la fois (jamais 40 requêtes d'un coup), les 8 premières au plus : le reste vient à la demande.
      auRepos(async () => {
        for (const partie of catalogueProgressif.parties.slice(0, 8)) await prechauffer(partie.url);
      }, { timeout: 3000 });
    }, 800), { once: true });
  }
  const prixGrille = v => vue === "catalogue" ? v.prix : prixDuJour(v);

  function messageChargement(texte, erreur = false) {
    parId("etat-chargement").textContent = texte;
    parId("etat-chargement").hidden = !texte;
    parId("reessayer-chargement").hidden = !erreur;
  }
  // Deux demandes du même modèle au chargement (sélection enregistrée et lien de la fiche) partagent un seul
  // téléchargement : sans cela, le modèle entrait deux fois dans la grille.
  const modelesEnCours = new Map();
  function trouverModele(id) {
    if (modeles.has(id)) return Promise.resolve(modeles.get(id));
    if (!bibliotheque) return Promise.resolve(null);
    if (!modelesEnCours.has(id)) modelesEnCours.set(id, chargerModele(id).finally(() => modelesEnCours.delete(id)));
    return modelesEnCours.get(id);
  }
  async function chargerModele(id) {
    const d = await bibliotheque.chargerParId(id);
    if (modeles.has(id)) return modeles.get(id);
    const p = preparerModele(d.produit);
    modeles.set(id, p); produits.push(p); produits.sort((a,b)=>a.rangCatalogue-b.rangCatalogue);
    indexerRecherche([p], attributs, textesRecherche); Object.assign(window.imagesCatalogue, d.images);
    jour = ""; offresDuJour();
    return p;
  }
  async function modeleComplet(p) {
    if (!bibliotheque) return p;
    const d = await bibliotheque.chargerDetail(p);
    Object.assign(window.imagesCatalogue, d.images);
    // Les prix et offres restent ceux de l’index courant ; les plans ne sont
    // téléchargés qu’avec la fiche. Le gros document n’est pas gardé dans l’index.
    const variantes = globalThis.moteurCatalogue.versionsPubliques(d.produit.variantes, p.id).map(v=>donneesVariante(d.produit,v));
    return {...p,...d.produit,variantes:p.variantes.map(v => {
      const vue = {...v,planTechnique:variantes.find(f=>f.cle===v.cle)?.planTechnique};
      Object.defineProperties(vue, {prix:{enumerable:true,get:()=>v.prix},offre:{enumerable:true,get:()=>v.offre}});
      return vue;
    })};
  }

  function offresDuJour() {
    const maintenant = jourBelge.format(new Date());
    if (maintenant === jour) return false;
    jour = maintenant;
    const campagneEnCours = campagne?.actif === true && campagne.id && campagne.titre?.trim()
      && dateISO(campagne.debut) && dateISO(campagne.fin) && campagne.debut <= jour && jour <= campagne.fin;
    let changement = false;
    for (const p of produits) for (const v of p.variantes) {
      const actives = v.offres.filter(o => o.debut <= jour && jour <= o.fin &&
        (!o.evenement || (campagneEnCours && o.evenement === campagne.id)));
      const offre = actives.length === 1 ? actives[0] : undefined;
      if (offre !== v.offre) changement = true;
      v.offre = offre;
    }
    evenementVisible = Boolean(campagneEnCours && produits.some(p => p.variantes.some(v => v.offre?.evenement === campagne.id)));
    return changement;
  }
  function dansVue(v) {
    switch (vue) {
      case "offres": return Boolean(v.offre);
      case "destockage": return Boolean(v.destockage);
      case "evenement": return evenementVisible && v.offre?.evenement === campagne.id;
      default: return true;
    }
  }
  function eligible(v, nom) {
    return !nom || (nom === "promotions" ? Boolean(v.offre) : (v.selections || []).includes(nom));
  }

  function element(tag, classe, texte) {
    const n = document.createElement(tag);
    if (classe) n.className = classe;
    if (texte != null) n.textContent = texte;
    return n;
  }

  function bouton(classe, texte, action) {
    const n = element("button", classe, texte);
    n.type = "button";
    n.addEventListener("click", action);
    return n;
  }

  function image(p, classe, petite, variante) {
    const cadre = element("span", classe);
    cadre.dataset.photoModele = p.id;
    const vueModele = variante?.vueModele || (p.vueModele && variante && !variante.image);
    const autreFinition = !petite && variante && !variante.image && !vueModele && p.marque === "Maxfurn" && estChaise(p)
      ? p.variantes.find(v => v.image && v.finition) : null;
    const source = autreFinition || (variante && Object.hasOwn(variante, "image") && (!vueModele || variante.image) ? variante : p);
    if (source.image) {
      const url = new URL(source.image, document.baseURI);
      if (url.protocol === "data:" || (url.protocol === location.protocol && url.host === location.host)) {
        const img = element("img");
        img.alt = source.alt || [p.modele, variante?.image && variante.finition].filter(Boolean).join(" · ");
        if (petite) img.loading = "lazy";
        img.decoding = "async";
        adapterImage(img, source, petite, window.imagesCatalogue);
        if (source.credit) img.title = source.credit;
        cadre.append(img);
        if (!petite && (source.credit || vueModele || autreFinition)) {
          const precision = autreFinition ? "Finition choisie non illustrée." : vueModele && "Visuel du modèle : la finition illustrée peut différer de votre choix.";
          const mention = precision && source.credit && !/[.!?…]\s*$/.test(source.credit)
            ? source.credit.trimEnd() + "." : source.credit;
          const credit = [autreFinition && "Modèle présenté en " + autreFinition.finition + ".", mention, precision].filter(Boolean).join(" ");
          cadre.append(element("small", "fiche-credit", credit));
        }
      }
    }
    if (!cadre.firstChild) cadre.textContent = source === variante ? "Photo de cette finition non disponible" : "Photo non disponible";
    return cadre;
  }

  function dansBudget(prix, borne) {
    switch (borne) {
      case "moins-100": return prix != null && prix < 100;
      case "100-500": return prix != null && prix >= 100 && prix < 500;
      case "500-1000": return prix != null && prix >= 500 && prix < 1000;
      case "1000-plus": return prix != null && prix >= 1000;
      case "sur-devis": return prix == null;
      default: return true;
    }
  }

  function assortirOptions(select, valeurs) {
    const selection = select.value, vide = select.options[0].textContent;
    const noms = new Set(valeurs.filter(Boolean));
    if (selection) noms.add(selection);
    select.replaceChildren(new Option(vide, ""), ...[...noms].sort(ordre.compare).map(v => new Option(v, v)));
    select.value = selection;
  }

  function attributs(p, v, nom) {
    const liste = valeur => (Array.isArray(valeur) ? valeur : [valeur]).filter(x => typeof x === "string" && x.trim());
    const valeurs = liste(v[nom]);
    return valeurs.length ? valeurs : liste(p[nom]);
  }
  function deFacettes(p, v, sauf) {
    return facettes.every(f => f === sauf || !f.value || attributs(p, v, f.id).includes(f.value));
  }

  function premierPrix(variantes, obtenirPrix = prixDuJour) {
    return variantes.reduce((choix, v) => obtenirPrix(v) != null && (obtenirPrix(choix) == null || obtenirPrix(v) < obtenirPrix(choix)) ? v : choix);
  }

  let varianteDeRetour;
  function carte({ p, variantes, choix }, position) {
    if (varianteDeRetour?.modele === p.id) {
      choix = versionDemandee(variantes, varianteDeRetour.variante) || choix;
    }
    const n = p.pageCatalogue ? element("a", "carte-produit") : element("button", "carte-produit");
    if (p.pageCatalogue) n.href = p.pageCatalogue;
    else n.type = "button";
    n.addEventListener("click", event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      ouvrirFiche(p, variantes, choix, n);
    });
    const prechaufferFiche = () => prechauffer(p.detailCatalogue?.url);
    let survol;
    n.addEventListener("pointerenter", e => { if (e.pointerType === "mouse") survol = setTimeout(prechaufferFiche, 120); }, { passive: true });
    n.addEventListener("pointerleave", () => clearTimeout(survol), { passive: true });
    n.dataset.produit = p.id;
    const corps = element("span", "carte-contenu");
    const versionChiffree = p.variantes.length > 1 || p.marque === "Perfecta";
    corps.append(element("span", "carte-marque", p.marque), element("strong", "carte-nom", p.modele),
      element("span", "carte-famille", p.sousTitre || p.famille));
    // (13/12/2026, refonte « showroom ») sans prix à afficher, la carte montre le meuble, sa marque et sa famille : ni
    // « Sur devis » ni phrase sur le devis dans la grille ; la fiche garde l'explication.
    if (prixGrille(choix) != null) corps.append(element("span", "carte-prix", prixUnitaire(p, prixGrille(choix)) + (versionChiffree ? " · " + [choix.libelleChoix, choix.dimensions && !choix.libelleChoix.includes(choix.dimensions) && choix.dimensions].filter(Boolean).join(" · ") : "")));
    if (vue === "catalogue" && choix.offre) corps.append(element("span", "carte-prix-habituel", tarif(p, choix)));
    if (vue === "destockage") corps.append(element("span", "carte-statut", choix.destockage));
    corps.append(element("span", "carte-action", "Découvrir"));
    const finitionCiblee = variantes.length < p.variantes.length || p.variantes.length === 1;
    const visuel = image(p, "carte-visuel", true, finitionCiblee || choix.image ? choix : undefined);
    const photo = visuel.querySelector("img");
    if (photo && position < 2) { photo.loading = "eager"; if (position === 0) photo.fetchPriority = "high"; }
    n.append(visuel, corps);
    return n;
  }

  // Alterner les groupes de familles, budgets et finitions en un seul passage.
  function panacher(modeles) {
    return globalThis.moteurCatalogue.panacher(modeles, prixGrille, attributs, ordre.compare);
  }

  function afficherPage(deplacement = false) {
    const page = paginer(resultatsCourants, pageCourante);
    const totalInitial = bibliotheque && !bibliotheque.indexCharge() && !rayon && !recherche.value &&
      !famille.value && !marque.value && !budget.value && vue === "catalogue" && tri.value === "selection";
    const total = totalInitial ? (catalogueProgressif.totalGrille ?? catalogueProgressif.total) : resultatsCourants.length;
    const pages = Math.max(1, Math.ceil(total / 24));
    pageCourante = page.page;
    grille.replaceChildren(...page.entrees.map(carte));
    parId("pagination").hidden = pages <= 1;
    parId("page-precedente").disabled = page.page === 1;
    parId("page-suivante").disabled = page.page === pages;
    parId("etat-pagination").textContent = resultatsCourants.length
      ? (page.debut + 1) + "–" + page.fin + " sur " + total + " modèles · Page " + page.page + " / " + pages : "";
    if (deplacement) {
      const titre = parId("titre-rayon"); titre.tabIndex = -1;
      titre.focus({preventScroll:true}); titre.scrollIntoView({block:"start"});
    }
  }

  // (12/12/2026) Le nom affiché d'un rayon est celui de son bouton, le même que dans le menu du site : « Séjour » se lit
  // « Meubles TV et bibliothèques ». La clé du rayon (adresses partagées, données) ne change pas.
  const nomRayon = cle => boutonsRayons.find(b => b.dataset.rayon === cle)?.textContent.trim() || cle;
  // (12/12/2026, nino) Un rayon de moins de 5 modèles n'est pas masqué : une courte mention dit qu'il est en construction et
  // renvoie vers le magasin, le téléphone et WhatsApp (message déjà écrit avec le nom du rayon). Ni date ni nombre promis.
  function actualiserNoteRayon() {
    const note = parId("rayon-en-construction");
    const total = rayon ? window.catalogueBibliotheque?.rayons?.[rayon] ?? produits.filter(p => p.rayon === rayon).length : 0;
    note.hidden = vue !== "catalogue" || !rayon || total >= 5;
    if (note.hidden || note.dataset.rayon === rayon) return;
    note.dataset.rayon = rayon;
    const lien = (texte, href, dehors) => {
      const a = element("a", "", texte); a.href = href;
      if (dehors) { a.target = "_blank"; a.rel = "noopener noreferrer"; }
      return a;
    };
    const telephone = window.contactFony?.telephone, whatsapp = window.contactFony?.whatsapp;
    const magasin = "https://fony.be/magasin-contact";
    const contacts = [];
    if (telephone) contacts.push("appelez le ", lien(telephone.affiche, "tel:" + telephone.international), ", ");
    if (whatsapp) contacts.push(lien("écrivez-nous sur WhatsApp", whatsapp + "?text="
      + encodeURIComponent("Bonjour, j’aimerais un renseignement sur votre rayon " + rayon.toLocaleLowerCase("fr") + "."), true), " ou ");
    note.replaceChildren("Ce rayon est en construction : d’autres modèles sont à voir ",
      lien("au magasin", magasin), " et dans nos catalogues. Pour un renseignement sur un produit, ",
      ...contacts, lien(contacts.length ? "passez au magasin" : "Passez au magasin", magasin), ".");
  }
  function actualiserTitreRayon() {
    parId("titre-rayon").textContent = vue === "catalogue"
      ? [nomRayon(rayon), style?.value].filter(Boolean).join(" · ") || titreInitial : titresVues[vue];
  }

  function auRepos() {
    return vue === "catalogue" && !rayon && !recherche.value.trim() && !famille.value && !marque.value
      && !budget.value && !commercial?.value && !motifDestockage?.value && !facettes.some(f => f.value)
      && tri.value === "selection";
  }
  function actualiserTyron() {
    const carte = parId("carte-exception");
    if (carte) carte.hidden = !auRepos();
  }
  async function afficherGrille() {
    actualiserTyron();
    const demande = ++revisionAffichage;
    try {
      if (bibliotheque && !bibliotheque.indexCharge(rayon)) {
        actualiserTitreRayon();
        if (style?.value || rayon || famille.value || tri.value !== "selection") {
          grille.replaceChildren();
          parId("compte").textContent = "";
          parId("pagination").hidden = true;
          parId("vide").hidden = true;
          const vedette = parId("dario-vedette");
          if (vedette) vedette.hidden = true;
        }
        messageChargement("Recherche dans le catalogue…");
        await bibliotheque.chargerIndex(rayon);
        jour = ""; offresDuJour();
      }
      if (demande !== revisionAffichage) return false;
      messageChargement(""); rendreGrille(); return true;
    } catch {
      if (demande === revisionAffichage) messageChargement("Le catalogue n’a pas pu être chargé. Réessayez ou contactez le magasin.", true);
      return false;
    }
  }
  function rendreGrille() {
    clearTimeout(rechercheEnAttente);
    if (grille.closest("[hidden]")) return;
    const mots = normaliser(recherche.value).split(" ").filter(Boolean);
    const dansSection = produits.filter(p => p.id !== "tyron").map(p => ({ p, variantes: p.variantes.filter(dansVue) })).filter(item => item.variantes.length);
    let duRayon = dansSection.filter(({ p }) => !rayon || p.rayon === rayon);
    if (rayon && famille.value && !duRayon.some(({p}) => p.famille === famille.value)) famille.value = "";
    if (motifDestockage) {
      const actif = vue === "destockage" && dansSection.length > 0;
      parId("filtre-destockage").hidden = !actif;
      for (const option of motifDestockage.options) {
        option.disabled = Boolean(option.value && !dansSection.some(({ variantes }) =>
          variantes.some(v => v.destockage === motifs[option.value])));
      }
      if (actif && motifDestockage.value) duRayon = duRayon.map(({ p, variantes }) => ({
        p, variantes: variantes.filter(v => v.destockage === motifs[motifDestockage.value])
      })).filter(item => item.variantes.length);
    }
    for (const f of facettes) {
      const valeurs = new Set(duRayon.flatMap(({ p, variantes }) => variantes.flatMap(v => attributs(p, v, f.id))));
      f.closest("[data-facette]").hidden = !valeurs.size;
      if (f.value && !valeurs.has(f.value)) f.value = "";
    }
    const candidats = [];
    for (const { p, variantes: offertes } of duRayon) {
      const variantes = offertes.filter(v => {
        const texte = textesRecherche.get(v);
        return mots.every(m => texte.includes(m));
      });
      if (variantes.length) candidats.push({ p, variantes });
    }
    if (commercial) {
      const precedent = commercial.value;
      const valeurs = Object.keys(collections).filter(nom => (vue === "catalogue" || nom !== "promotions")
        && dansSection.some(({ variantes }) => variantes.some(v => eligible(v, nom))));
      commercial.replaceChildren(new Option("Toutes les sélections", ""), ...valeurs.map(nom => new Option(collections[nom], nom)));
      commercial.value = valeurs.includes(precedent) ? precedent : "";
      parId("bloc-selection").hidden = !valeurs.length;
    }
    const enSelection = candidats.map(({ p, variantes }) => ({ p, variantes: variantes.filter(v => eligible(v, commercial?.value) && deFacettes(p, v)) }));
    const enPrix = enSelection.map(({ p, variantes }) => ({ p, variantes: variantes.filter(v => dansBudget(prixGrille(v), budget.value)) }))
      .filter(x => x.variantes.length);
    const deFamille = x => !famille.value || x.p.famille === famille.value;
    const deMarque = x => !marque.value || x.p.marque === marque.value;
    assortirOptions(famille, enPrix.filter(deMarque).map(x => x.p.famille));
    assortirOptions(marque, enPrix.filter(deFamille).map(x => x.p.marque));
    const desModeles = candidats.filter(x => deFamille(x) && deMarque(x));
    for (const f of facettes) {
      const valeurs = desModeles.flatMap(({ p, variantes }) => variantes
        .filter(v => dansBudget(prixGrille(v), budget.value) && eligible(v, commercial?.value) && deFacettes(p, v, f))
        .flatMap(v => attributs(p, v, f.id)));
      assortirOptions(f, valeurs);
    }
    const compatibles = enSelection.filter(x => deFamille(x) && deMarque(x));
    for (const option of budget.options) {
      option.disabled = Boolean(option.value && option.value !== budget.value &&
        !compatibles.some(x => x.variantes.some(v => dansBudget(prixGrille(v), option.value))));
    }
    if (commercial) for (const option of commercial.options) {
      option.disabled = Boolean(option.value && option.value !== commercial.value &&
        !desModeles.some(x => x.variantes.some(v => deFacettes(x.p, v) && dansBudget(prixGrille(v), budget.value) && eligible(v, option.value))));
    }
    let visibles = enPrix.filter(x => deFamille(x) && deMarque(x)).map(x => ({ ...x, choix: premierPrix(x.variantes, prixGrille) }));
    if (tri.value === "selection" && vue !== "catalogue") visibles = panacher(visibles);
    if (tri.value === "selection" && vue === "catalogue" && !rayon) {
      // Présenter une pièce de chaque rayon avant le modèle suivant.
      const passages = new Map();
      const rang = new Map();
      for (const {p} of visibles) {
        const passage = passages.get(p.rayon) || 0;
        rang.set(p.id, passage);
        passages.set(p.rayon, passage + 1);
      }
      visibles.sort((a, b) => rang.get(a.p.id) - rang.get(b.p.id));
    }
    if (tri.value === "nom") visibles.sort((a, b) => ordre.compare(a.p.modele, b.p.modele));
    if (["prix-croissant", "prix-decroissant"].includes(tri.value)) {
      const sens = tri.value === "prix-croissant" ? 1 : -1;
      visibles.sort((a, b) => {
        const x = prixGrille(a.choix), y = prixGrille(b.choix);
        return (x == null) - (y == null) || sens * (x - y) || ordre.compare(a.p.modele, b.p.modele);
      });
    }
    pageCourante = 1;
    actualiserTyron();
    resultatsCourants = visibles;
    afficherPage();
    const vide = parId("vide");
    const exception = parId("carte-exception");
    vide.hidden = visibles.length > 0 || Boolean(exception && !exception.hidden);
    const sansSelection = !dansSection.length && vue !== "catalogue";
    document.body.classList.toggle("selection-vide", sansSelection);
    parId("lien-canapes-angle").hidden = vue !== "catalogue" || rayon !== "Salon";
    actualiserNoteRayon();
    if (!visibles.length) {
      const titreVide = { offres: "Aucune offre en cours", destockage: "Aucun article en déstockage" };
      vide.querySelector("h2").textContent = sansSelection ? titreVide[vue] || "Aucun article pour le moment" : "Aucun meuble trouvé";
      const aidesVides = {
        offres: "Retrouvez les meubles et leurs prix habituels dans le catalogue.",
        destockage: "Les fins de série et les dernières pièces disponibles apparaîtront ici."
      };
      const canapeLit = vue === "catalogue" && /^canapes? lits?$/.test(mots.join(" "));
      parId("lien-canapes-lits").hidden = !canapeLit;
      const aide = vide.querySelector("p");
      aide.hidden = canapeLit;
      aide.textContent = sansSelection ? aidesVides[vue] : "Essayez un autre mot ou élargissez les filtres.";
      const retour = vide.querySelector("[data-effacer-filtres]");
      retour.textContent = sansSelection ? "Voir le catalogue" : "Effacer les filtres";
      retour.dataset.retourCatalogue = String(sansSelection);
    }
    const total = bibliotheque && !bibliotheque.indexCharge() && !rayon && !recherche.value && vue === "catalogue"
      ? (catalogueProgressif.totalGrille ?? catalogueProgressif.total) : visibles.length;
    parId("compte").textContent = total + (total > 1 ? " modèles" : " modèle");
    actualiserTitreRayon();
    parId("rayon-courant").textContent = [titresVues[vue], nomRayon(rayon)].filter(Boolean).join(" / ") || rayonInitial;
    document.body.dataset.vue = vue;
    for (const b of boutonsVues) {
      b.setAttribute("aria-pressed", String(b.dataset.vue === vue));
      if (b.dataset.vue === "evenement") {
        b.hidden = !evenementVisible;
        if (evenementVisible) b.querySelector("[data-titre-evenement]").textContent = campagne.titre;
      }
    }
    for (const b of boutonsRayons) b.setAttribute("aria-pressed", String(b.dataset.rayon === rayon));
    const vedette = parId("dario-vedette");
    if (vedette) {
      const dario = modeles.get("dario"), variante = dario?.variantes.find(v => v.cle === "venga-wood-108-anodic-brown");
      const filtresActifs = [rayon, recherche.value.trim(), famille.value, marque.value, budget.value,
        commercial?.value, ...facettes.map(f => f.value), tri.value !== "selection"].some(Boolean);
      vedette.hidden = vue !== "catalogue" || !variante || variante.prix == null || filtresActifs;
      if (!vedette.hidden) {
        vedette.href = ancre(dario, variante);
        parId("nom-dario").textContent = dario.modele;
        parId("prix-dario").textContent = euro.format(variante.prix);
        if (parId("unite-dario")) parId("unite-dario").textContent = unite(dario);
        if (parId("finition-dario")) parId("finition-dario").textContent = variante.finition;
      }
    }
    if (bibliotheque && !bibliotheque.indexCharge() && !rayon && !recherche.value && vue === "catalogue") {
      const filtres = catalogueProgressif.filtres;
      if (filtres) {
        assortirOptions(famille, filtres.familles); assortirOptions(marque, filtres.marques);
        for (const f of facettes) {
          const valeurs = filtres.facettes[f.id] || [];
          f.closest("[data-facette]").hidden = !valeurs.length; assortirOptions(f,valeurs);
        }
      }
    }
  }

  const codeStyle = libelle => normaliser(libelle).replaceAll(" ", "-");
  const stylesCatalogue = catalogueProgressif?.filtres?.facettes?.style
    ?? [...new Set(produits.flatMap(p => p.variantes.flatMap(v => attributs(p, v, "style"))))];
  function filtresAdresse() {
    const params = new URLSearchParams();
    if (rayon) params.set("rayon", rayon);
    if (famille.value) params.set("famille", famille.value);
    if (tri.value !== "selection") params.set("tri", tri.value);
    if (style?.value) params.set("style", codeStyle(style.value));
    return params.toString();
  }
  function ecrireFiltres() {
    const filtres = filtresAdresse();
    const hash = filtres ? "#" + filtres : "";
    if (hash !== location.hash) naviguer(hash, true);
  }
  async function changerFiltres() {
    ecrireFiltres();
    const adresse = location.href;
    if (await afficherGrille() && location.href === adresse) ecrireFiltres();
  }
  function lireFiltres(params) {
    const piece = boutonsRayons.find(b => b.dataset.rayon === params.get("rayon"))?.dataset.rayon || "";
    const familles = catalogueProgressif?.filtres?.familles ?? produits.map(p => p.famille);
    const type = familles.includes(params.get("famille")) ? params.get("famille") : "";
    const ordre = [...tri.options].some(o => o.value === params.get("tri")) ? params.get("tri") : "selection";
    const libelle = stylesCatalogue.find(s => codeStyle(s) === params.get("style")) || "";
    if (rayon === piece && famille.value === type && tri.value === ordre && (style?.value || "") === libelle) return false;
    reinitialiserFiltres();
    rayon = piece;
    tri.value = ordre;
    assortirOptions(famille, familles);
    famille.value = type;
    if (style && libelle) {
      assortirOptions(style, stylesCatalogue);
      style.value = libelle;
      style.closest("[data-facette]").hidden = false;
    }
    return true;
  }
  function cibler(element) {
    element.focus({preventScroll:true});
    element.scrollIntoView({block:"center"});
  }
  function carteVisible(id) {
    return [...grille.children].find(n => n.dataset.produit === id);
  }
  function retrouverCarte(id) {
    const rang = resultatsCourants.findIndex(({p}) => p.id === id);
    if (rang < 0) return;
    pageCourante = 1 + Math.floor(rang / 24);
    afficherPage();
    cibler(carteVisible(id));
  }
  const champsRetour = [recherche, marque, budget, commercial, motifDestockage, ...facettes].filter(Boolean);
  function memoriserRetour(e) {
    const lien = e.target.closest("[data-fiche-technique]");
    if (!lien || e.defaultPrevented || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || lien.target === "_blank") return;
    const retour = {
      modele: lien.dataset.ficheTechnique, depuisIndex: Boolean(lien.closest("#fiches-techniques")),
      filtres: filtresAdresse(), vue: vue === "catalogue" ? "" : vue, page: pageCourante,
      champs: Object.fromEntries(champsRetour.map(champ => [champ.id, champ.value])),
      variante: fiche.open ? choixOuvert?.cle : "", x: window.scrollX, y: window.scrollY,
      premiereGrille: Boolean(bibliotheque && !bibliotheque.indexCharge() && auRepos() && pageCourante === 1),
      defilement: history.scrollRestoration, origine: location.pathname, date: Date.now()
    };
    try {
      history.replaceState({...history.state, departCatalogue: retour}, "", location.href);
      if (retour.defilement) history.scrollRestoration = "manual";
    }
    catch { /* Le lien de retour reste disponible. */ }
    try { sessionStorage.setItem("fony.catalogue.retour", JSON.stringify(retour)); }
    catch { /* Précédent garde son état même si le stockage est bloqué. */ }
  }

  function retourALire() {
    if (history.state?.departCatalogue) return history.state.departCatalogue;
    try {
      const retour = JSON.parse(sessionStorage.getItem("fony.catalogue.revenir"));
      sessionStorage.removeItem("fony.catalogue.revenir");
      const params = new URLSearchParams(location.hash.slice(1));
      if (retour?.champs && Date.now() - retour.date < 30 * 60 * 1000
          && retour.modele === (params.get("carte") || params.get("lien-fiche"))) return retour;
    } catch { /* Le fragment contient aussi la cible de repli. */ }
  }

  let adresseEnRestauration;
  async function restaurerRetour(retour, depuisCache = false) {
    const adresse = location.href;
    adresseEnRestauration = adresse;
    try { await restaurerListe(retour, adresse, depuisCache); }
    finally {
      if (retour.defilement) history.scrollRestoration = retour.defilement;
      if (adresseEnRestauration === adresse) adresseEnRestauration = undefined;
    }
  }

  async function restaurerListe(retour, adresse, depuisCache) {
    if (fiche.open) fiche.close();
    // La page gardée par le navigateur a encore sa liste, sa pagination et ses filtres.
    // Une version choisie dans le dialogue doit en revanche être reportée sur la carte.
    if (!depuisCache || retour.variante) {
      lireVue();
      lireFiltres(new URLSearchParams(retour.filtres));
      for (const champ of champsRetour) {
        const valeur = retour.champs[champ.id] || "";
        if (valeur && champ.tagName === "SELECT" && ![...champ.options].some(o => o.value === valeur)) {
          champ.add(new Option(valeur, valeur));
        }
        champ.value = valeur;
      }
      varianteDeRetour = retour;
      // Une entrée depuis les 24 premières cartes garde la même disposition au retour à froid.
      if (retour.premiereGrille && (retour.modele === "tyron" || retour.depuisIndex || carteVisible(retour.modele))) rendreGrille();
      else if (!await afficherGrille() || location.href !== adresse) return;
      const rang = resultatsCourants.findIndex(({p}) => p.id === retour.modele);
      pageCourante = rang >= 0 && !retour.depuisIndex ? 1 + Math.floor(rang / 24) : retour.page;
      afficherPage();
    }
    const index = parId("fiches-techniques");
    let cible = carteVisible(retour.modele);
    if (retour.modele === "tyron") {
      cible = parId("carte-exception");
      if (cible?.hidden) cible = recherche;
    } else if (retour.depuisIndex && index) {
      if (index.tagName === "DETAILS") index.open = true;
      cible = [...index.querySelectorAll("[data-fiche-technique]")].find(n => n.dataset.ficheTechnique === retour.modele);
    }
    // À froid, attendre la mise en page avant de rendre la position et le focus.
    if (!depuisCache && ["loading", "interactive"].includes(document.readyState)) {
      await new Promise(resolve => window.addEventListener("load", resolve, {once:true}));
    }
    if (!depuisCache && document.fonts) await document.fonts.ready;
    if (window.requestAnimationFrame) await new Promise(resolve => window.requestAnimationFrame(resolve));
    if (location.href !== adresse) return;
    ecrireFiltres();
    const {departCatalogue, ...autres} = history.state || {};
    history.replaceState(autres, "", location.href);
    cible?.focus({preventScroll:true});
    if (Number.isFinite(retour.y)) window.scrollTo({left:retour.x, top:retour.y, behavior:"instant"});
    else cible?.scrollIntoView({block:"center"});
  }
  document.addEventListener("click", memoriserRetour);
  function reinitialiserFiltres() {
    rayon = recherche.value = famille.value = marque.value = budget.value = "";
    if (commercial) commercial.value = "";
    if (motifDestockage) motifDestockage.value = "";
    for (const f of facettes) f.value = "";
    tri.value = "selection";
  }
  function effacer(actualiserAncre = true) {
    reinitialiserFiltres();
    if (actualiserAncre) ecrireFiltres();
    afficherGrille();
  }

  function remplacerVueURL(valeur, remplacer) {
    const url = new URL(location.href);
    if (valeur === "catalogue") url.searchParams.delete("vue");
    else url.searchParams.set("vue", valeur);
    try {
      if (remplacer) history.replaceState(history.state, "", url);
      else history.pushState(null, "", url);
    } catch {
      if (remplacer) location.replace(url.href);
      else location.assign(url.href);
    }
  }
  function choisirVue(valeur) {
    if (vue === valeur) return;
    vue = valeur;
    remplacerVueURL(vue, false);
    effacer();
  }
  function lireVue() {
    const valeur = new URL(location.href).searchParams.get("vue");
    const disponible = boutonsVues.some(b => b.dataset.vue === valeur)
      && (valeur !== "evenement" || evenementVisible);
    const cible = disponible ? valeur : "catalogue";
    if (valeur && !disponible) remplacerVueURL(cible, true);
    if (cible !== vue) { vue = cible; effacer(false); }
  }
  for (const b of boutonsVues) b.addEventListener("click", () => choisirVue(b.dataset.vue));
  for (const b of boutonsRayons) b.addEventListener("click", () => {
    rayon = b.dataset.rayon;
    const possibles = produits.filter(p => !rayon || rayon === p.rayon);
    if (!possibles.some(p => p.famille === famille.value)) famille.value = "";
    if (!possibles.some(p => p.marque === marque.value && (!famille.value || p.famille === famille.value))) marque.value = "";
    changerFiltres();
  });
  recherche.addEventListener("input", () => {
    actualiserTyron();
    clearTimeout(rechercheEnAttente);
    rechercheEnAttente = setTimeout(afficherGrille, 120);
  });
  for (const [id, sens] of [["page-precedente", -1], ["page-suivante", 1]]) {
    parId(id).addEventListener("click", async () => {
      const cible = pageCourante + sens;
      if (!await afficherGrille()) return;
      pageCourante = cible; afficherPage(true);
    });
  }
  parId("reessayer-chargement").addEventListener("click", () => {
    const params = new URLSearchParams(location.hash.slice(1));
    if (ancreSelection() || params.has("produit") || params.has("modele") || params.has("carte")) lireAncre();
    else changerFiltres();
  });
  parId("aller-aux-meubles")?.addEventListener("click", e => {
    if (!filtresAdresse() || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    const collection = parId("collection");
    collection.focus({preventScroll:true});
    collection.scrollIntoView({block:"start"});
  });
  for (const n of [famille, marque, budget, tri, commercial, motifDestockage, ...facettes].filter(Boolean)) n.addEventListener("change", changerFiltres);
  for (const n of document.querySelectorAll("#reinitialiser,[data-effacer-filtres]")) n.addEventListener("click", () => {
    if (n.dataset.retourCatalogue === "true") {
      choisirVue("catalogue");
      boutonsVues.find(b => b.dataset.vue === "catalogue")?.focus();
    } else effacer();
  });
  const mobile = matchMedia("(max-width: 760px)");
  const panneau = parId("panneau-filtres"), bascule = parId("filtre-mobile");
  let ouvertMobile = false;
  function afficherPanneau() {
    panneau.hidden = mobile.matches && !ouvertMobile;
    bascule.setAttribute("aria-expanded", String(!panneau.hidden));
  }
  bascule.addEventListener("click", () => { ouvertMobile = !ouvertMobile; afficherPanneau(); });
  mobile.addEventListener("change", afficherPanneau);
  afficherPanneau();

  function compteValide(valeur, variante) {
    const n = Number(valeur);
    return /^\d+$/.test(String(valeur)) && Number.isSafeInteger(n) && n >= variante.minimum && (n - variante.minimum) % variante.pas === 0;
  }

  function quantite(v, q, libelle) {
    const n = element("input", "champ-quantite");
    n.type = "number"; n.inputMode = "numeric"; n.required = true;
    n.min = String(v.minimum); n.step = String(v.pas); n.value = String(q);
    n.setAttribute("aria-label", libelle);
    n.addEventListener("input", () => n.setCustomValidity(""));
    return n;
  }

  function verifierQuantite(champ, v) {
    champ.setCustomValidity(compteValide(champ.value, v) ? "" :
      ("Choisissez une quantité à partir de " + v.minimum + ", par pas de " + v.pas + "."));
    return champ.reportValidity();
  }

  const cleLigne = (p, v) => JSON.stringify([p.id, v.cle]);
  const horsPanier = id => id === "tyron";
  const marqueRappel = {rappel: "tyron"};
  const estRappel = entree => entree?.rappel === "tyron" && Object.keys(entree).length === 1;
  let rappelTyron = false, lectureValide, lignesNonResolues = [];
  let revisionPanier = 0, lectureEnCours = false, erreurLecture = "", erreurRetrait = "";
  function sansVersion(p) {
    const [premiere] = p.variantes;
    const regleCommune = p.variantes.every(v => v.minimum === premiere.minimum && v.pas === premiere.pas);
    return {cle: null, libelleChoix: "Version à préciser avec le magasin",
      minimum: Math.min(...p.variantes.map(v => v.minimum)), pas: regleCommune ? premiere.pas : 1, prix: null};
  }
  function lignesAEnregistrer(selection) {
    const entrees = [...selection.values()].map(({p, v, q}) => [p.id, v.cle, q]);
    entrees.push(...lignesNonResolues.map(l => l.entree));
    if (rappelTyron) entrees.push(marqueRappel);
    return entrees;
  }
  function enregistrer(entrees) {
    // Une lecture refusée, un format inconnu ou une modification dans un autre onglet interdit d'écraser la clé.
    if (lectureValide === undefined) return;
    try {
      if (localStorage.getItem(stockage) !== lectureValide) return;
      const valeur = JSON.stringify(entrees);
      if (valeur === lectureValide) return true;
      localStorage.setItem(stockage, valeur);
      lectureValide = valeur;
      document.dispatchEvent(new Event("fony:selection"));
      return true;
    } catch { /* La sélection reste utilisable en mémoire. */ }
  }
  function actualiserCompteur(invalides = new Set()) {
    let total = 0;
    for (const [cle, {q, v}] of panier) {
      if (!invalides.has(cle) && compteValide(q, v)) total += q;
    }
    parId("compteur-devis").textContent = total + (total > 1 ? " pièces" : " pièce");
  }
  function garder(clic) {
    const compteur = parId("compteur-devis");
    const avant = compteur.textContent;
    actualiserCompteur();
    // Seul un clic tactile ou souris signale le nouveau total, jamais une restauration.
    if (clic?.detail > 0 && compteur.textContent !== avant && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
      compteur.animate?.([{ opacity: .55 }, { opacity: 1 }], {
        duration: 160, easing: "cubic-bezier(.23,1,.32,1)"
      });
    }
    if (enregistrer(lignesAEnregistrer(panier))) return true;
    lectureValide = undefined;
    actualiserSelectionEnregistree();
    return false;
  }
  function lectureImpossible() {
    lectureValide = undefined;
    lectureEnCours = false;
    erreurLecture = "Impossible de lire votre sélection.";
    panier.clear(); lignesNonResolues = []; rappelTyron = false;
    actualiserCompteur();
  }

  async function restaurerPanier() {
    const revision = ++revisionPanier;
    let source, garde;
    try {
      source = localStorage.getItem(stockage);
      if (source === lectureValide && !erreurLecture && !lectureEnCours) return;
      garde = source === null ? [] : JSON.parse(source);
      if (!Array.isArray(garde) || !garde.every(e => estRappel(e) || (Array.isArray(e) && e.length === 3
          && typeof e[0] === "string" && (e[1] === null || typeof e[1] === "string")
          && (typeof e[2] === "number" || typeof e[2] === "string")))) throw new Error();
    } catch {
      lectureImpossible();
      return;
    }
    lectureEnCours = true;
    lectureValide = undefined;
    erreurLecture = "";
    const restaure = new Map(), sansTyron = [], nonResolues = [], identites = new Map();
    let ancienneTyron = false, indisponible = false;
    for (const [index, entree] of garde.entries()) {
      if (estRappel(entree)) continue;
      const [id, cle, q] = entree;
      if (horsPanier(id)) { ancienneTyron = true; continue; }
      sansTyron.push(entree);
      let p, v, erreur;
      if (Object.hasOwn(collectionsAPreciser, id)) {
        const collection = collectionsAPreciser[id];
        const choix = collection.choix.find(c => c.cle === cle);
        p = {id, modele: collection.nom, marque: collection.marque};
        if (cle === null || choix) {
          v = {cle, libelleChoix: choix?.libelle || collection.attente, minimum: collection.minimum,
            pas: collection.pas, prix: null, urlCollection: new URL(choix?.url || collection.url, "https://fony.be").href};
        }
      } else if (/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id)) {
        try { p = await trouverModele(id); }
        catch (e) { if (e.code !== "MODELE_RETIRE") { indisponible = true; erreur = "Fiche temporairement indisponible."; } }
        if (revision !== revisionPanier) return;
        v = p && (cle === null ? sansVersion(p) : versionEnregistree(p.variantes, cle));
      }
      const identite = JSON.stringify([id, v ? v.cle : cle]);
      const ligne = {entree, nom: p?.modele || "Choix n° " + (index + 1),
        erreur: erreur || (!p ? "Ce modèle ne figure plus dans le Catalogue." : !v ? "Cette version n’est plus disponible dans le Catalogue."
          : !compteValide(q, v) ? "Quantité à vérifier." : "")};
      if (identites.has(identite)) {
        const autre = identites.get(identite);
        autre.ambigu = ligne.ambigu = true;
        autre.erreur = ligne.erreur = "Plusieurs lignes correspondent à ce choix.";
        if (!nonResolues.includes(autre)) nonResolues.push(autre);
        restaure.delete(identite);
      } else identites.set(identite, ligne);
      if (ligne.erreur) nonResolues.push(ligne);
      else restaure.set(identite, {p, v, q: Number(q)});
    }
    if (revision !== revisionPanier) return;
    try { if (localStorage.getItem(stockage) !== source) return restaurerPanier(); }
    catch { lectureImpossible(); return; }
    lectureValide = source;
    lectureEnCours = false;
    erreurLecture = indisponible ? "Impossible de charger votre sélection. Vos choix sont conservés." : "";
    lignesNonResolues = nonResolues;
    panier.clear();
    for (const [cle, ligne] of restaure) panier.set(cle, ligne);
    rappelTyron = ancienneTyron || garde.some(estRappel);
    if (ancienneTyron && !indisponible) enregistrer([...sansTyron, marqueRappel]);
    actualiserCompteur();
  }

  function versionEnregistree(variantes, cle) {
    const empreinte = globalThis.moteurCatalogue.empreinteAlias(cle);
    return variantes.find(v => v.cle === cle) || variantes.find(v => v.empreintes?.includes(empreinte))
      || variantes.find(v => !v.empreintes && (v.ancienne === cle || v.codeVersion === cle));
  }
  function versionDemandee(variantes, cle) {
    return variantes.find(v => v.cle === cle) || variantes.find(v => v.ancienne === cle || (v.codeVersion && v.codeVersion === cle));
  }
  function ancre(p, v) {
    const params = new URLSearchParams({ produit: p.id });
    if (v) params.set("variante", v.cle);
    return "#" + params;
  }
  function naviguer(hash, remplacer = false) {
    const url = new URL(location.href); url.hash = hash;
    try {
      if (remplacer) history.replaceState(history.state, "", url);
      else history.pushState({ boutique: session }, "", url);
    } catch { location.hash = hash; }
  }

  function creerQuestionWhatsApp(numero, discussion) {
    const bloc = element("div", "canal-whatsapp");
    const libelle = discussion ? "En discuter sur WhatsApp" : "Poser une question sur WhatsApp";
    const lien = element("a", discussion ? "action-principale" : "action-secondaire", libelle);
    lien.target = "_blank"; lien.rel = "noopener noreferrer";
    const note = element("p"), copie = element("div");
    const texte = element("textarea"); texte.readOnly = true;
    texte.setAttribute("aria-label", "Message WhatsApp complet à copier");
    const retour = element("p"); retour.setAttribute("role", "status");
    const copier = bouton("action-secondaire", "Copier le message", async () => {
      try {
        await navigator.clipboard.writeText(texte.value);
        retour.textContent = "Message copié. Ouvrez WhatsApp et collez-le dans la conversation.";
      } catch {
        texte.focus(); texte.select();
        retour.textContent = "Sélectionnez puis copiez le texte avant de le coller dans WhatsApp.";
      }
    });
    copie.append(texte, copier, retour);
    lien.dataset.goatcounterClick = "whatsapp-panneau";
    lien.addEventListener("click", e => {
      if (lien.getAttribute("aria-disabled") === "true" || !lien.hasAttribute("href")) { e.preventDefault(); return; }
    });
    return {element: bloc, actualiser(p, v, quantite, choixExplicite, quantiteExplicite, saisieIncorrecte) {
      bloc.hidden = !numero;
      retour.textContent = ""; copie.hidden = true;
      if (bloc.hidden) return;
      const sansQuantite = p.id === "perfecta-claudio" && quantite === "" && !saisieIncorrecte;
      if (!sansQuantite && !compteValide(quantite, v)) {
        bloc.replaceChildren(lien, note, copie);
        lien.removeAttribute("href"); lien.setAttribute("aria-disabled", "true");
        note.textContent = "Vérifiez les quantités avant d’ouvrir WhatsApp.";
        return;
      }
      const version = questionPerfecta(p.id) && !choixExplicite && v.prix == null ? null : v;
      const nombre = p.id === "perfecta-claudio" && (!quantiteExplicite || sansQuantite) ? null : Number(quantite);
      const demande = globalThis.whatsappCatalogue.preparerDiscussion(numero, p, version, adresseFiche(p, version), nombre);
      if (discussion && !demande.aCopier) bloc.replaceChildren(lien);
      else bloc.replaceChildren(lien, note, copie);
      lien.href = demande.url; lien.removeAttribute("aria-disabled");
      lien.textContent = demande.aCopier ? "Ouvrir WhatsApp après copie" : libelle;
      note.textContent = demande.aCopier
        ? "Votre sélection est longue. Copiez le message complet ci-dessous, puis collez-le dans WhatsApp."
        : "Le message s’ouvre dans WhatsApp. Vérifiez-le puis appuyez sur Envoyer.";
      copie.hidden = !demande.aCopier; texte.value = demande.message;
    }};
  }

  function afficherPlan(section, produit, variante) {
    const plan = variante.planTechnique || produit.planTechnique;
    section.replaceChildren();
    section.hidden = true;
    if (!plan) return;
    const documentFabricant = plan.document || produit.planTechnique?.document;
    const aUnDocument = typeof documentFabricant === "string" && documentFabricant.startsWith("https://");
    if (!plan.image && !aUnDocument) return;

    section.hidden = false;
    const titre = variante.planTechnique ? "Dessin de la configuration" : "Plan des compositions";
    section.append(element("h3", "", titre));
    if (plan.legende) section.append(element("p", "plan-legende", plan.legende));
    if (plan.image) {
      const cadre = element("div", "plan-cadre"), dessin = element("img");
      dessin.alt = plan.alt || titre + " · " + produit.modele;
      dessin.src = plan.image;
      cadre.append(dessin);
      const zoom = bouton("plan-zoom", "Agrandir le dessin", () => {
        const agrandi = cadre.classList.toggle("agrandi");
        zoom.setAttribute("aria-expanded", String(agrandi));
        zoom.textContent = agrandi ? "Réduire le dessin" : "Agrandir le dessin";
        if (agrandi) cadre.focus({ preventScroll: true });
        else cadre.scrollTo(0, 0);
      });
      cadre.id = "vue-plan-technique";
      cadre.tabIndex = 0;
      cadre.setAttribute("role", "region");
      cadre.setAttribute("aria-label", "Dessin technique de " + produit.modele);
      zoom.setAttribute("aria-controls", cadre.id);
      zoom.setAttribute("aria-expanded", "false");
      section.append(zoom, cadre, element("p", "plan-legende", "Les dimensions de la composition peuvent varier légèrement."));
    }
    if (aUnDocument) {
      const lien = element("a", "plan-document", "Ouvrir le plan du fabricant (PDF)");
      lien.href = documentFabricant;
      lien.target = "_blank";
      lien.rel = "noopener noreferrer";
      section.append(lien);
    }
  }

  function afficherMemeCollection(contenu, produit) {
    if (!produit.marque || !produit.collection) return;
    const assortis = [];
    const typesVus = new Set([produit.typeAssorti || produit.famille]);
    for (const p of modeles.values()) {
      if (p.id === produit.id || p.marque !== produit.marque || p.collection !== produit.collection || p.accessoire) continue;
      const type = p.typeAssorti || p.famille;
      if (typesVus.has(type)) continue;
      typesVus.add(type);
      assortis.push(p);
      if (assortis.length === 3) break;
    }
    if (!assortis.length) return;
    const section = element("section", "fiche-collection");
    const liste = element("ul", "suggestions-collection");
    section.append(element("h3", "", "Dans la même collection"), liste);
    for (const p of assortis) {
      const choix = premierPrix(p.variantes, v => v.prix);
      const plusieursPrix = p.variantes.length > 1;
      const lien = element("a", "suggestion-collection");
      lien.href = ancre(p, choix);
      const vignette = image(p, "suggestion-visuel", true, choix.image ? choix : undefined);
      if (vignette.querySelector("img")) {
        vignette.setAttribute("aria-hidden", "true");
        lien.append(vignette);
      }
      const texte = element("span", "suggestion-texte");
      texte.append(element("strong", "", p.modele),
        element("span", "", choix.prix == null || plusieursPrix ? p.famille : prixUnitaire(p, choix.prix)));
      lien.append(texte);
      const item = element("li");
      item.append(lien); liste.append(item);
    }
    contenu.append(section);
  }

  function afficherFiche(p, variantes, choix, origine, choixExplicite) {
    const nouvelle = !fiche.open;
    const changementModele = produitOuvert !== p;
    if (nouvelle) retourFiche = origine;
    produitOuvert = p;
    optionsFiche = variantes;
    const contenu = element("div", "fiche-produit"), corps = element("div", "fiche-texte");
    const titre = element("h2", "fiche-titre", p.modele);
    titre.id = "titre-fiche"; titre.tabIndex = -1; fiche.setAttribute("aria-labelledby", titre.id);
    corps.append(element("p", "fiche-marque", [p.marque, p.famille].filter(Boolean).join(" · ")), titre);
    if (p.sousTitre) corps.append(element("p", "fiche-resume", p.sousTitre));
    if (p.resume) corps.append(element("p", "fiche-resume", p.resume));
    if (p.ficheSalon?.conseilVisite) corps.append(element("p", "", p.ficheSalon.conseilVisite));
    if (p.ficheSalon?.aVenir) corps.append(element("p", "", "Prochainement dans notre collection."));
    if (p.ficheSalon?.conseilComposition) corps.append(element("p", "fiche-resume", p.ficheSalon.conseilComposition));
    if (p.ficheSalon?.noteRevetement) corps.append(element("p", "fiche-matieres", p.ficheSalon.noteRevetement));
    else if (p.matiere) corps.append(element("p", "fiche-matieres",
      "Matières proposées · " + (Array.isArray(p.matiere) ? p.matiere.join(", ") : p.matiere)));
    const label = element("label", "fiche-champ", estChaise(p) ? "Finition et version" : "Configuration"), select = element("select");
    select.id = "variante-fiche";
    // Quand seule la taille change, la mettre en premier pour les petits écrans.
    const parTaille = variantes.length > 1 && variantes.every(v => v.dimensions &&
      v.finition === variantes[0].finition && (v.prixSelection || v.prixProgramme)) &&
      new Set(variantes.map(v => v.dimensions)).size === variantes.length;
    for (const v of variantes) select.add(new Option(parTaille ? v.dimensions : v.libelleChoix, v.cle));
    select.value = choix.cle; label.append(select);
    const prix = element("p", "fiche-prix"), ref = element("p", "fiche-reference");
    const livraisonPerfecta = p.marque === "Perfecta" && window.contactFony?.livraisonPerfecta?.trim();
    const explication = element("p", "fiche-details", explicationDevis(p, livraisonPerfecta));
    const renseignements = element("div", "fiche-contact");
    const sansPrix = p.variantes.every(v => prixDuJour(v) == null);
    const numero = window.contactFony?.whatsapp ?? (sansPrix ? lienWhatsApp.dataset.whatsapp : "");
    const discussion = sansPrix && Boolean(numero);
    // Seul le raccord au cadre connaît le nom public. Ne jamais reprendre le fragment ou la sélection.
    const contact = element("a", "action-secondaire", "Demander plus d’informations");
    const fiches = /^[a-z0-9-]+$/.test(p.id)
      ? document.querySelectorAll('#fiches-techniques a[data-fiche-technique="' + p.id + '"]') : [];
    const projet = fiches.length === 1 && fiches[0].getAttribute("href") === p.pageCatalogue
      && fiches[0].dataset.projetFiche;
    contact.href = projet || (location.protocol === "file:" ? "https://fony.be" : "") + "/magasin-contact#visite";
    renseignements.append(contact);
    const telephone = window.contactFony?.telephone;
    const telExistant = document.querySelector('a[href^="tel:"]');
    if (telephone || telExistant) {
      const appel = element("a", "", telephone?.affiche || telExistant.textContent);
      appel.href = telephone ? "tel:" + telephone.international : telExistant.href;
      const ligne = element("p", "", "Par téléphone : ");
      ligne.append(appel); renseignements.append(ligne);
    }
    const statut = element("p", "carte-statut");
    const dimensions = element("p", "fiche-dimensions"), details = element("p", "fiche-details");
    const plan = element("section", "fiche-plan");
    const qLabel = element("label", "fiche-champ", "Quantité"), q = quantite(choix, choix.minimum, "Quantité pour " + p.modele);
    q.id = "quantite-fiche"; qLabel.append(q);
    const canalWhatsApp = creerQuestionWhatsApp(numero, discussion);
    renseignements.append(canalWhatsApp.element);
    let quantiteExplicite = false;
    const actualiserWhatsApp = () => canalWhatsApp.actualiser(p, choixOuvert, q.value, choixExplicite, quantiteExplicite, q.validity?.badInput);
    q.addEventListener("input", () => { quantiteExplicite = true; actualiserWhatsApp(); });
    const retour = element("p", "feedback"); retour.setAttribute("role", "status");
    const actions = element("div", "fiche-actions");
    let lienTechnique;
    function actualiserPrix() {
      if (rappelSelection) {
        clearTimeout(rappelSelection);
        rappelSelection = undefined;
      }
      delete prix.dataset.tarifSelection;
      prix.textContent = prixDuJour(choixOuvert) == null ? "" : (choixOuvert.offre ? "" : "Prix normal · ") + tarif(p, choixOuvert);
      prix.hidden = !prix.textContent;
      explication.hidden = prixDuJour(choixOuvert) != null;
      let info = choixOuvert.prixSelection || choixOuvert.prixProgramme;
      if (!info) return;
      if (info.fin) {
        const maintenant = new Date();
        const date = jourBelge.format(maintenant);
        if (date > info.fin && !info.apres) return;
        // Seul le panneau qui présente une offre datée doit se relire à minuit.
        const heure = new Intl.DateTimeFormat("en-GB", {timeZone:"Europe/Brussels",
          hourCycle:"h23", hour:"2-digit", minute:"2-digit", second:"2-digit"});
        const [h,m,s] = heure.format(maintenant).split(":").map(Number);
        if (date <= info.fin) rappelSelection = window.setTimeout?.(() => {
          if (fiche.open && rafraichirFiche === actualiserPrix) actualiserPrix();
        }, (86400 - h*3600 - m*60 - s)*1000 - maintenant.getMilliseconds() + 50);
        if (date < info.annonce) return;
        if (date > info.fin) info = {...info.apres, description:info.description, precision:info.precision};
      }
      prix.hidden = false;
      prix.dataset.tarifSelection = info.petitPrix ? "petit" : info.libelle ? "janvier" : "simple";
      if (info.libelle) prix.append(element("span", "prix-libelle", info.libelle));
      if (info.avant) prix.append(element("s", "", info.avant), " ");
      prix.append(element("strong", "", info.valeur));
      if (info.periode) prix.append(element("span", "prix-validite", info.periode));
      prix.append(element("span", "prix-precision", [info.description, info.precision].filter(Boolean).join(" ")));
      explication.hidden = true;
      prix.append(element("span", "prix-livraison", window.contactFony?.livraison));
    }
    function actualiser() {
      choixOuvert = variantes.find(v => v.cle === select.value);
      const sansFormat = p.id === "perfecta-vienna" && choixOuvert.dimensions === "Format extensible à préciser";
      choixAdresse = questionPerfecta(p.id) && ((!choixExplicite && choixOuvert.prix == null) || sansFormat) ? null : choixOuvert;
      if (lienTechnique) lienTechnique.href = lienVersion(p, choixAdresse);
      actualiserPrix();
      statut.hidden = !choixOuvert.destockage;
      statut.textContent = choixOuvert.destockage;
      contenu.firstElementChild.replaceWith(image(p, "fiche-visuel", false, choixOuvert));
      ref.textContent = choixOuvert.pietement || "";
      ref.hidden = !ref.textContent;
      afficherPlan(plan, p, choixOuvert);
      dimensions.hidden = !choixOuvert.dimensions;
      dimensions.textContent = choixOuvert.dimensions ? "Dimensions · " + choixOuvert.dimensions : "";
      details.textContent = [choixOuvert.prix != null ? choixOuvert.finition : "", choixOuvert.details].filter(Boolean).join(" · ");
      details.hidden = !details.textContent;
      q.min = String(choixOuvert.minimum); q.step = String(choixOuvert.pas); q.setCustomValidity("");
      if (!compteValide(q.value, choixOuvert)) q.value = String(choixOuvert.minimum);
      actualiserWhatsApp();
      retour.textContent = "";
    }
    select.addEventListener("change", () => {
      choixExplicite = true;
      actualiser();
      naviguer(ancre(p, choixAdresse), true);
    });
    actions.append(bouton(discussion ? "action-secondaire" : "action-principale", "Ajouter à ma sélection", async e => {
      try { await restauration; } catch { retour.textContent = "Rechargez la page pour retrouver votre sélection."; return; }
      if (!verifierQuantite(q, choixOuvert)) return;
      if (panier.has(cleLigne(p, {cle: null}))) {
        retour.textContent = preciserVersion(p, choixOuvert, Number(q.value)) || "Version précisée dans votre sélection.";
        return;
      }
      const cle = cleLigne(p, choixOuvert), total = (panier.get(cle)?.q || 0) + Number(q.value);
      if (!compteValide(total, choixOuvert)) { retour.textContent = "Vérifiez la quantité totale demandée."; return; }
      panier.set(cle, { p, v: choixOuvert, q: total });
      if (!garder(e)) { retour.textContent = "Ajout impossible. Revoyez votre sélection."; return; }
      retour.textContent = p.modele + " ajouté à votre sélection · " + total + " au total pour ce choix.";
    }), bouton("action-secondaire", "Voir ma sélection", e => ouvrirDevis(e.currentTarget)));
    corps.append(label, plan, ref, dimensions, details, statut, prix);
    if (livraisonPerfecta)
      corps.append(element("p", "fiche-details", livraisonPerfecta));
    if (p.id === "dario" && sansPrix) {
      // La quantité suit les mesures, puis les actions. Même ordre à la lecture et au clavier.
      actions.dataset.sousMesures = "";
      corps.append(qLabel, actions, retour, explication, renseignements);
    } else {
      corps.append(explication, renseignements, qLabel, actions, retour);
    }
    if (p.pageCatalogue || p.lien) {
      const lien = element("a", "fiche-lien", p.pageCatalogue ? "Toutes les informations techniques" : "Découvrir " + p.modele + " sur fony.be");
      lien.dataset.ficheTechnique = p.id;
      lien.href = p.pageCatalogue || p.lien; corps.append(lien);
      if (p.pageCatalogue) lienTechnique = lien;
    }
    if (p.caracteristiques?.length) {
      const technique = element("details", "fiche-technique");
      technique.append(element("summary", "", "Données techniques"));
      const liste = element("dl");
      for (const groupe of p.caracteristiques) for (const ligne of groupe.lignes) {
        liste.append(element("dt", "", groupe.groupe + " · " + ligne.nom), element("dd", "", ligne.valeur));
      }
      technique.append(liste); corps.append(technique);
    }
    if (p.galerie?.length) {
      const galerie = element("div", "galerie-technique");
      for (const media of p.galerie) {
        const lien = element("a");
        lien.href = media.image; lien.target = "_blank"; lien.rel = "noopener";
        const photo = element("img"); adapterImage(photo, media, true, window.imagesCatalogue);
        photo.sizes = "144px"; photo.alt = media.alt || p.modele; photo.loading = "lazy"; photo.decoding = "async";
        lien.append(photo); galerie.append(lien);
      }
      corps.append(galerie);
    }
    if (p.ensembleSansChaises) {
      const lienEnsemble = element("a", "fiche-lien", "Voir les ensembles sans chaises");
      lienEnsemble.href = "#" + new URLSearchParams({ modele: p.collection, ensembles: "1" });
      corps.append(lienEnsemble);
    }
    contenu.append(element("span"), corps);
    afficherMemeCollection(contenu, p);
    if (p.collectionsAssociees?.length && window.cartesAutresCollections) {
      contenu.append(window.cartesAutresCollections(p.collectionsAssociees));
    }
    parId("corps-fiche").replaceChildren(contenu);
    rafraichirFiche = actualiserPrix;
    actualiser();
    if (nouvelle) fiche.showModal();
    if (nouvelle || changementModele) { parId("corps-fiche").scrollTop = 0; titre.focus({ preventScroll: true }); }
  }
  function signalerVersionInconnue() {
    fermer(fiche);
    messageChargement("Cette version est à vérifier. Choisissez une finition ou posez votre question au magasin.");
  }
  async function chargerEtAfficher(p, variantes, choix, origine, choixExplicite = false) {
    const demande = ++revisionFiche, adresse = location.hash;
    try {
      if (bibliotheque) messageChargement("Ouverture de la fiche…");
      const complet = await modeleComplet(p);
      // Ouverture abandonnée (retour arrière pendant le chargement) : le message ne reste pas affiché.
      if (demande !== revisionFiche || location.hash !== adresse) { if (demande === revisionFiche) messageChargement(""); return; }
      messageChargement("");
      const cles = new Set(variantes.map(v=>v.cle));
      const options = complet.variantes.filter(v=>cles.has(v.cle));
      const version = options.find(v => v.cle === choix.cle);
      if (!version) { signalerVersionInconnue(); return; }
      afficherFiche(complet, options, version, origine, choixExplicite);
    } catch {
      if (demande !== revisionFiche) return;
      if (location.hash === adresse) messageChargement("Cette fiche n’a pas pu être chargée. Réessayez ou contactez le magasin.", true);
      else messageChargement("");
    }
  }
  function ouvrirFiche(p, variantes, choix, origine) {
    naviguer(ancre(p, questionPerfecta(p.id) ? null : choix)); chargerEtAfficher(p, variantes, choix, origine);
  }

  document.addEventListener("click", e => {
    const entree = e.target.closest("[data-fiche-article]");
    if (entree) {
      const p = modeles.get(entree.dataset.ficheArticle);
      if (p && !horsPanier(p.id)) {
        e.preventDefault();
        ouvrirFiche(p, p.variantes, premierPrix(p.variantes), entree);
      }
      return;
    }
    const ajouter = e.target.closest("[data-ensemble-devis]");
    if (!ajouter) return;
    const groupe = window.ensemblesFony?.[ajouter.dataset.ensembleDevis];
    const form = ajouter.form;
    if (!groupe?.length || !form) return;
    const etatEnsemble = form.querySelector("[role=status]");
    const selection = [];
    for (const [i, ligne] of groupe.entries()) {
      const p = modeles.get(ligne.produit);
      const cle = form.elements.namedItem("choix-" + i)?.value || ligne.variantes[0];
      const v = p && versionDemandee(p.variantes, cle);
      if (!v || horsPanier(p.id) || !ligne.variantes.includes(cle) || !compteValide(ligne.quantite, v)) {
        etatEnsemble.textContent = "Vérifiez les éléments de cette composition.";
        return;
      }
      selection.push({ p, v, q: ligne.quantite });
    }
    for (const { p, v, q } of selection) {
      const cle = cleLigne(p, v);
      panier.set(cle, { p, v, q: Math.max(q, panier.get(cle)?.q || 0) });
    }
    if (!garder(e)) { etatEnsemble.textContent = "Ajout impossible. Revoyez votre sélection."; return; }
    etatEnsemble.textContent = "Les meubles de cet ensemble sont dans votre sélection.";
  });

  function totalSelection() {
    return window.bilanDevis ? window.bilanDevis([...panier.values()].map(({v,q}) => ({quantite:q, prix:prixDuJour(v)}))) : null;
  }
  function libelleTotal() {
    const bilan = totalSelection();
    if (bilan?.montant == null) return "";
    return (bilan.complet ? "Total des articles tarifés · " : "Sous-total des articles tarifés · ")
      + euro.format(bilan.montant);
  }
  function ligneSelection({p, v, q}) {
    if (v.urlCollection) {
      return {nom: p.marque + " " + p.modele, quantite: q, url: v.urlCollection,
        configuration: v.cle === null ? v.libelleChoix.toLowerCase() : v.libelleChoix};
    }
    return globalThis.whatsappCatalogue.articleWhatsApp(p, v.cle === null ? {} : v, q, adresseFiche(p, v));
  }

  function selectionARecharger() {
    if (lectureValide === undefined) return false;
    try { return localStorage.getItem(stockage) !== lectureValide; }
    catch { return true; }
  }
  function suspendreDemande() {
    if (rendezVous) {
      rendezVous.hidden = true;
      rendezVous.removeAttribute("href");
    }
    lienWhatsApp.removeAttribute("href");
    lienWhatsApp.setAttribute("aria-disabled", "true");
    delete lienWhatsApp.dataset.goatcounterClick;
    parId("copie-devis").hidden = true;
    parId("message-devis").value = "";
  }
  function actualiserLienDevis() {
    suspendreDemande();
    if (selectionARecharger()) { actualiserSelectionEnregistree(); return; }
    const whatsapp = lienWhatsApp.dataset.whatsapp;
    parId("contact-whatsapp").hidden = !whatsapp;
    const invalides = [...lignes.querySelectorAll(".champ-quantite")].filter(champ => {
      const entree = panier.get(champ.dataset.ligne);
      return !entree || !compteValide(champ.value, entree.v) || Number(champ.value) !== entree.q;
    });
    actualiserCompteur(new Set(invalides.map(champ => champ.dataset.ligne)));
    const [invalide] = invalides;
    let probleme = erreurRetrait || erreurLecture || (lignesNonResolues.length ? "Vérifiez les choix signalés dans votre sélection."
      : invalide ? "Vérifiez la quantité pour " + (panier.get(invalide.dataset.ligne)?.p.modele || "ce meuble") + "." : "");
    const prete = !probleme && !lectureEnCours && panier.size && lectureValide !== undefined;
    let demande;
    if (prete && whatsapp) {
      try {
        demande = globalThis.whatsappCatalogue.preparerDemande(whatsapp, Array.from(panier.values(), ligneSelection));
        if (!demande?.message?.trim()) throw new Error();
      } catch { probleme = "Impossible de préparer votre demande."; }
    }
    if (rendezVous && window.selectionFony && prete && !probleme) {
      rendezVous.href = "/magasin-contact?selection=1#visite";
      rendezVous.hidden = false;
    }
    if (demande?.message?.trim() && !probleme) {
      lienWhatsApp.href = demande.url;
      lienWhatsApp.removeAttribute("aria-disabled");
      lienWhatsApp.dataset.goatcounterClick = "whatsapp-ma-selection";
    }
    lienWhatsApp.textContent = demande?.aCopier ? "Ouvrir WhatsApp après copie" : "Envoyer ma sélection sur WhatsApp";
    if (demande?.aCopier && !probleme) {
      parId("copie-devis").hidden = false;
      parId("message-devis").value = demande.message;
    }
    parId("reprise-devis").hidden = !probleme;
    parId("section-contact").hidden = !probleme && !panier.size;
    etat.textContent = lectureEnCours ? "Chargement de votre sélection…" : probleme
      || (!panier.size ? "Votre sélection est vide. Choisissez un modèle pour préparer votre visite." : "");
  }

  function actualiserTotal() {
    if (!window.bilanDevis) return;
    let total = parId("total-devis");
    if (!total) {
      total = element("p", "devis-total");
      total.id = "total-devis"; total.setAttribute("aria-live", "polite");
      lignes.after(total);
    }
    total.textContent = libelleTotal();
  }

  function afficherRappels() {
    let note = parId("rappel-selection");
    if (!rappelTyron) { if (note) note.hidden = true; return; }
    if (!note) {
      note = element("p", "rappel-selection"); note.id = "rappel-selection";
      lignes.before?.(note);
    }
    const carte = parId("carte-exception");
    const lien = element("a", "", "Voir la table Tyron Keramik");
    lien.href = carte.getAttribute("href");
    const fermerRappel = bouton("fermer-rappel", "Fermer le rappel", () => {
      rappelTyron = false;
      if (lectureValide) {
        const gardes = JSON.parse(lectureValide).filter(e => !estRappel(e) && !horsPanier(e[0]));
        enregistrer(gardes);
      }
      note.hidden = true;
      devis.querySelector("[data-fermer]").focus();
    });
    note.replaceChildren("Vous aviez aussi retenu la table Tyron Keramik. Elle ne fait plus partie de la sélection : ", lien, ". ", fermerRappel);
    note.hidden = false;
  }

  function preciserVersion(p, version, quantiteSouhaitee) {
    const cleAttente = cleLigne(p, {cle: null}), attente = panier.get(cleAttente);
    const cle = cleLigne(p, version);
    const total = (panier.get(cle)?.q || 0) + Math.max(attente.q, quantiteSouhaitee);
    if (!compteValide(total, version)) return "Vérifiez la quantité pour cette version.";
    const suivant = new Map(panier);
    suivant.delete(cleAttente);
    const ligne = {p, v: version, q: total};
    suivant.set(cle, ligne);
    if (!enregistrer(lignesAEnregistrer(suivant))) {
      if (selectionARecharger()) actualiserSelectionEnregistree();
      return "Votre sélection n’a pas pu être enregistrée. Vérifiez-la avant de réessayer.";
    }
    panier.delete(cleAttente);
    panier.set(cle, ligne);
    actualiserCompteur();
    return "";
  }

  function signalerRetrait() {
    erreurRetrait = "Retrait impossible. Vérifiez la ligne avant de réessayer.";
    actualiserSelectionEnregistree();
  }

  function afficherPanier() {
    const drafts = new Map([...lignes.querySelectorAll("input")].filter(n => !compteValide(n.value, {minimum: Number(n.min), pas: Number(n.step)}))
      .map(n => [n.dataset.ligne, n.value]));
    lignes.replaceChildren();
    const vide = !panier.size;
    parId("section-contact").hidden = vide;
    afficherRappels();
    actualiserTotal();
    for (const [cle, entree] of panier) {
      const { p, v, q } = entree;
      const ligne = element(lignes.matches("ol,ul") ? "li" : "div", "ligne-devis");
      const info = element("div", "ligne-info"), actions = element("div", "ligne-actions");
      const dimensions = v.dimensions && !v.libelleChoix.includes(v.dimensions) ? v.dimensions : "";   // une seule fois
      info.append(element("strong", "", p.modele), element("span", "", [p.marque, v.libelleChoix, v.pietement, dimensions].filter(Boolean).join(" · ")));
      if (v.urlCollection) {
        const lien = element("a", "", "Voir " + p.modele);
        lien.href = v.urlCollection;
        info.append(lien);
        const collection = collectionsAPreciser[p.id];
        const labelMeuble = element("label", "fiche-champ", "Choisir le meuble");
        const select = element("select", "choix-meuble");
        select.add(new Option(collection.attente, ""));
        for (const choix of collection.choix) select.add(new Option(choix.libelle, choix.cle));
        select.value = v.cle || "";
        select.addEventListener("change", () => {
          const cible = select.value || null;
          if (!verifierQuantite(champ, v)) { select.value = v.cle || ""; return; }
          if (selectionARecharger()) { actualiserSelectionEnregistree(); return; }
          if (!window.selectionFony.preciser(p.id, cible, v.cle)) {
            select.value = v.cle || "";
            etat.textContent = cible === null && panier.has(cleLigne(p, {cle: null}))
              ? "Un meuble de cette collection est déjà à préciser."
              : "Votre choix n’a pas pu être enregistré.";
            return;
          }
          restauration.then(() => {
            const cleCible = cleLigne(p, {cle: cible});
            const champCible = [...lignes.querySelectorAll(".choix-meuble")].find(n => n.dataset.ligne === cleCible);
            champCible?.focus();
          }).catch(() => {});
        });
        select.dataset.ligne = cle;
        labelMeuble.append(select);
        actions.append(labelMeuble);
      } else if (v.cle === null) {
        const labelVersion = element("label", "fiche-champ", "Choisir la version");
        const select = element("select");
        select.add(new Option("Version à préciser", ""));
        for (const choix of p.variantes) select.add(new Option(choix.libelleChoix, choix.cle));
        select.addEventListener("change", () => {
          const version = p.variantes.find(choix => choix.cle === select.value);
          if (!version) return;
          if (!verifierQuantite(champ, v)) { select.value = ""; return; }
          const erreur = preciserVersion(p, version, entree.q);
          if (erreur) { select.value = ""; etat.textContent = erreur; return; }
          afficherPanier();
          const boutons = lignes.querySelectorAll(".retirer-ligne");
          boutons[[...panier.keys()].indexOf(cleLigne(p, version))]?.focus();
        });
        labelVersion.append(select);
        actions.append(labelVersion);
      }
      if (prixDuJour(v) != null) info.append(element("span", "", tarif(p, v)));
      const label = element("label", "fiche-champ", "Quantité"), champ = quantite(v, q, "Quantité pour " + p.modele + ", " + v.libelleChoix);
      champ.dataset.ligne = cle;
      if (drafts.has(cle)) champ.value = drafts.get(cle);
      champ.addEventListener("input", () => {
        if (compteValide(champ.value, v)) {
          entree.q = Number(champ.value); garder(); actualiserTotal();
        }
        actualiserLienDevis();
      });
      label.append(champ);
      const retirer = bouton("retirer-ligne", "Retirer", e => {
        const i = [...panier.keys()].indexOf(cle);
        if (lectureValide === undefined || selectionARecharger() || panier.get(cle) !== entree) { signalerRetrait(); return; }
        const suivant = new Map(panier);
        suivant.delete(cle);
        if (!enregistrer(lignesAEnregistrer(suivant))) { signalerRetrait(); return; }
        panier.delete(cle); afficherPanier();
        const boutons = lignes.querySelectorAll(".retirer-ligne");
        (boutons[Math.min(i, boutons.length - 1)] || devis.querySelector("[data-fermer]")).focus();
      });
      retirer.setAttribute("aria-label", "Retirer " + p.modele + ", " + v.libelleChoix);
      actions.append(label, retirer); ligne.append(info, actions); lignes.append(ligne);
    }
    for (const probleme of lignesNonResolues) {
      const ligne = element(lignes.matches("ol,ul") ? "li" : "div", "ligne-devis");
      ligne.append(element("strong", "", probleme.nom), element("span", "", probleme.erreur));
      if (!probleme.ambigu && !erreurLecture) {
        const retirer = bouton("retirer-ligne", "Retirer", () => {
          if (lectureValide === undefined || selectionARecharger() || !lignesNonResolues.includes(probleme)) {
            signalerRetrait();
            return;
          }
          const original = JSON.stringify(probleme.entree);
          const actuel = JSON.parse(lectureValide);
          const suivant = actuel.filter(entree => JSON.stringify(entree) !== original);
          if (actuel.length - suivant.length !== 1 || !enregistrer(suivant)) { signalerRetrait(); return; }
          lectureValide = undefined;
          actualiserSelectionEnregistree();
          restauration.then(() => { if (devis.open) devis.querySelector("[data-fermer]").focus(); });
        });
        retirer.setAttribute("aria-label", "Retirer " + probleme.nom + " · " + probleme.erreur);
        ligne.append(retirer);
      }
      lignes.append(ligne);
    }
    actualiserLienDevis();
  }

  function montrerDevis(origine) {
    if (!devis.open) {
      erreurRetrait = "";
      retourDevis = origine;
      devis.showModal(); devis.scrollTop = 0;
      const titre = devis.querySelector("h2") || devis.querySelector("[data-fermer]");
      titre.tabIndex = -1; titre.focus({ preventScroll: true });
    }
    actualiserSelectionEnregistree();
  }
  function ancreSelection() { return location.hash === "#ma-selection" || location.hash === "#devis"; }
  function ouvrirDevis(origine) { naviguer("#ma-selection"); montrerDevis(origine); }

  function fermer(d) {
    if (!d.open) return;
    if (d === fiche && rappelSelection) {
      clearTimeout(rappelSelection);
      rappelSelection = undefined;
    }
    d.close();
    if (d === devis) { suspendreDemande(); actualiserCompteur(); }
    const cible = d === fiche ? retourFiche : retourDevis;
    const secours = d === fiche ? [...grille.children].find(n => n.dataset.produit === produitOuvert?.id) || recherche
      : document.querySelector("[data-devis]");
    (cible?.isConnected && cible !== document.body ? cible : secours)?.focus({ preventScroll: true });
  }
  async function lireAncre() {
    lireVue();
    if (ancreSelection()) { montrerDevis(document.activeElement); return; }
    fermer(devis);
    const adresse = location.hash, params = new URLSearchParams(adresse.slice(1));
    const exception = parId("carte-exception");
    if (exception && ["produit", "carte", "lien-fiche"].some(cle => params.get(cle) === "tyron")) {
      // (13/12/2026) les anciennes adresses de la Tyron (#produit=tyron, #carte=tyron) mènent à sa carte : ni fiche, ni
      // version, ni ajout ; l'ancre est remplacée par les seuls filtres, sans nouvelle entrée d'historique (pas de boucle).
      fermer(fiche);
      if (lireFiltres(params) && !await afficherGrille()) return;
      if (location.hash !== adresse) return;
      ecrireFiltres();
      actualiserTyron();
      if (!exception.hidden) cibler(exception);
      return;
    }
    let p;
    try { p = params.get("produit") ? await trouverModele(params.get("produit")) : null; }
    catch { messageChargement("Ce modèle n’a pas pu être chargé. Réessayez ou contactez le magasin.", true); return; }
    if (location.hash !== adresse) return;
    if (!p) {
      fermer(fiche);
      if (params.has("modele")) return;
      const changement = lireFiltres(params);
      const carte = params.get("carte");
      const index = parId("fiches-techniques");
      const modeleIndex = params.get("lien-fiche");
      if (modeleIndex && index) {
        const lien = [...index.querySelectorAll("[data-fiche-technique]")].find(n => n.dataset.ficheTechnique === modeleIndex);
        if (lien) {
          if (index.tagName === "DETAILS") index.open = true;
          cibler(lien);
        }
      }
      const visible = !changement && carte && carteVisible(carte);
      if (!changement && (visible || modeleIndex)) {
        if (visible) cibler(visible);
        ecrireFiltres();
        return;
      }
      if ((changement || carte) && await afficherGrille() && location.hash === adresse) {
        if (carte) retrouverCarte(carte);
        ecrireFiltres();
      }
      return;
    }
    const section = p.variantes.filter(dansVue);
    const demandee = params.get("variante");
    const cible = demandee ? versionEnregistree(p.variantes, demandee)?.cle || null : null;
    if (cible && cible !== demandee) {
      params.set("variante", cible);
      naviguer("#" + params, true);
    } else if (demandee !== null && !cible) {
      // Un ancien lien vise encore le bon modèle, même si sa version a disparu.
      if (p.pageCatalogue) { location.replace(p.pageCatalogue); return; }
      naviguer("#" + new URLSearchParams({produit: p.id}), true);
    }
    const depuisGrille = fiche.open && produitOuvert?.id === p.id && optionsFiche.some(v => v.cle === cible);
    const options = depuisGrille ? optionsFiche : section.length && (!cible || section.some(v => v.cle === cible)) ? section : p.variantes;
    const choix = cible === null ? premierPrix(options) : options.find(v => v.cle === cible);
    if (!choix) {
      ++revisionFiche;
      signalerVersionInconnue();
      return;
    }
    if (!fiche.open || p.id !== produitOuvert?.id || choix.cle !== choixOuvert?.cle) chargerEtAfficher(p, options, choix, document.activeElement, Boolean(cible));
  }
  function demanderFermeture(d) {
    if (history.state?.boutique === session) { history.back(); return; }
    if (d === devis && fiche.open) naviguer(ancre(produitOuvert, choixAdresse), true);
    else ecrireFiltres();
    lireAncre();
  }
  for (const d of [fiche, devis]) {
    d.querySelector("[data-fermer]").addEventListener("click", () => demanderFermeture(d));
    d.addEventListener("cancel", e => { e.preventDefault(); demanderFermeture(d); });
    d.addEventListener("click", e => {
      if (e.target !== d) return;
      const r = d.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) demanderFermeture(d);
    });
  }
  for (const b of document.querySelectorAll("[data-devis]")) b.addEventListener("click", () => ouvrirDevis(b));
  function lireNavigation() {
    if (adresseEnRestauration !== location.href) lireAncre();
  }
  window.addEventListener("hashchange", lireNavigation);
  window.addEventListener("popstate", lireNavigation);

  parId("reessayer-devis").addEventListener("click", () => {
    erreurRetrait = "";
    actualiserSelectionEnregistree();
    restauration.then(() => {
      if (devis.open && document.activeElement === parId("reessayer-devis") && parId("reprise-devis").hidden) {
        (lignes.querySelector(".retirer-ligne") || devis.querySelector("[data-fermer]")).focus();
      }
    });
  });
  function verifierActivation(e) {
    const lien = e.currentTarget;
    if (selectionARecharger()) {
      e.preventDefault();
      actualiserSelectionEnregistree();
    } else if (verifierJour() || !devis.open || lien.hidden || !lien.hasAttribute("href")) e.preventDefault();
    else {
      const adresse = lien.href, copie = parId("message-devis").value;
      actualiserLienDevis();
      if (lien.hidden || adresse !== lien.href || copie !== parId("message-devis").value) e.preventDefault();
    }
  }
  for (const lien of [lienWhatsApp, rendezVous]) {
    if (!lien) continue;
    lien.addEventListener("click", verifierActivation);
    lien.addEventListener("auxclick", verifierActivation);
  }

  function verifierJour() {
    if (!offresDuJour()) return false;
    lireVue();
    afficherGrille();
    if (fiche.open) rafraichirFiche();
    if (devis.open) {
      afficherPanier();
      etat.textContent = "Les prix ont été actualisés. Vérifiez votre sélection avant l’envoi.";
    }
    return true;
  }
  offresDuJour();
  if (bibliotheque || produits.some(p => p.variantes.some(v => v.offres.length))) {
    window.addEventListener("focus", verifierJour);
    document.addEventListener("visibilitychange", () => { if (!document.hidden) verifierJour(); });
    window.setInterval(verifierJour, 60000);
  }
  rendreGrille();
  window.addEventListener("pageshow", e => {
    if (e.persisted) {
      actualiserSelectionEnregistree();
      if (fiche.open && (choixOuvert?.prixSelection?.fin || choixOuvert?.prixProgramme)) rafraichirFiche();
    }
  });
  document.addEventListener("fony:ouvrir-selection", e => {
    e.preventDefault();
    ouvrirDevis(document.activeElement);
  });
  document.addEventListener("fony:selection", () => {
    if (lectureValide === undefined || selectionARecharger()) actualiserSelectionEnregistree();
  });
  window.addEventListener("storage", e => {
    // Sur le site, le module commun relaie déjà cet événement sur document.
    if (!window.selectionFony && (e.key === stockage || e.key === null)) actualiserSelectionEnregistree();
  });
  function actualiserSelectionEnregistree() {
    suspendreDemande();
    restauration = restaurerPanier();
    const demande = restauration;
    if (lectureEnCours) {
      lignes.replaceChildren();
      etat.textContent = "Chargement de votre sélection…";
      parId("section-contact").hidden = false;
      parId("reprise-devis").hidden = false;
    }
    restauration.then(() => { if (demande === restauration && devis.open) afficherPanier(); });
  }
  restauration = restaurerPanier();
  restauration.catch(() => {});
  const retourInitial = retourALire();
  if (retourInitial) restaurerRetour(retourInitial);
  else lireAncre();
  window.addEventListener("pageshow", e => {
    if (e.persisted && history.state?.departCatalogue) restaurerRetour(history.state.departCatalogue, true);
  });
})();
