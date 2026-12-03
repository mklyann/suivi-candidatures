# Suivi des candidatures

Application web pour suivre mes candidatures d'alternance, de stage, de CDI ou de CDD : où j'ai postulé, quand, qui contacter, où en est chaque réponse et quels entretiens arrivent.

![Tableau de bord](docs/tableau-de-bord.png)

## Fonctionnalités

- **Fiche par candidature** : entreprise, poste, type de contrat, ville, lien de l'offre, email et nom du contact, date de candidature, date de réponse, date et format d'entretien, notes.
- **Tableau de bord** : nombre de candidatures envoyées, taux de réponse, taux d'entretien, délai moyen de réponse, activité par semaine et répartition par contrat.
- **Prochains entretiens** triés par date.
- **Relances** : une candidature restée sans réponse 10 jours est signalée, et un bouton ouvre la messagerie avec un mail de relance déjà rédigé.
- **Liste** avec recherche, filtres par contrat et par statut, tri.
- **Vue par étapes** (à envoyer, envoyée, entretien, offre, refus) avec glisser-déposer.
- **Export CSV** pour Excel, sauvegarde et restauration en JSON.
- Thème clair et sombre automatique, interface adaptée au mobile.

| Étapes | Mobile |
| --- | --- |
| ![Vue par étapes](docs/etapes.png) | ![Mobile](docs/mobile.png) |

## Stack

- React 18 et TypeScript
- Vite pour le développement et le build
- Vitest pour les tests de la logique (statistiques, relances, export CSV, import)
- CSS écrit à la main, sans framework

Les données restent dans le navigateur (`localStorage`) : pas de compte, pas de serveur. La sauvegarde JSON permet de les transférer d'un ordinateur à l'autre.

## Lancer le projet

```bash
npm install
npm run dev      # http://localhost:5173
npm test
npm run build
```

## Organisation du code

```
src/
  lib/            logique sans interface, testée
    types.ts      modèle d'une candidature, statuts, contrats
    insights.ts   statistiques, relances, entretiens à venir
    mail.ts       génération du mail de relance
    csv.ts        export CSV
    storage.ts    lecture et validation des données
  components/     tableau de bord, liste, étapes, formulaire
  useApplications.ts   état de l'application et sauvegarde
```

## Déploiement

Le projet se déploie tel quel sur Vercel : importer le dépôt, Vercel détecte Vite (`npm run build`, dossier `dist`).

## Pistes

- Synchronisation entre appareils avec un backend (Supabase ou FastAPI + PostgreSQL)
- Import automatique des réponses depuis la boîte mail
- Rappel la veille d'un entretien
