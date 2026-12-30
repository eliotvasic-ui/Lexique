// =========================================================
// app.js — point d'entrée : navigation et branchement des écrans
// =========================================================

import * as store from './store.js';
import * as srs from './srs.js';
import * as importer from './import.js';
import * as sync from './sync.js';
import * as images from './images.js';
import { hasMath, setText } from './math.js';

// Raccourci pour attraper un élément de la page.
const $ = (selector) => document.querySelector(selector);

// =========================================================
// Navigation entre les 3 écrans
// =========================================================

const views = {
  review: $('#view-review'),
  cards: $('#view-cards'),
  more: $('#view-more'),
};
let currentView = 'review';

// Affiche un écran, cache les autres, et le met à jour.
function showView(name) {
  currentView = name;
  for (const [key, el] of Object.entries(views)) el.hidden = key !== name;
  for (const tab of document.querySelectorAll('.tab')) {
    if (tab.dataset.view === name) tab.setAttribute('aria-current', 'page');
    else tab.removeAttribute('aria-current');
  }
  refresh();
  views[name].scrollTop = 0;
}

// Redessine l'écran affiché (après un changement d'onglet ou une modification des données).
function refresh() {
  if (currentView === 'review') renderReview();
  else renderCounters(new Date());
  if (currentView === 'cards') renderCards();
  if (currentView === 'more') renderMore();
}

for (const tab of document.querySelectorAll('.tab')) {
  tab.addEventListener('click', () => {
    showView(tab.dataset.view);
    // Sur PC : le focus passe de l'onglet à la carte, pour qu'Espace la retourne tout de suite
    if (currentView === 'review') flashcard.focus({ preventScroll: true });
  });
}

// Des données sont arrivées d'une autre fenêtre ou d'un autre appareil : on redessine, sauf si une
// définition attend sa note (la carte ne doit pas changer sous les yeux).
function onNewData() {
  if (currentView === 'review' && !$('#ratings').hidden) {
    renderCounters(new Date());
    showImages(current);        // une image attendue vient peut-être d'arriver
  } else refresh();
}
store.onChangeElsewhere(onNewData);

// =========================================================
// Écran Réviser
// =========================================================

const flashcard = $('#flashcard');
let current = null;     // la carte affichée
let flipped = false;    // true quand la définition est visible
let wakeTimer = null;   // réveil pour la prochaine carte en apprentissage

// Met à jour le compteur du jour et la pastille de l'onglet.
function renderCounters(now) {
  const stats = srs.getStats(store.getCards(), store.getSettings(), now);
  $('#due-count').textContent = stats.total;
  $('#due-label').textContent = stats.total > 1 ? 'cartes à réviser aujourd\'hui' : 'carte à réviser aujourd\'hui';
  const parts = [];
  if (stats.reviews) parts.push(`${stats.reviews} révision${stats.reviews > 1 ? 's' : ''}`);
  if (stats.newToday) parts.push(`${stats.newToday} nouvelle${stats.newToday > 1 ? 's' : ''}`);
  $('#due-detail').textContent = parts.join(' · ');
  const badge = $('#tab-badge');
  badge.textContent = stats.total;
  badge.hidden = stats.total === 0;
}

// Choisit la carte suivante et l'affiche (ou un message s'il n'y en a pas).
function renderReview() {
  const now = new Date();
  const cards = store.getCards();
  const settings = store.getSettings();
  clearTimeout(wakeTimer);
  renderCounters(now);

  current = srs.nextCard(cards, settings, now);
  const hasCard = Boolean(current);
  $('#stage').hidden = !hasCard;
  $('#review-empty').hidden = hasCard;
  $('#show-bar').hidden = !hasCard;
  $('#ratings').hidden = true;

  if (hasCard) showCard(current);
  else renderEmpty(cards, settings, now);
}

// Pose une carte côté « mot », sans animation de retournement, puis la fait apparaître.
function showCard(card) {
  flipped = false;
  flashcard.classList.add('no-anim');
  flashcard.classList.remove('flipped');
  setText($('#card-word'), card.word);
  setText($('#card-word-back'), card.word);
  setText($('#card-definition'), card.definition);
  showImages(card);
  void flashcard.offsetWidth;            // force le navigateur à appliquer le changement tout de suite
  flashcard.classList.remove('no-anim');

  // Petite entrée en douceur de la nouvelle carte
  flashcard.classList.remove('enter');
  void flashcard.offsetWidth;
  flashcard.classList.add('enter');
  flashcard.setAttribute('aria-label', `Mot : ${card.word}. Touche pour voir la définition.`);
}

