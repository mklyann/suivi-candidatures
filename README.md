# Suivi des candidatures

**Démo en ligne : [suivi-candidatures-ivory.vercel.app](https://suivi-candidatures-ivory.vercel.app)** — données d'exemple, rien à installer.

**Arrêtez de chercher dans vos mails à qui vous avez déjà postulé.**

Quand on cherche une alternance, on envoie des dizaines de candidatures. Au bout de deux semaines, plus personne ne sait où il en est : l'entreprise a-t-elle répondu ? C'était pour un stage ou une alternance ? L'entretien, c'est mardi ou mercredi ? Et ce recruteur, il faudrait le relancer, mais à quelle adresse ?

J'ai vécu exactement ça en préparant ma rentrée 2027. Mon tableur Excel ne suffisait plus, alors j'ai construit l'outil que j'aurais voulu avoir dès le départ.

![Tableau de bord](docs/tableau-de-bord.png)

## Ce que ça change au quotidien

**Vous voyez tout d'un coup d'œil.** En ouvrant l'application, vous savez combien de candidatures sont parties, combien ont reçu une réponse, combien ont débouché sur un entretien et combien de temps les entreprises mettent en moyenne à répondre. Plus besoin de compter à la main.

**Vous n'oubliez plus aucun entretien.** Les prochains rendez-vous s'affichent en haut, avec la date, l'heure et le format : téléphone, visio, sur place ou test technique.

**Vous relancez au bon moment, sans effort.** Une candidature reste sans réponse depuis dix jours ? Elle remonte toute seule dans « Relances à faire ». Un clic sur « Relancer par mail » ouvre votre messagerie avec un message poli déjà rédigé, adressé au bon contact. Il ne reste qu'à relire et envoyer.

**Vous suivez chaque candidature comme un dossier.** Entreprise, poste, ville, lien de l'offre, email et nom du recruteur, date d'envoi, date de réponse, notes personnelles : tout est au même endroit.

**Vous savez ce que vous cherchez.** Alternance, stage, CDI ou CDD : chaque candidature a son type de contrat, et vous pouvez filtrer en un clic pour ne voir que ce qui compte en ce moment.

## Trois façons de regarder vos candidatures

| Le tableau de bord | Les étapes | Sur téléphone |
| --- | --- | --- |
| Les chiffres, les entretiens à venir et les relances. | Une colonne par étape. On fait glisser une carte de « Envoyée » à « Entretien » quand le recruteur rappelle. | Tout fonctionne aussi dans le métro, entre deux cours. |
| ![Tableau de bord](docs/tableau-de-bord.png) | ![Vue par étapes](docs/etapes.png) | ![Mobile](docs/mobile.png) |

Et une liste complète, avec une recherche et des filtres par contrat et par statut, pour retrouver n'importe quelle candidature en deux secondes.

## Vos données restent chez vous

Pas d'inscription, pas de compte, pas de serveur qui stocke votre recherche d'emploi. Tout est enregistré dans votre navigateur. Vous voulez changer d'ordinateur ou garder une copie ? Une sauvegarde se télécharge en un clic, et un export CSV s'ouvre directement dans Excel.

L'interface passe en thème sombre si votre ordinateur l'est.

## L'essayer en deux minutes

**Démo en ligne : [suivi-candidatures-ivory.vercel.app](https://suivi-candidatures-ivory.vercel.app)** — données d'exemple, rien à installer.

Pour lancer le projet en local, il faut [Node.js](https://nodejs.org) installé, puis :

```bash
git clone https://github.com/mklyann/suivi-candidatures.git
cd suivi-candidatures
npm install
npm run dev
```

Ouvrez http://localhost:5173. Quelques candidatures d'exemple sont déjà là pour découvrir l'outil ; le menu « Données » permet de tout effacer pour repartir de zéro.

## Comment c'est fait

J'ai choisi des outils modernes mais sans surcharge :

- **React** et **TypeScript** pour l'interface, avec des types stricts qui évitent les erreurs bêtes
- **Vite** pour un démarrage instantané en développement
- **Vitest** pour tester la logique qui compte : les statistiques, la détection des relances, l'export et la lecture des sauvegardes
- du **CSS écrit à la main**, sans bibliothèque, pour garder le contrôle sur le rendu

```
src/
  lib/                 la logique, séparée de l'interface et testée
  components/          tableau de bord, liste, étapes, formulaire
  useApplications.ts   l'état de l'application et la sauvegarde
```

```bash
npm test         # lance les tests
npm run build    # prépare la version de production
```

Le projet se déploie tel quel sur Vercel.

## La suite

- synchroniser ses candidatures entre plusieurs appareils grâce à un vrai backend
- importer automatiquement les réponses reçues dans sa boîte mail
- recevoir un rappel la veille d'un entretien

---

Réalisé par [Yann Moukoulou](https://portoflio-site-phi.vercel.app), étudiant en informatique à la recherche d'une alternance pour la rentrée 2027.
