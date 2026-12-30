# Lexique

Web app de révision de définitions par **répétition espacée** (algorithme FSRS),
pensée pour l'iPhone, et utilisable sur PC : elle s'installe comme une app, marche hors ligne
et garde tes cartes **dans l'appareil**. En option, elle les synchronise entre l'iPhone et le PC
par un dépôt GitHub privé.

## Fonctionnalités

- Ajouter, modifier, supprimer une carte (mot + définition), recherche sans accents
- Révision : le mot s'affiche, tu touches la carte pour voir la définition,
  puis tu notes **À revoir / Difficile / Bien / Facile** (l'intervalle prévu
  est écrit sous chaque bouton)
- Nombre de cartes à réviser aujourd'hui (+ pastille sur l'onglet)
- 20 nouvelles cartes par jour, réglable dans l'onglet **Plus**
- Import d'un export texte d'Anki ou d'une liste `mot ; définition`
- Sauvegarde complète (cartes + progression) en fichier JSON, et restauration
- Synchro automatique entre appareils (facultative)
- Hors ligne, mode sombre automatique, carte qui se retourne, animation au défilement (iOS 26 ou plus)
- Sur PC : grand écran sur 2 colonnes, raccourcis clavier, plusieurs fenêtres en même temps

---

## 1. Publier le site avec GitHub Pages

Le site est servi tel quel depuis la branche `main` (pas de compilation).

1. Fusionne ton travail dans `main` (par exemple via une pull request).
2. Sur GitHub, ouvre le dépôt → **Settings** → **Pages** (menu de gauche).
3. Dans **Build and deployment** :
   - **Source** : `Deploy from a branch`
   - **Branch** : `main` et dossier `/ (root)` → **Save**
4. Attends 1 à 2 minutes : l'adresse du site s'affiche en haut de la page
   **Pages**, du type `https://eliotvasic-ui.github.io/Lexique/`.

> Garde toujours **la même adresse** (majuscules comprises) : l'app installée
> et ses données sont liées à l'adresse avec laquelle tu l'as installée.

## 2. Installer l'app sur l'iPhone

1. Ouvre l'adresse du site dans **Safari**.
2. Touche le bouton **Partager** (carré avec une flèche vers le haut).
3. Choisis **Sur l'écran d'accueil**. Si une option du type « Ouvrir en tant
   qu'app web » apparaît, laisse-la activée.
4. Touche **Ajouter** : l'icône **Lexique** apparaît sur l'écran d'accueil.
5. Ouvre Lexique depuis cette icône : il s'affiche en plein écran, sans barre Safari.

⚠️ Pièges à connaître :

| Piège | Pourquoi | Quoi faire |
|---|---|---|
| Cartes ajoutées dans Safari absentes de l'app | iOS donne à l'app installée son propre stockage, séparé de Safari | Installe d'abord, puis ajoute/importe **depuis l'icône** |
| Supprimer l'icône efface tout | Les données vivent dans l'app installée | **Exporte une sauvegarde** avant de la supprimer |
| Changer de téléphone | Les cartes vivent dans l'ancien | Connecte la **synchro** sur le nouveau, ou exporte puis **Restaurer…** |

### Installer l'app sur PC

1. Ouvre l'adresse du site dans **Edge** ou **Chrome** (Firefox ne sait pas installer ce type d'app).
2. Onglet **Plus** → **Installer sur cet appareil**. Si le bouton n'est pas là, utilise l'icône
   d'installation à droite dans la barre d'adresse.
3. Lexique s'ouvre dans sa propre fenêtre. Épingle-le à la barre des tâches si tu veux.

| Touche | Effet (écran Réviser) |
|---|---|
| **Espace** ou **Entrée** | Retourner la carte |
| **1** **2** **3** **4** | À revoir, Difficile, Bien, Facile (rangée du haut sans Maj, ou pavé numérique) |

⚠️ Pièges à connaître :