function showImages(card) {
  images.show($('#card-word-image'), card.wordImage);
  images.show($('#card-definition-image'), card.definitionImage);
}

// Retourne la carte : mot -> définition (et inversement si on retouche).
function flip() {
  if (!current) return;
  flipped = !flipped;
  flashcard.classList.toggle('flipped', flipped);
  if (flipped && $('#ratings').hidden) {
    // Premier retournement : on calcule les intervalles et on montre les 4 boutons
    const intervals = srs.previewIntervals(current, new Date());
    for (const small of document.querySelectorAll('[data-interval]')) {
      small.textContent = intervals[small.dataset.interval];
    }
    $('#show-bar').hidden = true;
    $('#ratings').hidden = false;
  }
  flashcard.setAttribute('aria-label', flipped
    ? `Définition : ${current.definition}`
    : `Mot : ${current.word}. Touche pour voir la définition.`);
}

// Enregistre la note donnée à la carte, puis passe à la suivante.
function rateCurrent(rating) {
  if (!current || $('#ratings').hidden) return;
  // On relit la carte : elle a pu être notée ou supprimée dans une autre fenêtre entre-temps
  const card = store.getCard(current.id);
  if (card) store.updateCard(card.id, srs.rate(card, rating, new Date()));
  renderReview();
}

// Message quand il n'y a rien à réviser maintenant.
function renderEmpty(cards, settings, now) {
  const title = $('#empty-title');
  const text = $('#empty-text');
  $('#btn-empty-add').hidden = cards.length > 0;

  if (cards.length === 0) {
    title.textContent = 'Aucune carte';
    text.textContent = 'Ajoute ta première carte, ou importe une liste depuis l\'onglet Plus.';
    return;
  }

  const next = srs.nextDueDate(cards);
  const stats = srs.getStats(cards, settings, now);
  if (stats.total > 0 && next) {
    // Il reste des cartes en apprentissage plus tard aujourd'hui : on se réveillera à l'heure
    const wait = next - now;
    title.textContent = 'Petite pause';
    text.textContent = `Prochaine carte dans ${srs.formatDuration(wait)}.`;
    wakeTimer = setTimeout(renderReview, Math.max(1000, wait - 20 * 60 * 1000));
    return;
  }

  title.textContent = 'Fini pour aujourd\'hui';
  const remainingNew = stats.newCards > 0 && srs.newQuotaLeft(cards, settings, now) === 0;
  if (remainingNew) {
    text.textContent = `Tu as vu tes ${settings.newPerDay} nouvelles cartes du jour. `
      + 'Tu peux changer ce nombre dans l\'onglet Plus.';
  } else if (next) {
    text.textContent = `Prochaine révision : ${srs.describeDay(next, now)}.`;
  } else {
    text.textContent = 'Ajoute de nouvelles cartes pour continuer.';
  }
}

flashcard.addEventListener('click', flip);
$('#btn-show').addEventListener('click', flip);
for (const btn of document.querySelectorAll('.rate')) {
  btn.addEventListener('click', () => rateCurrent(Number(btn.dataset.rating)));
}

// Raccourcis clavier (utile sur ordinateur) : Espace = retourner, 1 à 4 = noter.
document.addEventListener('keydown', (event) => {
  if (currentView !== 'review' || document.querySelector('dialog[open]')) return;
  // Touche maintenue, ou raccourci du navigateur (Ctrl+1 = premier onglet) : on ne fait rien
  if (event.repeat || event.ctrlKey || event.altKey || event.metaKey) return;

  // « code » = la touche physique, « key » = le caractère tapé. Sur un clavier AZERTY, la touche 1
  // tape « & » : on regarde donc « code » (rangée du haut ou pavé numérique).
  const digit = /^(?:Digit|Numpad)([1-4])$/.exec(event.code);
  if (digit) { rateCurrent(Number(digit[1])); return; }

  if (event.target.closest('button')) return;   // Espace et Entrée activent déjà le bouton sélectionné
  if (event.key === ' ' || event.key === 'Enter') { event.preventDefault(); flip(); }
});

