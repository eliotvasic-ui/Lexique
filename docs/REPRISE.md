# Résumé de reprise — Lexique

> Où en est le projet. Claude Code : lis-le en début de session et tiens-le à jour (règle dans `CLAUDE.md`).
> Pour une conversation claude.ai : colle ce fichier, ou le bloc ci-dessous.

```
Projet : PWA de révision de définitions en répétition
espacée (FSRS), pour l'iPhone et le PC.
Dépôt GitHub eliotvasic-ui/Lexique (public), branche de
travail claude/spaced-repetition-app-zojynk.
Pas de dossier sur le PC : Claude Code sur le web.
Règles : CLAUDE.md · mode d'emploi : README.md.
```

## Objectif
Réviser mes définitions sur l'iPhone : Anki n'est que sur l'ordinateur, et les applis mobiles du même genre sont payantes ou limitées.

## Décisions prises
| Sujet | Décision |
|---|---|
| Stack | HTML/CSS/JS sans framework ni build, `ts-fsrs` copié dans `vendor/` |
| Données | Dans l'appareil (`localStorage`, clé `lexique.v1`) + sauvegarde JSON |
| Synchro iPhone ↔ PC | Un fichier dans un dépôt GitHub **privé** `lexique-donnees`, un jeton limité à ce dépôt par appareil. Les appareils fusionnent (`js/merge.js`), ils n'écrasent pas |
| PC | App installée depuis Edge/Chrome, pas de `.exe`. À partir de 900 px : onglets à gauche, liste sur 2 colonnes. Raccourcis lus sur la touche physique (`event.code`), pour le clavier AZERTY |
| Animation | Au défilement, dans l'app (Cartes et Plus), en CSS seul, iOS 26 minimum (sinon : affichage normal). Lignes de la liste à hauteur fixe, mot sur une seule ligne : c'est ce qui garde 1 000 cartes fluides |
| Widget iPhone (prévu) | « Un mot à deviner », affiché par l'app Claude (iOS 26.4 minimum), sans progression ni synchro |
| Hors ligne | Service worker « réseau d'abord » |
| Import | Export texte d'Anki ou liste `mot ; définition` |
| Nouvelles cartes | 20 par jour, réglable dans l'onglet Plus |
| Mise en ligne | GitHub Pages depuis `main` : https://eliotvasic-ui.github.io/Lexique/ (adresse à ne jamais changer, majuscules comprises) |

## Où on en est (28 déc. 2026)
- ✅ Lots 1 à 4 (V1, animation, version PC, synchro) fusionnés et en ligne.
- ✅ Synchro connectée sur mon iPhone et mon PC : elle marche en vrai. Les jetons expirent au bout d'un an (fin déc. 2027) : un **!** rouge apparaîtra sur l'onglet Plus.
- Claude Code ne peut pas fusionner (erreur 403) : c'est à moi de le faire.

- ✅ Fractions et racines (LaTeX entre $…$) et icône iPhone à fond sombre : fusionnées le 30 déc. (n° 5). La publication GitHub Pages est restée longtemps en file d'attente : vérifier que `sw.js` en ligne a changé de numéro de `CACHE`.
- 🔄 Images des deux côtés des cartes : pull request n° 6. Testées dans Chromium et avec un faux GitHub seulement.

## En attente de moi
1. Fusionner la n° 6.
2. Une fois le site publié : réinstaller l'icône iPhone (connecter la nouvelle app avant de supprimer l'ancienne), importer `equations-geii.txt`.
3. Pour le widget : donner un export de mes cartes (Plus → Exporter), avec iOS 26.4 ou plus.

## Prochaine étape
Lot 5 : widget iPhone « un mot à deviner », dans l'app Claude, hors du dépôt.
