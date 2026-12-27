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
| Synchro iPhone ↔ PC (prévue) | Un fichier dans un dépôt GitHub **privé** `lexique-donnees`, un jeton par appareil. Remplace « aucun serveur ni compte » |
| PC | App installée depuis Edge/Chrome, pas de `.exe`. À partir de 900 px : onglets à gauche, liste sur 2 colonnes. Raccourcis lus sur la touche physique (`event.code`), pour le clavier AZERTY |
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
- ✅ Lots 1 et 2 fusionnés dans `main` (pull request n° 1).
- 🔄 Lot 3 : version PC codée, dans la pull request n° 2. Testée dans Chromium sous Linux, pas sous Windows.
- ❌ GitHub Pages pas encore activé (vérifié le 24 déc.) : le site n'est pas en ligne.
- Claude Code ne peut ni fusionner ni activer Pages (accès refusé, erreur 403) : c'est à moi de le faire.

## En attente de moi
1. Activer Pages sur https://github.com/eliotvasic-ui/Lexique/settings/pages (`Deploy from a branch`, `main`, `/ (root)`, Save), puis fusionner la pull request n° 2.
2. L'installer sur l'iPhone (Safari → Partager → Sur l'écran d'accueil) et importer mes cartes Anki.
3. L'installer sur le PC (Edge ou Chrome → onglet Plus → Installer).
4. Pour le widget : donner un export de mes cartes, et vérifier que l'iPhone est en iOS 26.4 ou plus.

## Prochaine étape
Lot 4 (synchro iPhone ↔ PC), une fois la pull request n° 2 fusionnée, en repartant de `main`. D'ici là, chaque appareil a ses propres cartes.
