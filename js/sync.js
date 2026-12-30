// =========================================================
// sync.js — synchro automatique entre appareils
// Toutes les cartes tiennent dans un fichier, lexique.json, rangé dans un dépôt GitHub PRIVÉ.
// Les images sont à côté, dans le dossier images/ (une fois envoyées, elles ne changent plus).
// Chaque appareil : 1) lit le fichier, 2) le fusionne avec ses cartes (merge.js), 3) renvoie le résultat.
// Le jeton d'accès reste dans l'appareil, sous sa propre clé : ni dans les cartes, ni dans les exports.
// =========================================================

import * as store from './store.js';
import { buildBackup, readBackup } from './import.js';
import * as images from './images.js';
import { sameData } from './merge.js';

export const REPO = 'lexique-donnees';
const FOLDER = 'images';
const FILE = 'lexique.json';
const API = 'https://api.github.com';
const KEY = 'lexique.sync';

const AFTER_CHANGE_MS = 5000;     // on attend une petite pause après une modification…
const MIN_GAP_MS = 30000;         // …et au plus un envoi automatique toutes les 30 s
const RETRY_MS = 60000;           // nouvel essai après une coupure de réseau
const TIMEOUT_MS = 30000;

// ---------- État ----------

let config = loadConfig();        // { token, owner, lastSync } ou null si non connecté
let status = { state: config ? 'ok' : 'off', message: '' };   // state : off, busy, ok, offline, error
let fileSha;                      // version du fichier déjà fusionnée ici (undefined = pas encore lu, null = fichier absent).
                                  // Jamais enregistrée : à chaque ouverture on relit avant d'écrire.
let dirty = false;                // true = des modifications d'ici restent à envoyer
const uploaded = new Set();       // images qu'on sait déjà dans le dépôt
let running = null;               // synchro en cours
let timer = null;
let lastRun = 0;

let onStatus = () => {};
let onData = () => {};

function loadConfig() {
  try {
    return JSON.parse(localStorage.getItem(KEY));
  } catch {
    return null;
  }
}

function setStatus(state, message = '') {
  status = { state, message };
  onStatus();
}

export function getStatus() {
  return { ...status, connected: Boolean(config), lastSync: config && config.lastSync };
}

// ---------- Appels à GitHub ----------

// Erreur à montrer telle quelle. kind : 'offline' (on réessaiera), 'conflict' (l'autre appareil
// a écrit entre-temps), 'missing' (404) ou 'action' (à régler à la main).
class SyncError extends Error {
  constructor(kind, message, code) {
    super(message);
    this.code = code;
    this.kind = kind;
  }
}

const NO_REPO = `Dépôt « ${REPO} » introuvable. Vérifie qu'il existe et que le jeton y a accès.`;

