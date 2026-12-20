(() => {
  'use strict';
  const params = new URLSearchParams(location.search);
  if (params.get('projet') !== 'salon' || params.get('demande') !== 'devis' || !params.has('composition')) return;
  const references = {
  "coffee-trois-places": "Coffee · Trois places · L 236 × P 112 cm",
  "coffee-236-112": "Coffee · Trois places · L 236 × P 112 cm",
  "coffee-deux-places": "Coffee · Deux places · L 216 × P 112 cm",
  "coffee-216-112": "Coffee · Deux places · L 216 × P 112 cm",
  "coffee-trois-places-avec-chaise-longue": "Coffee · Trois places avec chaise longue · L 322 cm",
  "coffee-322": "Coffee · Trois places avec chaise longue · L 322 cm",
  "coffee-angle": "Coffee · Angle · L 316 × P 316 cm",
  "coffee-316-316": "Coffee · Angle · L 316 × P 316 cm",
  "coffee-pouf-carre": "Coffee · Pouf carré · L 112 × P 112 × H 44 cm",
  "coffee-112-112": "Coffee · Pouf carré · L 112 × P 112 × H 44 cm",
  "curry-trois-places-deux-grandes-assises-relax-en-option": "Curry · Trois places, deux grandes assises · L 202 × P 98 × H 92 cm",
  "curry-202-98": "Curry · Trois places, deux grandes assises · L 202 × P 98 × H 92 cm",
  "curry-deux-places": "Curry · Deux places · L 172 × P 98 × H 92 cm",
  "curry-172-98": "Curry · Deux places · L 172 × P 98 × H 92 cm",
  "curry-fauteuil": "Curry · Fauteuil · L 109 × P 98 × H 92 cm",
  "curry-109-98": "Curry · Fauteuil · L 109 × P 98 × H 92 cm",
  "dana-fauteuil-fixe-revetement-a-choisir": "Dana · Fauteuil fixe · L 104 × P 93 × H 74 cm",
  "dana-104-93-fixe": "Dana · Fauteuil fixe · L 104 × P 93 × H 74 cm",
  "dana-fauteuil-pivotant-a-360-revetement-a-choisir": "Dana · Fauteuil pivotant à 360° · L 104 × P 93 × H 74 cm",
  "dana-104-93-pivotant": "Dana · Fauteuil pivotant à 360° · L 104 × P 93 × H 74 cm",
  "dana-pouf": "Dana · Pouf · L 90 × P 70 × H 40 cm",
  "dana-90-70": "Dana · Pouf · L 90 × P 70 × H 40 cm",
  "dana-petit-pouf": "Dana · Petit pouf · L 90 × P 58 × H 40 cm",
  "dana-90-58": "Dana · Petit pouf · L 90 × P 58 × H 40 cm",
  "emu-trois-places": "Emu · Trois places · L 216 × P 109 cm",
  "emu-216-109": "Emu · Trois places · L 216 × P 109 cm",
  "emu-deux-places": "Emu · Deux places · L 196 × P 109 cm",
  "emu-196-109": "Emu · Deux places · L 196 × P 109 cm",
  "emu-deux-places-avec-deux-relax": "Emu · Deux places avec deux relax · L 204 × P 109 cm",
  "emu-204-109": "Emu · Deux places avec deux relax · L 204 × P 109 cm",
  "emu-trois-places-avec-deux-relax": "Emu · Trois places avec deux relax · L 234 × P 109 cm",
  "emu-234-109": "Emu · Trois places avec deux relax · L 234 × P 109 cm",
  "emu-trois-places-avec-chaise-longue": "Emu · Trois places avec chaise longue · L 291 × P 171 cm",
  "emu-291-171": "Emu · Trois places avec chaise longue · L 291 × P 171 cm",
  "emu-angle": "Emu · Angle · L 285 × P 238 cm",
  "emu-285-238": "Emu · Angle · L 285 × P 238 cm",
  "emu-angle-avec-un-relax": "Emu · Angle avec un relax · L 295 × P 238 cm",
  "emu-295-238": "Emu · Angle avec un relax · L 295 × P 238 cm",
  "emu-pouf-carre": "Emu · Pouf carré · L 80 × P 80 × H 47 cm",
  "emu-80-80": "Emu · Pouf carré · L 80 × P 80 × H 47 cm",
  "gala-canape-avec-chaise-longue": "Gala · Canapé avec chaise longue · L 292 × P 160 cm",
  "gala-292-160": "Gala · Canapé avec chaise longue · L 292 × P 160 cm",
  "gala-fauteuil": "Gala · Fauteuil · L 125 × P 105 cm",
  "gala-125-105": "Gala · Fauteuil · L 125 × P 105 cm",
  "gala-canape-deux-places": "Gala · Canapé deux places · L 252 × P 105 cm",
  "gala-252-105": "Gala · Canapé deux places · L 252 × P 105 cm",
  "gala-trois-places-avec-chaise-longue": "Gala · Trois places avec chaise longue · L 299 × P 160 cm",
  "gala-299-160": "Gala · Trois places avec chaise longue · L 299 × P 160 cm",
  "gala-angle": "Gala · Angle · L 378 × P 277 cm",
  "gala-378-277": "Gala · Angle · L 378 × P 277 cm",
  "gala-grand-angle": "Gala · Grand angle · L 418 × P 291 cm",
  "gala-418-291": "Gala · Grand angle · L 418 × P 291 cm",
  "gala-pouf-carre": "Gala · Pouf carré · L 100 × P 100 × H 42 cm",
  "gala-100-100": "Gala · Pouf carré · L 100 × P 100 × H 42 cm",
  "osaka-deux-places-largeur-172-cm": "Osaka · Deux places · L 172 × P 95 × H 100 cm",
  "osaka-172-95": "Osaka · Deux places · L 172 × P 95 × H 100 cm",
  "osaka-trois-places-largeur-204-cm": "Osaka · Trois places · L 204 × P 95 × H 100 cm",
  "osaka-204-95": "Osaka · Trois places · L 204 × P 95 × H 100 cm",
  "osaka-chaise-longue-accoudoir-a-gauche-sur-le-plan": "Osaka · Chaise longue, accoudoir à gauche sur le plan · L 102 × P 159 cm",
  "osaka-102-159-244": "Osaka · Chaise longue, accoudoir à gauche sur le plan · L 102 × P 159 cm",
  "osaka-chaise-longue-accoudoir-a-droite-sur-le-plan": "Osaka · Chaise longue, accoudoir à droite sur le plan · L 102 × P 159 cm",
  "osaka-102-159-243": "Osaka · Chaise longue, accoudoir à droite sur le plan · L 102 × P 159 cm",
  "tata-composition-d-angle-l-370-p-230-cm": "Tata · Composition d’angle avec relax · L 370 × P 230 cm",
  "tata-370-230": "Tata · Composition d’angle avec relax · L 370 × P 230 cm",
  "tata-trois-places-avec-relax-et-chaise-longue": "Tata · Trois places avec relax et chaise longue · L 305 cm",
  "tata-305": "Tata · Trois places avec relax et chaise longue · L 305 cm",
  "tata-composition-d-angle-l-370-p-260-cm": "Tata · Composition d’angle avec relax · L 370 × P 260 cm",
  "tata-370-260": "Tata · Composition d’angle avec relax · L 370 × P 260 cm",
  "tata-composition-d-angle-l-439-p-224-cm": "Tata · Composition d’angle · L 439 × P 224 cm",
  "tata-439-224": "Tata · Composition d’angle · L 439 × P 224 cm",
  "zebra-angle-fixe-avec-chaise-longue": "Zebra · Angle fixe avec chaise longue · L 287 × P 238 cm",
  "zebra-287-238": "Zebra · Angle fixe avec chaise longue · L 287 × P 238 cm",
  "zebra-angle-avec-un-relax-electrique": "Zebra · Angle avec un relax électrique · L 291 × P 238 cm",
  "zebra-291-238": "Zebra · Angle avec un relax électrique · L 291 × P 238 cm",
  "zebra-trois-places-fixe": "Zebra · Trois places fixe · L 206 × P 110 cm",
  "zebra-206-110": "Zebra · Trois places fixe · L 206 × P 110 cm",
  "zebra-trois-places-avec-deux-relax": "Zebra · Trois places avec deux relax · L 214 × P 110 cm",
  "zebra-214-110": "Zebra · Trois places avec deux relax · L 214 × P 110 cm",
  "zebra-deux-places-fixe": "Zebra · Deux places fixe · L 186 × P 110 cm",
  "zebra-186-110": "Zebra · Deux places fixe · L 186 × P 110 cm",
  "zebra-deux-places-avec-deux-relax": "Zebra · Deux places avec deux relax · L 194 × P 110 cm",
  "zebra-194-110": "Zebra · Deux places avec deux relax · L 194 × P 110 cm",
  "kuma-deux-places-avec-deux-relax": "Kuma · Deux places avec deux relax · L 206 cm",
  "kuma-206": "Kuma · Deux places avec deux relax · L 206 cm",
  "kuma-trois-places-avec-deux-relax": "Kuma · Trois places avec deux relax · L 231 cm",
  "kuma-231": "Kuma · Trois places avec deux relax · L 231 cm",
  "kuma-deux-places-et-chaise-longue": "Kuma · Deux places et chaise longue · L 227 cm",
  "kuma-227": "Kuma · Deux places et chaise longue · L 227 cm",
  "kuma-trois-places-avec-relax-et-chaise-longue": "Kuma · Trois places avec relax et chaise longue · L 277 cm",
  "kuma-277": "Kuma · Trois places avec relax et chaise longue · L 277 cm",
  "kuma-angle-avec-deux-relax": "Kuma · Angle avec deux relax · L 362 × P 289 cm",
  "kuma-362-289": "Kuma · Angle avec deux relax · L 362 × P 289 cm",
  "nest-trois-places-avec-un-relax": "Nest · Trois places avec un relax · L 242 cm",
  "nest-242": "Nest · Trois places avec un relax · L 242 cm",
  "nest-trois-places-avec-relax-et-chaise-longue": "Nest · Trois places avec relax et chaise longue · L 287 cm",
  "nest-287": "Nest · Trois places avec relax et chaise longue · L 287 cm",
  "nest-angle-avec-un-relax": "Nest · Angle avec un relax · L 297 × P 249 cm",
  "nest-297-249": "Nest · Angle avec un relax · L 297 × P 249 cm",
  "willy-deux-places": "Willy · Deux places · L 172 cm",
  "willy-172": "Willy · Deux places · L 172 cm",
  "willy-deux-places-avec-deux-relax": "Willy · Deux places avec deux relax · L 196 cm",
  "willy-196": "Willy · Deux places avec deux relax · L 196 cm",
  "willy-trois-places-avec-deux-relax": "Willy · Trois places avec deux relax · L 232 cm",
  "willy-232": "Willy · Trois places avec deux relax · L 232 cm",
  "willy-trois-places-avec-relax-et-chaise-longue": "Willy · Trois places avec relax et chaise longue · L 268 cm",
  "willy-268": "Willy · Trois places avec relax et chaise longue · L 268 cm",
  "willy-angle-avec-relax": "Willy · Angle avec relax · L 358 × P 286 cm",
  "willy-358-286": "Willy · Angle avec relax · L 358 × P 286 cm"
};
  const formulaire = document.querySelector('#visite [data-formulaire]');
  if (!formulaire) return;
  const message = formulaire.elements.namedItem('message');
  const contact = formulaire.elements.namedItem('contact');
  const interet = formulaire.elements.namedItem('interet');
  const selection = new Map();

  for (const article of params.get('composition').split(',')) {
    const detail = /^([a-z0-9-]+)~([1-9]\d*)$/.exec(article);
    if (!detail) continue;
    const [, id, nombre] = detail;
    if (!Object.prototype.hasOwnProperty.call(references, id) || selection.has(id)) continue;
    const quantite = Number(nombre);
    if (Number.isSafeInteger(quantite)) selection.set(id, quantite);
  }
  if (!selection.size || !message || !contact || !interet) return;
  const lignes = Array.from(selection, ([id, nombre]) => nombre + ' × ' + references[id]);
  const recap = 'Ma sélection · Salons Max Divani\n' + lignes.join('\n');
  // La sélection reste dans le devis même si le client réécrit son message libre.
  const champSelection = document.createElement('input');
  champSelection.type = 'hidden';
  champSelection.name = 'selection';
  champSelection.value = lignes.join('\n');
  formulaire.append(champSelection);
  const aideTelephone = document.getElementById('f-tel-aide');
  if (aideTelephone) aideTelephone.textContent = 'Indiquez votre numéro pour que le magasin puisse vous rappeler au sujet de cette composition.';
  contact.dataset.telephoneSi = Array.from(contact.options, option => option.value).join('|');
  // Les valeurs par défaut conservent la sélection si le navigateur réinitialise ce formulaire.
  message.defaultValue = recap;
  if (!message.value.trim()) message.value = recap;
  for (const [select, valeur] of [[contact, 'Être rappelé'], [interet, 'Salon et relax']]) {
    const option = Array.from(select.options).find(option => option.value === valeur);
    if (!option) continue;
    option.defaultSelected = true;
    select.value = valeur;
    select.dispatchEvent(new Event('change', { bubbles: true }));
  }
  const source = formulaire.elements.namedItem('source');
  const sujet = formulaire.elements.namedItem('subject');
  if (source) source.value = 'Catalogue · Salons Max Divani à composer';
  if (sujet) sujet.value = 'Sélection FONY · Salon Max Divani';
  formulaire.addEventListener('reset', () => setTimeout(() => {
    contact.dispatchEvent(new Event('change', { bubbles: true }));
  }));
})();
