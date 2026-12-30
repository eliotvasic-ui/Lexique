// =========================================================
// store.js — stockage des cartes dans l'appareil (localStorage)
// Tout tient dans un seul objet JSON :
//   { version: 1, settings: {...}, cards: [ {id, word, definition, ...}, ... ] }
// Champs facultatifs, pour la synchro (absents des données plus anciennes) :
//   card.edited, settings.edited : date de la dernière modification du texte / du réglage
//   card.wordImage, card.definitionImage : nom d'une image (les images elles-mêmes : images.js)
//   deleted : { id: date } des cartes supprimées, pour qu'elles ne reviennent pas de l'autre appareil
//   resetAt : date de la dernière restauration d'une sauvegarde
// =========================================================

import { merge, normalizeWord, sameData } from './merge.js';

export { normalizeWord };

const KEY = 'lexique.v1';
const DEFAULT_SETTINGS = {
  newPerDay: 20,      // nombre de nouvelles cartes présentées par jour
  lastBackup: null,   // date du dernier export JSON (texte ISO)
};

// Les données vivent en mémoire ; chaque modification est réécrite dans localStorage.
let data = load();

// Lit les données sauvegardées, ou repart d'une base vide si rien n'existe encore.
function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const saved = JSON.parse(raw);
      return {
        ...saved,         // garde les champs facultatifs (deleted, resetAt)
        version: 1,
        settings: { ...DEFAULT_SETTINGS, ...saved.settings },
        cards: Array.isArray(saved.cards) ? saved.cards : [],
      };
    }
  } catch (err) {
    console.error('Lecture impossible, base vide utilisée', err);
  }
  return { version: 1, settings: { ...DEFAULT_SETTINGS }, cards: [] };
}

// Réécrit tout dans localStorage (quelques ms même pour des milliers de cartes).
function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch (err) {
    // Arrive si le stockage est plein : on prévient plutôt que de perdre des données en silence
    alert("Impossible d'enregistrer : le stockage de cet appareil est plein ou bloqué.");
    throw err;
  }
}

// Lexique ouvert dans deux fenêtres : chacune a sa copie en mémoire. Quand l'autre enregistre,
// le navigateur nous envoie « storage » : on relit tout, sinon notre prochain enregistrement
// effacerait ses cartes. Puis on prévient l'app pour qu'elle se redessine.
let onOtherWindow = () => {};
export function onChangeElsewhere(callback) {
  onOtherWindow = callback;
}
window.addEventListener('storage', (event) => {
  if (event.key !== KEY && event.key !== null) return;   // null = tout le stockage a été vidé
  data = load();
  onOtherWindow();
});

// Prévient la synchro qu'une modification faite ICI est à envoyer.
let onLocal = () => {};
export function onLocalChange(callback) {
  onLocal = callback;
}

// Enregistre une modification faite par l'utilisateur.
function saveLocal() {
  save();
  onLocal();
}

// Fusionne les données du fichier partagé avec les nôtres. Renvoie true si quelque chose a changé ici.
export function mergeRemote(remote) {
  const merged = merge(data, remote);
  if (sameData(merged, data)) return false;
  data = merged;
  save();
  return true;
}

// Demande à Safari de ne pas effacer nos données quand il fait du ménage.
export async function askPersistentStorage() {
  try {
    if (navigator.storage && navigator.storage.persist) await navigator.storage.persist();
  } catch { /* pas grave si le navigateur refuse */ }
}

// Identifiant unique pour chaque carte.
function newId() {
  if (crypto.randomUUID) return crypto.randomUUID();
  return Date.now().toString(36) + Math.random().toString(36).slice(2);
}

// ---------- Lecture ----------

export function getCards() {
  return data.cards;
}

export function getCard(id) {
  return data.cards.find((c) => c.id === id);
}

export function getSettings() {
  return data.settings;
}

// ---------- Écriture ----------

// Ajoute plusieurs cartes d'un coup (une seule écriture, pratique pour l'import).
// Chaque élément : { word, definition, fsrs, et parfois wordImage, definitionImage } où fsrs est l'état de planification initial.
export function addCards(list) {
  const now = new Date().toISOString();
  const created = list.map((item) => ({
    id: newId(),
    word: item.word.trim(),
    definition: item.definition.trim(),
    wordImage: item.wordImage,          // undefined = pas d'image : le champ n'est pas enregistré
    definitionImage: item.definitionImage,
    created: now,
    introduced: null,   // date de la toute première révision (null = jamais vue)
    fsrs: item.fsrs,
  }));
  data.cards.push(...created);
  saveLocal();
  return created;
}

// Modifie une carte (mot, définition ou état FSRS) en gardant le reste.
export function updateCard(id, changes) {
  const card = getCard(id);
  if (!card) return null;
  Object.assign(card, changes);
  // Texte modifié : on retient quand, pour que la version la plus récente gagne à la synchro
  if ('word' in changes || 'definition' in changes) card.edited = new Date().toISOString();
  saveLocal();
  return card;
}

// Change la définition de plusieurs cartes d'un coup (réimport d'une liste corrigée).
export function updateDefinitions(list) {
  const now = new Date().toISOString();
  for (const { id, definition } of list) Object.assign(getCard(id), { definition, edited: now });
  saveLocal();
}

export function deleteCard(id) {
  data.cards = data.cards.filter((c) => c.id !== id);
  data.deleted = { ...data.deleted, [id]: new Date().toISOString() };
  saveLocal();
}

export function updateSettings(changes) {
  Object.assign(data.settings, changes);
  if ('newPerDay' in changes) data.settings.edited = new Date().toISOString();
  saveLocal();
}

// Remplace toute la base (restauration d'une sauvegarde JSON).
// resetAt : à la synchro, les autres appareils prendront aussi cette version, sans la fusionner.
export function replaceAll(newData) {
  data = {
    version: 1,
    settings: { ...DEFAULT_SETTINGS, ...newData.settings },
    // une carte sans identifiant (fichier modifié à la main) en reçoit un
    cards: newData.cards.map((card) => ({ ...card, id: card.id || newId(), introduced: card.introduced || null })),
    resetAt: new Date().toISOString(),
  };
  if (newData.deleted) data.deleted = newData.deleted;
  saveLocal();
}

// Copie complète des données, pour l'export JSON.
export function exportData() {
  return JSON.parse(JSON.stringify(data));
}
