# Lexique

PWA de révision de définitions en répétition espacée (FSRS), pour iPhone. HTML/CSS/JS sans framework ni build : GitHub Pages sert les fichiers tels quels depuis `main`.

## Tester
- Pas de build. Fusion de la synchro : `node --test tests/merge.test.mjs`. Serveur local obligatoire (modules JS) : `npx serve .`, puis ouvre l'adresse affichée.
- Après une modif : aucune erreur dans la console du navigateur, et teste au moins ajouter une carte, réviser, exporter.

## Pièges
- Les cartes vivent dans le `localStorage` du téléphone (clé `lexique.v1`, voir `js/store.js`) : ne change jamais leur format sans migration, sinon elles sont perdues. Les sauvegardes JSON déjà exportées doivent rester lisibles.
- Nouveau fichier dans le site : ajoute-le à `APP_FILES` dans `sw.js` et change le numéro de `CACHE` (`lexique-v5` → `lexique-v6`).
- Synchro (`js/sync.js`, `js/merge.js`) : le jeton GitHub reste sous la clé `lexique.sync`, jamais dans les cartes, les exports ou le dépôt. Un nouveau champ de carte doit aussi être prévu dans `merge.js`.
- Images (`js/images.js`) : dans IndexedDB (`lexique-images`), pas dans `lexique.v1` ; la carte ne garde que leur nom (`wordImage`, `definitionImage`).
- `vendor/ts-fsrs/` et `vendor/katex/` sont des copies de librairies (licence MIT) : ne pas les modifier.
- L'adresse du site ne doit pas changer (majuscules comprises) : l'app installée et ses données y sont liées.

## Reprise
- Où on en est : `docs/REPRISE.md` (pas un fichier du site : ne pas l'ajouter à `APP_FILES`). Lis-le en début de session.
- Mets-le à jour dans chaque commit qui change l'état du projet, et quand je dis « on s'arrête » (puis commit). Court : où on en est, ce qui attend ma réponse, prochaine étape. L'historique, c'est `git log`.