// Quand on revient sur l'app (elle était en arrière-plan), on rafraîchit
// la carte du moment, sauf si une définition est déjà affichée.
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && currentView === 'review' && !flipped) renderReview();
});

// =========================================================
// Écran Cartes : liste, recherche, ajout / modification / suppression
// =========================================================

// Texte simplifié pour la recherche : minuscules et sans accents (« reception » trouve « Réception »).
const searchKey = (text) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

// Affiche la liste des cartes, filtrée par la recherche et triée par ordre alphabétique.
function renderCards() {
  const cards = store.getCards();
  const query = searchKey($('#search').value.trim());
  const now = new Date();

  const shown = cards
    .filter((c) => !query || searchKey(c.word).includes(query) || searchKey(c.definition).includes(query))
    .sort((a, b) => a.word.localeCompare(b.word, 'fr', { sensitivity: 'base' }));

  $('#cards-count').textContent = `${cards.length} carte${cards.length > 1 ? 's' : ''}`;
  $('#card-list').replaceChildren(...shown.map((card) => cardItem(card, now)));

  const empty = $('#cards-empty');
  empty.hidden = shown.length > 0;
  empty.textContent = cards.length ? 'Aucune carte ne correspond à ta recherche.' : 'Pas encore de carte.';
}

// Une ligne de la liste. On passe par setText (jamais innerHTML) :
// un texte importé ne peut donc pas injecter de code dans la page.
function cardItem(card, now) {
  const li = document.createElement('li');
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'card-item';

  const top = document.createElement('span');
  top.className = 'card-item-top';
  const word = document.createElement('span');
  word.className = 'card-item-word';
  setText(word, card.word);
  const due = document.createElement('span');
  due.className = 'card-item-due';
  due.textContent = srs.describeDue(card, now);
  top.append(word, due);

  const def = document.createElement('span');
  def.className = 'card-item-def';
  setText(def, (images.imagesOf(card).length ? '🖼 ' : '') + card.definition.split('\n')[0]);

  button.append(top, def);
  button.addEventListener('click', () => openEditor(card));
  li.append(button);
  return li;
}

// ---------- Fenêtre d'ajout / modification ----------

const dialog = $('#card-dialog');
let editingImages = {};  // noms des images choisies : { word, definition }
let editingId = null;   // null = nouvelle carte, sinon id de la carte modifiée

function openEditor(card = null) {
  editingId = card ? card.id : null;
  $('#dialog-title').textContent = card ? 'Modifier la carte' : 'Nouvelle carte';
  $('#field-word').value = card ? card.word : '';
  $('#field-definition').value = card ? card.definition : '';
  $('#field-progress').textContent = card ? srs.describeProgress(card) : '';
  $('#btn-delete').hidden = !card;
  renderPreview();
  editingImages = card ? { word: card.wordImage, definition: card.definitionImage } : {};
  $('#image-error').textContent = '';
  renderEditingImages();
  dialog.showModal();
  // Nouvelle carte : on ouvre directement le clavier sur le champ « Mot »
  if (!card) $('#field-word').focus();
}

// Miniature et bouton « Retirer » de chaque côté de la carte
function renderEditingImages() {
  for (const side of ['word', 'definition']) {
    images.show($(`#${side}-thumb`), editingImages[side]);
    $(`#${side}-remove`).hidden = !editingImages[side];
  }
  // Une image suffit comme définition
  $('#field-definition').required = !editingImages.definition;
}

async function pickImage(side, file) {
  $('#image-error').textContent = '';
  const target = editingImages;       // si on change de carte pendant la préparation, l'image ne va pas sur la mauvaise
  try {
    target[side] = await images.add(file);
    if (target === editingImages) renderEditingImages();
  } catch (err) {
    console.warn('Image refusée', err);
    $('#image-error').textContent = 'Cette image n\'a pas pu être ajoutée (format illisible ou appareil plein).';
  }
}

for (const side of ['word', 'definition']) {
  $(`#${side}-file`).addEventListener('change', (event) => {
    const file = event.target.files[0];
    if (file) pickImage(side, file);
    event.target.value = '';
  });
  $(`#${side}-remove`).addEventListener('click', () => {
    editingImages[side] = undefined;
    renderEditingImages();
  });
  // Sur PC : Ctrl+V d'une capture d'écran directement dans le champ
  $(`#field-${side}`).addEventListener('paste', (event) => {
    const file = [...event.clipboardData.files].find((f) => f.type.startsWith('image/'));
    if (!file || event.clipboardData.getData('text')) return;   // du texte copié reste du texte
    event.preventDefault();
    pickImage(side, file);
  });
}