| Piège | Pourquoi | Quoi faire |
|---|---|---|
| Le PC et l'iPhone n'ont pas les mêmes cartes | La synchro n'est pas connectée sur les deux | Voir **Synchroniser l'iPhone et le PC** ci-dessous |
| Les cartes ont « disparu » sur PC | Edge et Chrome ont chacun leur propre stockage | Garde toujours le même navigateur |
| Effacer les données de navigation | Ça peut aussi effacer les cartes | **Exporte une sauvegarde** avant |

### Synchroniser l'iPhone et le PC

Les cartes passent par un fichier `lexique.json` dans un dépôt GitHub **privé**. Chaque appareil le lit,
le fusionne avec ses cartes et le renvoie. Avant la toute première connexion, **exporte une sauvegarde**.

1. **Une seule fois** : crée un dépôt **privé** nommé exactement `lexique-donnees`
   (lien prérempli dans l'onglet **Plus → Synchro**).
2. **Sur chaque appareil** : crée un jeton (deuxième lien du panneau) :
   - **Expiration** : 1 an. À l'expiration, l'app affiche un **!** rouge sur l'onglet Plus ;
   - **Repository access** : **Only select repositories** → `lexique-donnees` ;
   - **Permissions** : **Contents** → **Read and write**, rien d'autre ;
   - **Generate token**, puis copie-le (GitHub ne le montre qu'une fois).
3. Colle-le dans **Plus → Synchro** → **Connecter**.

Ensuite tout est automatique : à l'ouverture, au retour sur l'app, en la quittant, et au plus toutes les 30 s
pendant que tu révises.

| Situation | Résultat |
|---|---|
| Texte corrigé sur l'un, carte révisée sur l'autre | Les deux sont gardés |
| Carte supprimée | Supprimée partout |
| Même liste importée sur les deux | Pas de doublon |
| Sauvegarde restaurée | Remplace les cartes de **tous** les appareils |
| Même carte révisée hors ligne sur les deux | Seule la révision la plus récente compte |

⚠️ Le jeton donne accès à tes cartes : ne le colle nulle part ailleurs. Téléphone perdu ? Supprime son jeton sur
GitHub (**Settings → Developer settings → Personal access tokens → Fine-grained tokens**).

## 3. Importer tes cartes Anki

Dans Anki (sur ordinateur) :

1. **Fichier → Exporter…**
2. Format : **Notes en texte brut (.txt)**, choisis le paquet → **Exporter**.
3. Mets le fichier dans iCloud Drive, OneDrive ou Google Drive.

Dans Lexique : onglet **Plus** → **Fichier…** → choisis le fichier.

- Les lignes qui commencent par `#` (en-tête Anki) sont ignorées. Les colonnes
  techniques qu'elles annoncent (identifiant, type de note, paquet, tags) sont sautées.
- Le HTML est retiré (les retours à la ligne sont gardés), comme les `[sound:…]`.
- 1ʳᵉ colonne utile = **mot**, 2ᵉ = **définition**.
- L'export texte d'Anki **ne contient pas ta progression** : les cartes arrivent
  comme nouvelles (20 par jour par défaut).
- Un mot déjà présent avec la même définition est ignoré, et un bilan s'affiche après l'import.

Tu peux aussi **coller** une liste dans la zone de texte, une carte par ligne :

```
Grafcet ; outil graphique de description d'un automatisme séquentiel
Réceptivité ; condition logique associée à une transition
```

**Images** : dans la fenêtre d'une carte, **+ Image** côté mot ou côté définition (photo, capture, schéma).
Sur PC, tu peux aussi coller une capture avec Ctrl+V dans le champ. L'app les réduit à 1 200 px, les synchronise
et les met dans la sauvegarde. Une image retirée d'une carte reste dans le dossier `images/` du dépôt privé.

**Formules** : écris-les entre `$…$`, en LaTeX comme dans Obsidian. Exemples : `$\frac{a}{b}$` (fraction),
`$\sqrt{LC}$` (racine), `$\omega_0$` (indice), `$x^2$` (puissance). Un aperçu s'affiche pendant la frappe.

**Corriger une liste** : réimporte-la. Pour un mot déjà présent avec une autre définition, l'app propose de la remplacer.

Seul le **premier** `;` sépare le mot de la définition : la définition peut en contenir d'autres.

## 4. Sauvegarder et restaurer

- **Exporter** (onglet Plus) ouvre la feuille de partage : **Enregistrer dans
  Fichiers**, OneDrive, Drive… Sur PC, il est téléchargé. Le fichier `lexique-AAAA-MM-JJ.json` contient
  toutes les cartes, ta progression et tes réglages.
- **Restaurer…** relit ce fichier et **remplace tout** le contenu de l'app
  (après confirmation).
- L'onglet Plus affiche la date de la dernière sauvegarde : exporte au moins
  une fois par semaine.

## 5. Mettre à jour l'app

Le service worker fonctionne en **« réseau d'abord »** : dès que tu as du
réseau, l'app charge la dernière version publiée ; sans réseau, elle utilise
la copie gardée dans l'appareil.

1. Modifie les fichiers et pousse-les sur `main`.
2. Attends ~1 minute que GitHub Pages republie.
3. Ouvre l'app. Si l'ancienne version s'affiche encore, ferme-la complètement
   (balaye-la vers le haut dans le sélecteur d'apps) et rouvre-la.

Si tu **ajoutes un nouveau fichier** au site, ajoute-le à la liste `APP_FILES`
de `sw.js` et change le numéro de `CACHE` (`lexique-v5` → `lexique-v6`).

Tes cartes ne sont jamais touchées par une mise à jour : elles sont dans le
stockage de l'appareil, pas dans les fichiers du site.

---

## Organisation du projet

| Fichier | Rôle |
|---|---|
| `index.html` | La page unique : écrans Réviser, Cartes, Plus et fenêtre d'édition |
| `css/style.css` | Styles mobile, mode sombre, zones de sécurité, retournement de la carte, animation au défilement, version PC |
| `js/app.js` | Navigation et branchement des boutons de chaque écran |
| `js/store.js` | Lecture/écriture des cartes dans le stockage de l'appareil, et mise à jour entre deux fenêtres |
| `js/srs.js` | Planification FSRS : noter, cartes du jour, quota de nouvelles |
| `js/import.js` | Lecture des exports Anki, des listes et des sauvegardes JSON |
| `js/images.js` | Images des cartes : réduction, stockage (IndexedDB), affichage |
| `js/math.js` | Affichage des formules `$…$` |
| `js/merge.js` | Fusion des cartes de deux appareils (sans réseau ni écran) |
| `js/sync.js` | Synchro : dialogue avec GitHub, jeton, moment des envois |
| `tests/merge.test.mjs` | Tests de la fusion |
| `sw.js` | Service worker : fonctionnement hors ligne |
| `manifest.webmanifest` | Nom, couleurs et icônes pour l'écran d'accueil |
| `icons/` | Icônes (SVG source + PNG) : `icon-pc` pour le PC et l'onglet, `icon` et `apple-touch-icon` pour le téléphone |
| `vendor/ts-fsrs/` | Librairie [ts-fsrs](https://github.com/open-spaced-repetition/ts-fsrs) 5.4.2 copiée (licence MIT) |
| `vendor/katex/` | Librairie [KaTeX](https://katex.org) 0.19.6 copiée (licence MIT) |

### Tester sur ordinateur

Le site doit être servi par un petit serveur (les modules JavaScript ne
marchent pas en ouvrant `index.html` en double-cliquant) :

```
python3 -m http.server 8000
```

puis ouvrir `http://localhost:8000/`. Raccourcis clavier : **Espace** pour
retourner la carte, **1 à 4** pour noter.

Tests de la fusion : `node --test tests/merge.test.mjs`

## Crédits

Planification par [ts-fsrs](https://github.com/open-spaced-repetition/ts-fsrs)
(Open Spaced Repetition, licence MIT).