async function call(token, path, { method = 'GET', body, raw = false, bytes = false } = {}) {
  const headers = {
    Authorization: `Bearer ${token}`,
    Accept: raw || bytes ? 'application/vnd.github.raw+json' : 'application/vnd.github+json',
  };
  if (body) headers['Content-Type'] = 'application/json';

  let response;
  try {
    response = await fetch(API + path, {
      method,
      headers,
      body: body && JSON.stringify(body),
      cache: 'no-store',          // jamais la copie du navigateur, elle peut dater d'une minute
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (response.ok && bytes) return await response.arrayBuffer();
    if (response.ok) return raw ? await response.text() : await response.json();
  } catch {
    throw new SyncError('offline', 'Pas de réseau : la synchro reprendra toute seule.');
  }

  const { status: code } = response;
  if (code === 401) {
    throw new SyncError('action', 'Jeton refusé ou expiré. Déconnecte cet appareil, puis connecte-le avec un nouveau jeton.');
  }
  if (code === 404) throw new SyncError('missing', NO_REPO);
  if (code === 409 || code === 422) {
    throw new SyncError('conflict', 'L\'autre appareil écrit en même temps. Réessaie dans un instant.', code);
  }
  const limited = code === 429 || response.headers.get('x-ratelimit-remaining') === '0' || response.headers.has('retry-after');
  if (code === 403 && !limited) {
    throw new SyncError('action', 'Ce jeton n\'a pas les droits. Il lui faut « Contents : Read and write » sur '
      + `« ${REPO} ».`);
  }
  throw new SyncError('offline', `GitHub ne répond pas correctement (${code}) : nouvel essai plus tard.`);
}

const repoPath = ({ owner }) => `/repos/${encodeURIComponent(owner)}/${REPO}`;

// Version actuelle du fichier, ou null s'il n'existe pas encore.
async function findFile(cfg) {
  try {
    const files = await call(cfg.token, `${repoPath(cfg)}/contents/`);
    const file = files.find((f) => f.name === FILE);
    return file ? file.sha : null;
  } catch (err) {
    if (err.kind === 'missing') return null;   // dépôt encore vide (s'il a disparu, l'écriture le dira)
    throw err;
  }
}

// Contenu du fichier. On passe par « git/blobs » : « contents » s'arrête à 1 Mo.
async function readFile(cfg, sha) {
  const text = await call(cfg.token, `${repoPath(cfg)}/git/blobs/${sha}`, { raw: true });
  try {
    const { exportedAt, ...data } = readBackup(text);
    if (data.cards.some((card) => !card.id)) throw new Error('Carte sans identifiant.');
    return data;
  } catch (err) {
    // On s'arrête là : surtout ne pas écraser un fichier qu'on ne comprend pas
    throw new SyncError('action', `Le fichier ${FILE} du dépôt est illisible, il n'a pas été modifié. ${err.message}`);
  }
}

// Écrit le fichier (GitHub le veut en base64). « sha » = la version qu'on remplace : GitHub refuse si elle a changé entre-temps.
async function writeFile(cfg, data, sha) {
  const answer = await call(cfg.token, `${repoPath(cfg)}/contents/${FILE}`, {
    method: 'PUT',
    body: { message: 'Synchro Lexique', content: images.toBase64(new TextEncoder().encode(buildBackup(data))), sha: sha || undefined },
  });
  return answer.content.sha;
}

// ---------- Images ----------

const imagePath = (cfg, name) => `${repoPath(cfg)}/contents/${FOLDER}/${name}`;
const usedImages = () => new Set(store.getCards().flatMap(images.imagesOf));

// Envoie les images que le dépôt n'a pas encore. À faire AVANT le fichier des cartes :
// l'autre appareil ne reçoit ainsi jamais une carte dont l'image n'existe pas.
async function sendImages(cfg) {
  // La prochaine image à envoyer. Recalculé à chaque tour : une carte peut être ajoutée pendant l'envoi.
  const next = async () => {
    const here = await images.names();
    return [...usedImages()].find((name) => here.has(name) && !uploaded.has(name));
  };
  let name = await next();
  if (!name) return;
  try {
    for (const file of await call(cfg.token, `${repoPath(cfg)}/contents/${FOLDER}`)) uploaded.add(file.name);
  } catch (err) {
    if (err.kind !== 'missing') throw err;       // dossier pas encore créé : tout est à envoyer
  }
  // Une par une : GitHub refuse deux écritures en même temps
  for (name = await next(); name; name = await next()) await sendImage(cfg, name);
}

async function sendImage(cfg, name, attempt = 0) {
  const body = { message: 'Image Lexique', content: images.toBase64(await images.read(name)) };
  try {
    await call(cfg.token, imagePath(cfg, name), { method: 'PUT', body });
  } catch (err) {
    if (err.code === 409 && attempt < 2) return sendImage(cfg, name, attempt + 1);
    if (err.code !== 422) throw err;             // 422 : elle y est déjà
  }
  uploaded.add(name);
}

// Récupère les images des cartes reçues.
async function receiveImages(cfg) {
  const here = await images.names();
  const missing = [...usedImages()].filter((name) => !here.has(name));
  let received = 0;
  for (const name of missing) {
    try {
      await images.write(name, await call(cfg.token, imagePath(cfg, name), { bytes: true }));
      uploaded.add(name);
      received++;
    } catch (err) {
      if (err.kind !== 'missing') { if (received) onData(); throw err; }   // absente du dépôt : tant pis, on continue
    }
  }
  if (received) onData();
}

// ---------- Une synchro ----------

// Les cartes d'abord (dans les deux sens), puis les images qui nous manquent.
async function exchangeAll(cfg) {
  await exchange(cfg);
  await receiveImages(cfg);
}

async function exchange(cfg) {
  for (let attempt = 0; attempt < 3; attempt++) {
    // Lire et fusionner, sauf si on sait déjà quelle version on remplace
    if (fileSha === undefined || !dirty) {
      const found = await findFile(cfg);
      if (found === null) dirty = true;               // pas de fichier : on le crée
      else if (found !== fileSha) {
        const remote = await readFile(cfg, found);
        if (store.mergeRemote(remote)) onData();
        dirty = !sameData(store.exportData(), remote);
      }
      fileSha = found;
    }
    await sendImages(cfg);
    if (!dirty) return;

    // Envoyer. Une modification faite pendant l'envoi remettra « dirty » à true.
    dirty = false;
    try {
      fileSha = await writeFile(cfg, store.exportData(), fileSha);
      return;
    } catch (err) {
      dirty = true;
      fileSha = undefined;                            // dans le doute, on relira
      if (err.kind !== 'conflict' || attempt === 2) throw err;
    }
  }
}

// Lance une synchro (ou renvoie celle qui est en cours).
export function syncNow() {
  if (!config) return Promise.resolve();
  if (!running) running = run().finally(() => { running = null; });
  return running;
}

async function run() {
  const cfg = config;
  clearTimeout(timer);
  setStatus('busy');
  let failed = null;
  try {
    // Deux fenêtres ouvertes : le verrou les fait passer l'une après l'autre
    if (navigator.locks) await navigator.locks.request(KEY, () => exchangeAll(cfg));
    else await exchangeAll(cfg);
  } catch (err) {
    failed = err;
  }
  lastRun = Date.now();
  if (config !== cfg) return;                         // déconnecté ou reconnecté pendant ce temps

  if (!failed) {
    config.lastSync = new Date().toISOString();
    localStorage.setItem(KEY, JSON.stringify(config));
    setStatus('ok');
    if (dirty) schedule();
  } else if (failed.kind === 'offline' || failed.kind === 'conflict') {
    setStatus('offline', failed.message);
    timer = setTimeout(syncNow, RETRY_MS);
  } else {
    if (!failed.kind) console.error('Synchro interrompue', failed);
    setStatus('error', failed.message);
  }
}

// Prépare un envoi dans quelques secondes ; chaque nouvelle modification repousse le départ.
function schedule() {
  clearTimeout(timer);
  timer = setTimeout(syncNow, Math.max(AFTER_CHANGE_MS, lastRun + MIN_GAP_MS - Date.now()));
}

// ---------- Connexion ----------

// Vérifie le jeton et le dépôt, puis lance la première synchro. Lève une erreur claire sinon.
export async function connect(rawToken) {
  const token = rawToken.trim();
  // Les jetons « classic » (ghp_…) ouvrent tous les dépôts : on n'accepte que ceux limités à un dépôt
  if (!/^github_pat_\w+$/.test(token)) {
    throw new Error('Ce n\'est pas le bon type de jeton : il doit commencer par « github_pat_ ».');
  }
  const { login } = await call(token, '/user');
  const repo = await call(token, `/repos/${encodeURIComponent(login)}/${REPO}`);
  if (!repo.private) {
    throw new Error(`« ${REPO} » est public : tout le monde pourrait lire tes cartes. Passe-le en privé, puis réessaie.`);
  }
  config = { token, owner: login, lastSync: null };
  localStorage.setItem(KEY, JSON.stringify(config));
  fileSha = undefined;
  uploaded.clear();
  await syncNow();
}

// Oublie le jeton. Les cartes restent sur l'appareil et dans le dépôt.
export function disconnect() {
  config = null;
  clearTimeout(timer);
  localStorage.removeItem(KEY);
  setStatus('off');
}

// ---------- Démarrage ----------

// callbacks.onStatus : l'état a changé ; callbacks.onData : des cartes sont arrivées.
export function start(callbacks) {
  ({ onStatus, onData } = callbacks);
  store.onLocalChange(() => {
    dirty = true;
    if (config && !running) schedule();
  });
  // Retour sur l'app : on récupère les nouveautés. Départ : on envoie ce qui reste.
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' || dirty) syncNow();
  });
  window.addEventListener('online', () => syncNow());
  // Connexion ou déconnexion faite dans une autre fenêtre
  window.addEventListener('storage', (event) => {
    if (event.key !== KEY && event.key !== null) return;
    const wasConnected = Boolean(config);
    config = loadConfig();
    if (Boolean(config) === wasConnected) onStatus();
    else {
      fileSha = undefined;
      setStatus(config ? 'ok' : 'off');
    }
  });
  syncNow();
}
