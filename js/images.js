// =========================================================
// images.js — images des cartes, rangées dans l'appareil
// Elles sont trop lourdes pour le localStorage (5 Mo en tout) : on utilise IndexedDB, la base
// de données du navigateur. La carte ne garde que le nom de l'image.
// Ce nom est l'empreinte du contenu : même image = même nom, donc jamais de copie en double.
// =========================================================

const MAX_SIDE = 1200;     // plus grand côté, en pixels : net sur un écran, 100 à 200 Ko en général
const QUALITY = 0.85;
const KEPT_URLS = 30;      // images gardées prêtes à l'affichage

export const IMAGE_NAME = /^[0-9a-f]{32}\.jpg$/;

// Les noms des images d'une carte (mot et définition).
export const imagesOf = (card) => [card.wordImage, card.definitionImage].filter(Boolean);

// ---------- Base de données ----------

let opening = null;
function open() {
  opening ??= new Promise((resolve, reject) => {
    const request = indexedDB.open('lexique-images', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('images');
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => { opening = null; reject(request.error); };
  });
  return opening;
}

// Lance une opération sur la base et attend qu'elle soit vraiment enregistrée.
async function run(mode, action) {
  const db = await open();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction('images', mode);
    const request = action(transaction.objectStore('images'));
    transaction.oncomplete = () => resolve(request.result);
    transaction.onerror = transaction.onabort = () => reject(transaction.error);
  });
}

// Les images sont stockées en octets (ArrayBuffer), le format le plus sûr dans Safari.
export const read = (name) => run('readonly', (store) => store.get(name));
export const write = (name, bytes) => run('readwrite', (store) => store.put(bytes, name));
export const names = async () => new Set(await run('readonly', (store) => store.getAllKeys()));

// ---------- Ajout ----------

// Réduit une photo ou un schéma, l'enregistre et renvoie son nom.
export async function add(file) {
  const source = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = source;
    await image.decode();                       // échoue si ce n'est pas une image lisible
    const scale = Math.min(1, MAX_SIDE / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    const context = canvas.getContext('2d');
    context.fillStyle = '#ffffff';              // schéma à fond transparent : lisible aussi en mode sombre
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise((resolve) => { canvas.toBlob(resolve, 'image/jpeg', QUALITY); });
    const bytes = await blob.arrayBuffer();
    const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
    const name = `${[...digest.slice(0, 16)].map((b) => b.toString(16).padStart(2, '0')).join('')}.jpg`;
    await write(name, bytes);
    return name;
  } finally {
    URL.revokeObjectURL(source);
  }
}

// ---------- Affichage ----------

const urls = new Map();
async function urlOf(name) {
  if (!urls.has(name)) {
    const bytes = await read(name);
    if (!bytes) return null;
    urls.set(name, URL.createObjectURL(new Blob([bytes], { type: 'image/jpeg' })));
    if (urls.size > KEPT_URLS) {                // on libère la plus ancienne
      const [oldest, url] = urls.entries().next().value;
      urls.delete(oldest);
      URL.revokeObjectURL(url);
    }
  }
  return urls.get(name);
}

// Affiche une image dans une balise <img>, ou la cache s'il n'y en a pas.
export async function show(img, name) {
  if (img.dataset.name === (name || '') && img.getAttribute('src')) return;   // déjà affichée
  img.dataset.name = name || '';
  img.hidden = !name;
  img.removeAttribute('src');
  if (!name) return;
  const url = await urlOf(name).catch(() => null);
  if (img.dataset.name !== name) return;        // la carte a changé pendant la lecture
  if (url) img.src = url;
  img.alt = url ? 'Image de la carte' : 'Image pas encore reçue sur cet appareil';
}

// ---------- Texte base64 (sauvegardes et GitHub) ----------

export function toBase64(buffer) {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 0x8000) {   // par morceaux : trop d'arguments d'un coup ferait planter
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(binary);
}

export const fromBase64 = (text) => Uint8Array.from(atob(text), (c) => c.charCodeAt(0)).buffer;
