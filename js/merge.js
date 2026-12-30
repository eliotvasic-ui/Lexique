// =========================================================
// merge.js — fusionne les cartes de deux appareils (iPhone et PC)
// Fonctions « pures » : ni réseau, ni écran, ni stockage. Elles reçoivent deux jeux de données
// et en renvoient un nouveau. On peut donc les tester seules : tests/merge.test.mjs
// =========================================================

// Date texte -> nombre, pour comparer. Pas de date (ou illisible) = la plus ancienne possible.
const time = (iso) => Date.parse(iso) || 0;

// Mot « normalisé » pour repérer les doublons : sans espaces autour, sans majuscules.
export function normalizeWord(word) {
  return word.normalize('NFC').trim().toLowerCase();
}

// Fusionne les données de l'appareil (local) avec celles du fichier partagé (remote).
// En cas d'égalité, le fichier partagé gagne : tous les appareils font ainsi le même choix.
export function merge(local, remote) {
  // Une sauvegarde a été restaurée quelque part : la restauration la plus récente remplace tout.
  if (time(local.resetAt) !== time(remote.resetAt)) {
    return structuredClone(time(local.resetAt) > time(remote.resetAt) ? local : remote);
  }

  const deleted = { ...local.deleted, ...remote.deleted };
  const localById = new Map(local.cards.map((card) => [card.id, card]));
  const remoteIds = new Set(remote.cards.map((card) => card.id));

  // D'abord les cartes du fichier partagé (mélangées avec les nôtres), puis celles qu'on est seul à avoir.
  // Cet ordre compte : c'est celui dans lequel les nouvelles cartes sont proposées.
  const all = [
    ...remote.cards.map((card) => (localById.has(card.id) ? mergeCard(localById.get(card.id), card) : card)),
    ...local.cards.filter((card) => !remoteIds.has(card.id)),
  ].filter((card) => !Object.hasOwn(deleted, card.id));

  const result = { version: 1, settings: mergeSettings(local.settings, remote.settings), cards: removeTwins(all) };
  // Champs facultatifs : absents tant qu'ils ne servent pas
  if (Object.keys(deleted).length) result.deleted = deleted;
  if (remote.resetAt) result.resetAt = remote.resetAt;
  return structuredClone(result);
}

// Une même carte des deux côtés : le texte et la progression se décident séparément.
// Corriger une définition sur le PC n'annule donc pas une révision faite sur l'iPhone.
function mergeCard(local, remote) {
  const text = time(local.edited) > time(remote.edited) ? local : remote;
  const progress = time(local.fsrs.last_review) > time(remote.fsrs.last_review) ? local : remote;
  const card = {
    ...remote,
    word: text.word,
    definition: text.definition,
    wordImage: text.wordImage,              // les images suivent le texte (undefined = pas d'image)
    definitionImage: text.definitionImage,
    introduced: oldest(local.introduced, remote.introduced),
    fsrs: progress.fsrs,
  };
  if (text.edited) card.edited = text.edited;
  return card;
}

// La plus ancienne de deux dates, en ignorant celle qui manque.
function oldest(a, b) {
  if (!a || !b) return a || b || null;
  return time(a) < time(b) ? a : b;
}

function mergeSettings(local, remote) {
  const newest = time(local.edited) > time(remote.edited) ? local : remote;
  const lastBackup = time(local.lastBackup) > time(remote.lastBackup) ? local.lastBackup : remote.lastBackup;
  return { ...newest, lastBackup: lastBackup || null };
}

// Même mot ET même définition sous deux identifiants (la même liste importée sur les deux appareils) :
// on garde la carte la plus révisée. Les autres ne sont pas notées dans « deleted » : si chaque appareil
// gardait un exemplaire différent, chacun effacerait celui de l'autre et la carte disparaîtrait.
function removeTwins(cards) {
  const key = (card) => JSON.stringify([normalizeWord(card.word), card.definition.trim(),
    card.wordImage, card.definitionImage]);
  const best = new Map();
  for (const card of cards) {
    const rival = best.get(key(card));
    if (!rival || isBetter(card, rival)) best.set(key(card), card);
  }
  return cards.filter((card) => best.get(key(card)) === card);
}

// Choix identique sur tous les appareils : plus de révisions, puis révision plus récente, puis identifiant.
function isBetter(a, b) {
  return (a.fsrs.reps - b.fsrs.reps
    || time(a.fsrs.last_review) - time(b.fsrs.last_review)
    || (a.id < b.id ? 1 : -1)) > 0;
}

// Deux jeux de données ont-ils le même contenu ? (l'ordre des champs ne compte pas, celui des cartes si)
export function sameData(a, b) {
  return stableJson(a) === stableJson(b);
}

function stableJson(value) {
  return JSON.stringify(value, (key, v) => (v && typeof v === 'object' && !Array.isArray(v)
    ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, v[k]]))
    : v));
}