// Aperçu pendant la frappe, seulement s'il y a une formule entre $…$
function renderPreview() {
  const text = $('#field-definition').value;
  $('#field-preview').hidden = !hasMath(text);
  setText($('#field-preview'), text);
}
$('#field-definition').addEventListener('input', renderPreview);

$('#card-form').addEventListener('submit', (event) => {
  event.preventDefault();
  const word = $('#field-word').value.trim();
  const definition = $('#field-definition').value.trim();
  if (!word || (!definition && !editingImages.definition)) return;

  // Même mot déjà présent ? On demande avant de créer un doublon.
  const twin = store.getCards().find((c) => c.id !== editingId
    && store.normalizeWord(c.word) === store.normalizeWord(word));
  if (twin && !confirm(`« ${twin.word} » existe déjà. Enregistrer quand même ?`)) return;

  const content = { word, definition, wordImage: editingImages.word, definitionImage: editingImages.definition };
  // Carte existante : la progression est gardée. Si elle vient d'être supprimée dans une autre
  // fenêtre, on la recrée plutôt que de perdre le texte tapé.
  if (editingId && store.getCard(editingId)) store.updateCard(editingId, content);
  else store.addCards([{ ...content, fsrs: srs.newSchedule() }]);
  dialog.close();
  refresh();
});

$('#btn-delete').addEventListener('click', () => {
  const card = store.getCard(editingId);
  if (!card || !confirm(`Supprimer « ${card.word} » et sa progression ?`)) return;
  store.deleteCard(card.id);
  dialog.close();
  refresh();
});

$('#btn-cancel').addEventListener('click', () => dialog.close());
$('#btn-add').addEventListener('click', () => openEditor());
$('#btn-empty-add').addEventListener('click', () => openEditor());
$('#search').addEventListener('input', renderCards);

// =========================================================
// Écran Plus : import, sauvegarde, réglages
// =========================================================

// Remplit l'écran avec les valeurs actuelles.
function renderMore() {
  const settings = store.getSettings();
  // Une synchro peut arriver pendant la saisie : on ne touche pas au champ en cours
  if (document.activeElement !== $('#new-per-day')) $('#new-per-day').value = settings.newPerDay;
  $('#backup-info').textContent = `Dernière sauvegarde : ${describeLastBackup(settings.lastBackup)}.`;
  renderSync();
}

function describeLastBackup(iso) {
  if (!iso) return 'jamais';
  const days = Math.floor((Date.now() - new Date(iso).getTime()) / (24 * 60 * 60 * 1000));
  if (days < 1) return 'aujourd\'hui';
  if (days === 1) return 'hier';
  return `il y a ${days} jours`;
}

const plural = (n, word) => `${n} ${word}${n > 1 ? 's' : ''}`;

// ---------- Synchro entre appareils ----------

// Liens qui ouvrent les formulaires GitHub déjà remplis. Un jeton par appareil, chacun à son nom.
const deviceName = /iPhone|iPad/.test(navigator.userAgent) ? 'Lexique iPhone' : 'Lexique PC';
$('#link-repo').href = `https://github.com/new?name=${sync.REPO}&visibility=private`;
$('#link-token').href = 'https://github.com/settings/personal-access-tokens/new?'
  + new URLSearchParams({ name: deviceName, expires_in: 365, contents: 'write' });

// Affiche l'état de la synchro dans l'onglet Plus, et une pastille si elle attend une action.
function renderSync() {
  const { state, message, connected, lastSync } = sync.getStatus();
  $('#sync-form').hidden = connected;
  $('#sync-connected').hidden = !connected;
  $('#sync-badge').hidden = state !== 'error';
  $('#btn-sync').disabled = state === 'busy';
  $('#backup-where').textContent = connected ? 'sur cet appareil et dans ton dépôt GitHub privé' : 'uniquement sur cet appareil';
  $('#sync-info').textContent = state === 'busy' ? 'Synchro en cours…'
    : `Dernière synchro : ${lastSync ? describeAgo(lastSync) : 'jamais'}.`;
  if (connected) showSyncResult(message, state === 'error');
}

