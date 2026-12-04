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
| Données | Dans le téléphone (`localStorage`, clé `lexique.v1`) + sauvegarde JSON, aucun serveur ni compte |
| Hors ligne | Service worker « réseau d'abord » |
| Import | Export texte d'Anki ou liste `mot ; définition` |
| Nouvelles cartes | 20 par jour, réglable dans l'onglet Plus |
| Mise en ligne | GitHub Pages depuis `main` : https://eliotvasic-ui.github.io/Lexique/ (adresse à ne jamais changer, majuscules comprises) |

## Où on en est (4 déc. 2026)
- ✅ Appli complète (19 oct.) : révision FSRS, cartes (ajout, modif, suppression, recherche), import Anki, sauvegarde JSON, hors ligne, mode sombre.
- ⚠️ Jamais mise en ligne : `main` ne contient que le commit initial, et l'adresse GitHub Pages renvoie une erreur.

## En attente de moi
1. Fusionner la branche dans `main`, puis activer GitHub Pages (Settings → Pages → branche `main`, dossier `/ (root)`).
2. L'installer sur l'iPhone (Safari → Partager → Sur l'écran d'accueil) et importer mes cartes Anki.
3. M'en servir quelques jours et noter ce qui gêne.

## Prochaine étape
Corriger ce que j'aurai noté à l'usage. Rien d'autre de prévu pour l'instant.
