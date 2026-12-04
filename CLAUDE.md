# Lexique

PWA de révision de définitions en répétition espacée (FSRS), pour iPhone. HTML/CSS/JS sans framework ni build : GitHub Pages sert les fichiers tels quels depuis `main`.

## Tester
- Pas de build ni de tests automatiques. Serveur local obligatoire (modules JS) : `npx serve .`, puis ouvre l'adresse affichée.
- Après une modif : aucune erreur dans la console du navigateur, et teste au moins ajouter une carte, réviser, exporter.

## Pièges
- Les cartes vivent dans le `localStorage` du téléphone (clé `lexique.v1`, voir `js/store.js`) : ne change jamais leur format sans migration, sinon elles sont perdues. Les sauvegardes JSON déjà exportées doivent rester lisibles.
- Nouveau fichier dans le site : ajoute-le à `APP_FILES` dans `sw.js` et change le numéro de `CACHE` (`lexique-v1` → `lexique-v2`).
- `vendor/ts-fsrs/` est une copie de la librairie (licence MIT) : ne pas la modifier.
- L'adresse du site ne doit pas changer (majuscules comprises) : l'app installée et ses données y sont liées.
