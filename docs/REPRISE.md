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
| Animation (prévue) | Au défilement, dans l'app (Cartes et Plus), en CSS seul, iOS 26 minimum |
| Widget iPhone (prévu) | « Un mot à deviner », affiché par l'app Claude (iOS 26.4 minimum), sans progression ni synchro |
| Hors ligne | Service worker « réseau d'abord » |
| Import | Export texte d'Anki ou liste `mot ; définition` |
| Nouvelles cartes | 20 par jour, réglable dans l'onglet Plus |
| Mise en ligne | GitHub Pages depuis `main` : https://eliotvasic-ui.github.io/Lexique/ (adresse à ne jamais changer, majuscules comprises) |

## Où on en est (24 déc. 2026)
- ✅ Appli V1 complète : révision FSRS, cartes (ajout, modif, suppression, recherche), import Anki, sauvegarde JSON, hors ligne, mode sombre.
- ✅ Plan de la V2 validé, en 5 lots : `docs/superpowers/specs/2026-12-24-v2-design.md`.
- 🔄 Lot 1 : pull request de la V1 vers `main` ouverte. Le site n'est pas encore en ligne.

## En attente de moi
1. Fusionner la pull request, puis activer GitHub Pages (Settings → Pages → branche `main`, dossier `/ (root)`).
2. L'installer sur l'iPhone (Safari → Partager → Sur l'écran d'accueil) et importer mes cartes Anki.
3. Pour le widget : donner un export de mes cartes, et vérifier que l'iPhone est en iOS 26.4 ou plus.

## Prochaine étape
Lot 2 (animation au défilement), une fois la pull request fusionnée. Une pull request par lot, en repartant de `main`.
