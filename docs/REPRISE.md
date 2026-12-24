# Résumé de reprise — Lexique

> Où en est le projet. Claude Code : lis-le en début de session et tiens-le à jour (règle dans `CLAUDE.md`).
> Pour une conversation claude.ai : colle ce fichier, ou le bloc ci-dessous.

```
Projet : PWA de révision de définitions en répétition
espacée (FSRS), pour l'iPhone.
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
| Synchro iPhone ↔ PC (prévue) | Un fichier dans un dépôt GitHub **privé** `lexique-donnees`, un jeton par appareil. Remplace « aucun serveur ni compte » |
| PC (prévu) | App installée depuis Edge/Chrome, pas de `.exe` |
| Animation | Au défilement, dans l'app (Cartes et Plus), en CSS seul, iOS 26 minimum (sinon : affichage normal). Lignes de la liste à hauteur fixe, mot sur une seule ligne : c'est ce qui garde 1 000 cartes fluides |
| Widget iPhone (prévu) | « Un mot à deviner », affiché par l'app Claude (iOS 26.4 minimum), sans progression ni synchro |
| Hors ligne | Service worker « réseau d'abord » |
| Import | Export texte d'Anki ou liste `mot ; définition` |
| Nouvelles cartes | 20 par jour, réglable dans l'onglet Plus |
| Mise en ligne | GitHub Pages depuis `main` : https://eliotvasic-ui.github.io/Lexique/ (adresse à ne jamais changer, majuscules comprises) |

## Où on en est (24 déc. 2026)
- ✅ Appli V1 complète : révision FSRS, cartes (ajout, modif, suppression, recherche), import Anki, sauvegarde JSON, hors ligne, mode sombre.
- ✅ Plan de la V2 validé, en 5 lots : `docs/superpowers/specs/2026-12-24-v2-design.md`.
- ✅ Lot 2 : animation au défilement, testée dans Chromium seulement. À juger sur l'iPhone.
- 🔄 Lots 1 et 2 ensemble dans la pull request n° 1, pas encore fusionnée. Le site n'est pas encore en ligne.
- Claude Code ne peut ni fusionner ni activer Pages (accès refusé, erreur 403) : c'est à moi de le faire.

## En attente de moi
1. Dans Safari : fusionner https://github.com/eliotvasic-ui/Lexique/pull/1, puis activer Pages sur https://github.com/eliotvasic-ui/Lexique/settings/pages (`Deploy from a branch`, `main`, `/ (root)`, Save).
2. L'installer sur l'iPhone (Safari → Partager → Sur l'écran d'accueil) et importer mes cartes Anki.
3. Pour le widget : donner un export de mes cartes, et vérifier que l'iPhone est en iOS 26.4 ou plus.

## Prochaine étape
Lot 3 (version PC), une fois la pull request n° 1 fusionnée. Ensuite, une pull request par lot, en repartant de `main`.