function showSyncResult(text, isError = false) {
  $('#sync-result').textContent = text;
  $('#sync-result').classList.toggle('error', isError);
}

function describeAgo(iso) {
  const ms = Date.now() - new Date(iso).getTime();
  return ms < 60000 ? 'à l\'instant' : `il y a ${srs.formatDuration(ms)}`;
}

$('#sync-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  const button = $('#btn-connect');
  button.disabled = true;
  showSyncResult('Connexion…');
  try {
    await sync.connect($('#sync-token').value);
    $('#sync-token').value = '';
  } catch (err) {
    showSyncResult(err.message, true);
  }
  button.disabled = false;
});

$('#btn-sync').addEventListener('click', () => sync.syncNow());
$('#btn-disconnect').addEventListener('click', () => {
  if (!confirm('Arrêter la synchro sur cet appareil ? Tes cartes restent ici et dans le dépôt GitHub.')) return;
  sync.disconnect();
  showSyncResult('Appareil déconnecté.');
});

// ---------- Import texte (Anki ou liste) ----------

// Ajoute les cartes lues en ignorant les mots déjà présents. Renvoie le message de bilan.
function importText(text) {
  if (text.trim().startsWith('{')) {
    return 'Ce fichier ressemble à une sauvegarde JSON : utilise plutôt « Restaurer… ».';
  }
  const { entries, skipped } = importer.parseText(text);
  if (!entries.length) {
    return 'Aucune carte trouvée. Format attendu : une carte par ligne, « mot ; définition », '
      + 'ou un export texte d\'Anki.';
  }

  // Doublons : déjà dans l'appareil, ou en double dans le fichier lui-même
  const known = new Set();
  const byWord = new Map();
  for (const card of store.getCards()) {
    const key = store.normalizeWord(card.word);
    known.add(key);
    byWord.set(key, [...(byWord.get(key) || []), card]);
  }
  const fresh = [];
  const changed = [];     // mot déjà présent, mais avec une autre définition
  for (const entry of entries) {
    const key = store.normalizeWord(entry.word);
    if (known.has(key)) {
      const twins = byWord.get(key) || [];
      // Plusieurs cartes pour ce mot : on ne sait pas laquelle corriger, on n'y touche pas
      if (twins.length === 1 && twins[0].definition !== entry.definition) {
        changed.push({ id: twins[0].id, definition: entry.definition });
        byWord.delete(key);
      }
      continue;
    }
    known.add(key);
    fresh.push({ ...entry, fsrs: srs.newSchedule() });
  }
  store.addCards(fresh);

  // Réimporter une liste corrigée met à jour les définitions, sans toucher à la progression
  const question = `${plural(changed.length, 'carte')} déjà là avec une autre définition. `
    + 'Prendre celle du fichier ? Ta progression est gardée.';
  const updated = changed.length && confirm(question) ? changed.length : 0;
  if (updated) store.updateDefinitions(changed);

  const duplicates = entries.length - fresh.length - updated;
  const parts = [`${plural(fresh.length, 'carte')} ajoutée${fresh.length > 1 ? 's' : ''}`];
  if (updated) parts.push(`${plural(updated, 'carte')} mise${updated > 1 ? 's' : ''} à jour`);
  if (duplicates) parts.push(`${plural(duplicates, 'doublon')} ignoré${duplicates > 1 ? 's' : ''}`);
  if (skipped) parts.push(`${plural(skipped, 'ligne')} illisible${skipped > 1 ? 's' : ''}`);
  return `${parts.join(' · ')}.`;
}

$('#btn-import-text').addEventListener('click', () => {
  const textarea = $('#import-text');
  if (!textarea.value.trim()) return;
  $('#import-result').textContent = importText(textarea.value);
  textarea.value = '';
  renderCounters(new Date());
});

// Pas d'attribut « accept » sur les <input type=file> : sur iPhone, il grise parfois
// des fichiers .txt ou .json pourtant valides.
$('#import-file').addEventListener('change', async (event) => {
  const file = event.target.files[0];
  event.target.value = '';              // permet de rechoisir le même fichier plus tard
  if (!file) return;
  $('#import-result').textContent = importText(await file.text());
  renderCounters(new Date());
});

// ---------- Sauvegarde JSON ----------

