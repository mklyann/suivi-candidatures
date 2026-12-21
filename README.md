# Suivi des candidatures

Une application web pour savoir où on en est dans sa recherche d'alternance, de stage ou d'emploi : à qui on a écrit, quand, qui a répondu et quels entretiens approchent.

Je l'ai construite en préparant ma rentrée 2027, quand j'ai commencé à ne plus savoir quelle entreprise j'avais relancée ni pour quel contrat j'avais postulé.

Démo en ligne, avec des données d'exemple et rien à installer : https://suivi-candidatures-ivory.vercel.app

![Tableau de bord](docs/tableau-de-bord.png)

## Ce qu'elle fait

Le tableau de bord donne le nombre de candidatures envoyées, la part qui a reçu une réponse, la part qui a mené à un entretien et le délai moyen de réponse des entreprises. Les prochains entretiens s'affichent en haut, avec la date, l'heure et le format (téléphone, visio, sur place ou test technique).

Une candidature sans réponse depuis dix jours apparaît dans « Relances à faire ». Le bouton « Relancer par mail » ouvre votre messagerie avec un message de relance déjà rédigé et adressé au contact enregistré.

Chaque candidature garde l'entreprise, le poste, la ville, le lien de l'offre, l'email et le nom du recruteur, les dates d'envoi et de réponse, et vos notes. Elle a aussi un type de contrat (alternance, stage, CDI ou CDD), ce qui permet de filtrer la liste.

La vue par étapes range les candidatures en colonnes, de « À envoyer » à « Refusée ». Quand un recruteur rappelle, on fait glisser la carte dans « Entretien ». La liste complète a une recherche et des filtres par contrat et par statut. Tout marche aussi sur téléphone.

| Vue par étapes | Sur téléphone |
| --- | --- |
| ![Vue par étapes](docs/etapes.png) | ![Mobile](docs/mobile.png) |

## Importer depuis un mail

Dans « Nouvelle candidature », le bouton « Importer depuis un mail » remplit la fiche à partir d'un mail collé : une candidature envoyée, un accusé de réception, une convocation, un refus ou une offre. L'application relève l'entreprise (d'après le domaine de l'email ou la formule « chez ... »), le poste, le contrat, le contact, la date et le format d'un entretien, et le statut d'après des formules comme « malheureusement » ou « vous rencontrer ». Cette lecture se fait dans le navigateur, sans IA et sans frais. Si une clé Claude est configurée sur le serveur, l'IA d'Anthropic prend le relais et comprend aussi les mails moins classiques. Dans les deux cas, on relit la fiche avant de l'enregistrer.

## Importer sa liste Indeed ou Hellowork

Si vous postulez déjà sur Indeed ou Hellowork, inutile de tout ressaisir. Sur Indeed, ouvrez « Mes emplois », onglet « Candidatures envoyées », et enregistrez la page en PDF depuis le navigateur (Imprimer, puis Enregistrer au format PDF). Sur Hellowork, téléchargez l'export PDF de vos candidatures. Choisissez ensuite « Importer un PDF Indeed ou Hellowork » dans le menu « Importer / exporter ». L'application retrouve le poste, l'entreprise, la ville, le contrat, la date d'envoi, les refus et le lien de l'offre Hellowork, montre la liste avant de l'ajouter et ignore les candidatures déjà suivies. Le PDF est lu dans le navigateur et n'est envoyé nulle part.

## Où sont les données

Dans votre navigateur. Il n'y a pas de compte. Un mail importé est lu dans le navigateur. Il ne passe par le serveur que si l'IA est activée, le temps de l'analyse, et il n'est pas conservé. Pour changer d'ordinateur ou garder une copie, le menu « Importer / exporter » télécharge une sauvegarde, et l'export CSV s'ouvre dans Excel.

L'interface suit le thème clair ou sombre de votre système.

## Lancer le projet

Avec [Node.js](https://nodejs.org) installé :

```bash
git clone https://github.com/mklyann/suivi-candidatures.git
cd suivi-candidatures
npm install
npm run dev
```

L'application s'ouvre sur http://localhost:5173 avec quelques candidatures d'exemple et une carte de bienvenue qui propose une visite guidée en quatre étapes. Le menu « Importer / exporter » permet de tout effacer ou de recharger les exemples.

## Technique

L'interface est en React et TypeScript, avec Vite pour le développement et le build. Le CSS est écrit à la main, sans bibliothèque. Vitest teste la logique : les statistiques, la détection des relances, l'export CSV, la lecture des sauvegardes, la lecture des mails et le contrôle des fiches renvoyées par l'IA.

L'import par mail passe par une fonction serverless Vercel (`api/extraire.ts`) qui appelle l'API Claude avec une sortie JSON imposée, puis vérifie chaque champ avant de le renvoyer. Elle ne sert que si la variable d'environnement `ANTHROPIC_API_KEY` est définie. Sinon, ou en local avec `npm run dev`, le mail est lu par `src/lib/extraction.ts`, dans le navigateur.

```
api/extraire.ts      analyse d'un mail par l'IA (fonction serverless)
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

## Prochaines étapes

- un backend pour retrouver ses candidatures sur plusieurs appareils
- la lecture directe de la boîte mail (Gmail, Outlook), sans copier-coller
- un rappel la veille d'un entretien

Réalisé par [Yann Moukoulou](https://yannmoukoulou.com), étudiant en informatique, à la recherche d'une alternance pour la rentrée 2027.