$('#btn-export').addEventListener('click', async () => {
  // Les images sont mises dans le fichier : la sauvegarde se suffit à elle-même
  const pictures = {};
  for (const name of store.getCards().flatMap(images.imagesOf)) {
    const bytes = await images.read(name);
    if (bytes) pictures[name] = images.toBase64(bytes);
  }
  const json = importer.buildBackup(store.exportData(), Object.keys(pictures).length ? pictures : undefined);
  const date = new Date().toISOString().slice(0, 10);
  const file = new File([json], `lexique-${date}.json`, { type: 'application/json' });

  // Sur iPhone : feuille de partage (Enregistrer dans Fichiers, OneDrive, Drive…).
  // Ailleurs : simple téléchargement.
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
    } catch (err) {
      if (err.name === 'AbortError') return;     // partage annulé : rien n'a été enregistré
      download(file);
    }
  } else {
    download(file);
  }
  store.updateSettings({ lastBackup: new Date().toISOString() });
  $('#backup-result').textContent = `Sauvegarde exportée (${plural(store.getCards().length, 'carte')}).`;
  renderMore();
});

// Téléchargement classique via un lien temporaire.
function download(file) {
  const url = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = url;
  link.download = file.name;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

$('#restore-file').addEventListener('change', async (event) => {
  const file = event.target.files[0];
  event.target.value = '';
  if (!file) return;
  const result = $('#backup-result');
  try {
    const backup = importer.parseBackup(await file.text());
    const current = store.getCards().length;
    const message = `Remplacer les cartes de cet appareil (${plural(current, 'carte')}) par celles de la `
      + `sauvegarde (${plural(backup.cards.length, 'carte')}) ? La progression actuelle sera perdue.`
      + (sync.getStatus().connected ? ' Tes autres appareils synchronisés seront remplacés aussi.' : '');
    if (current > 0 && !confirm(message)) return;
    for (const [name, text] of Object.entries(backup.images || {})) {
      if (images.IMAGE_NAME.test(name)) await images.write(name, images.fromBase64(text));
    }
    store.replaceAll(backup);
    result.textContent = `Sauvegarde restaurée : ${plural(backup.cards.length, 'carte')}.`;
    refresh();
  } catch (err) {
    result.textContent = err.message;
  }
});

// ---------- Réglages ----------

$('#new-per-day').addEventListener('change', (event) => {
  const value = Math.round(Number(event.target.value));
  // Champ vidé ou invalide : on garde l'ancienne valeur
  if (event.target.value === '' || !Number.isFinite(value)) {
    event.target.value = store.getSettings().newPerDay;
    return;
  }
  const newPerDay = Math.min(9999, Math.max(0, value));
  store.updateSettings({ newPerDay });
  event.target.value = newPerDay;
  renderCounters(new Date());
});

// ---------- Installation sur PC (Edge, Chrome) ----------

// Le navigateur prévient quand l'app est installable. On garde son événement de côté
// pour ouvrir sa fenêtre d'installation au clic. Safari et Firefox ne l'envoient jamais :
// le panneau reste alors caché.
let installEvent = null;
window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault();
  installEvent = event;
  $('#install-panel').hidden = false;
});
$('#btn-install').addEventListener('click', () => {
  $('#install-panel').hidden = true;      // l'événement ne sert qu'une fois
  installEvent.prompt();
});
window.addEventListener('appinstalled', () => { $('#install-panel').hidden = true; });

// =========================================================
// Hors ligne : enregistrement du service worker (sw.js)
// =========================================================

if ('serviceWorker' in navigator) {
  // updateViaCache: 'none' : le navigateur revérifie sw.js sur le serveur à chaque fois
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' })
    .then((registration) => {
      // Au retour sur l'app, on regarde si une nouvelle version a été publiée
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') registration.update().catch(() => {});
      });
    })
    .catch((err) => console.warn('Service worker non installé', err));

  // Une nouvelle version vient de prendre la main : on recharge pour l'afficher
  // (sauf au tout premier lancement, où il n'y avait pas encore de version précédente).
  const hadController = Boolean(navigator.serviceWorker.controller);
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (hadController) location.reload();
  });
}

// =========================================================
// Démarrage
// =========================================================

store.askPersistentStorage();
showView('review');
sync.start({ onStatus: renderSync, onData: onNewData });
