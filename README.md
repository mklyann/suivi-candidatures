# Suivi des candidatures

Une application web pour savoir où on en est dans sa recherche d'alternance, de stage ou d'emploi : à qui on a écrit, quand, qui a répondu et quels entretiens approchent.

Je l'ai construite en préparant ma rentrée 2027, quand j'ai commencé à ne plus savoir quelle entreprise j'avais relancée ni pour quel contrat j'avais postulé.

Démo en ligne, avec des données d'exemple et rien à installer : https://suivi-candidatures-ivory.vercel.app

Les autres projets sont sur mon portfolio, https://yannmoukoulou.com, dont [ÉchoDevis](https://relance-devis-inky.vercel.app), qui relance les devis restés sans réponse avec la même logique : des règles d'abord, l'IA seulement quand elle apporte quelque chose.

![Tableau de bord](docs/tableau-de-bord.png)

## Ce qu'elle fait

Le tableau de bord donne le nombre de candidatures envoyées, la part qui a reçu une réponse, la part qui a mené à un entretien et le délai moyen de réponse des entreprises. Les prochains entretiens s'affichent en haut, avec la date, l'heure et le format (téléphone, visio, sur place ou test technique).

Les taux sont affichés avec leurs effectifs (« 3 sur 5 »), parce qu'un pourcentage calculé sur cinq envois ne veut pas dire grand-chose seul. Le panneau « Réponses par canal » compare les sites d'offres : combien de candidatures envoyées par chacun, et combien ont reçu une réponse.

Une candidature sans réponse depuis dix jours apparaît dans « Relances à faire ». Le bouton « Relancer par mail » ouvre votre messagerie avec un message de relance déjà rédigé et adressé au contact enregistré.

Chaque candidature garde l'entreprise, le poste, la ville, le lien de l'offre, le site où on l'a trouvée (LinkedIn, Indeed, site de l'entreprise...), l'email et le nom du recruteur, les dates d'envoi et de réponse, et vos notes. Elle a aussi un type de contrat (alternance, stage, CDI ou CDD), ce qui permet de filtrer la liste.

La vue par étapes range les candidatures en colonnes, de « À envoyer » à « Refusée ». Quand un recruteur rappelle, on fait glisser la carte dans « Entretien ». La liste complète a une recherche et des filtres par contrat et par statut. Tout marche aussi sur téléphone.

| Vue par étapes | Sur téléphone |
| --- | --- |
| ![Vue par étapes](docs/etapes.png) | ![Mobile](docs/mobile.png) |

## Importer depuis un mail

Dans « Nouvelle candidature », le bouton « Importer depuis un mail » remplit la fiche à partir d'un mail collé : une candidature envoyée, un accusé de réception, une convocation, un refus ou une offre. L'application relève l'entreprise (d'après le domaine de l'email ou la formule « chez ... »), le poste, le contrat, le contact, la date et le format d'un entretien, et le statut d'après des formules comme « malheureusement » ou « vous rencontrer ». Cette lecture se fait dans le navigateur, sans IA et sans frais. Si une clé Claude est configurée sur le serveur, un second bouton « Envoyer à l'IA » apparaît, et la fenêtre dit clairement que le texte partira alors chez Anthropic. Le mail n'est jamais envoyé sans ce clic. Dans les deux cas, on relit la fiche avant de l'enregistrer.

## Importer sa liste Indeed ou Hellowork

Si vous postulez déjà sur Indeed ou Hellowork, inutile de tout ressaisir. Sur Indeed, ouvrez « Mes emplois », onglet « Candidatures envoyées », et enregistrez la page en PDF depuis le navigateur (Imprimer, puis Enregistrer au format PDF). Sur Hellowork, téléchargez l'export PDF de vos candidatures. Choisissez ensuite « Importer un PDF Indeed ou Hellowork » dans le menu « Importer / exporter ». L'application retrouve le poste, l'entreprise, la ville, le contrat, la date d'envoi, les refus et le lien de l'offre Hellowork, montre la liste avant de l'ajouter et ignore les candidatures déjà suivies. Le PDF est lu dans le navigateur et n'est envoyé nulle part.

## Où sont les données

Dans votre navigateur. Il n'y a pas de compte. Un mail importé est lu dans le navigateur. Il ne passe par le serveur que si vous cliquez sur « Envoyer à l'IA », le temps de l'analyse, et il n'est pas conservé. Le bas de chaque page rappelle qu'effacer les données du navigateur supprime les candidatures, avec un lien pour télécharger une sauvegarde. Pour changer d'ordinateur ou garder une copie, le menu « Importer / exporter » télécharge une sauvegarde, et l'export CSV s'ouvre dans Excel.

L'interface suit le thème clair ou sombre de votre système.

## Choix techniques

- Pas de compte, pas de base de données. Les candidatures restent dans le `localStorage` du navigateur. Pour une démo publique, c'est la seule façon de laisser chacun tester avec ses vraies données sans que je les stocke.
- Des règles avant l'IA. La lecture des mails repose sur des expressions régulières (domaine de l'expéditeur, formules de refus ou de convocation, dates en français). C'est gratuit, instantané et rien ne sort du navigateur. L'IA ne sert que si on la demande.
- Les PDF lus sur place. pdf.js extrait le texte avec la position de chaque mot. Pour Indeed, chaque carte se termine par « Mettre à jour le statut ». Pour Hellowork, l'export est un tableau dont les cellules tiennent sur plusieurs lignes : chaque mot est rangé dans sa colonne d'après sa position horizontale. Les deux formats ont été réglés sur de vrais exports.
- Une sortie contrôlée pour l'IA. La fonction serverless impose un schéma JSON à Claude, puis vérifie chaque champ (format d'email, de date, valeurs autorisées) avant de le renvoyer.

## Limites

- Les données ne suivent pas d'un appareil à l'autre, sauf en passant par une sauvegarde.
- La lecture sans IA rate les formulations inhabituelles. Quand le mail n'écrit pas le nom de l'entreprise en toutes lettres, elle prend le nom du domaine de l'email, sans accents.
- L'import PDF dépend de la mise en page d'Indeed et de Hellowork : si l'un d'eux la change, il faudra adapter les règles.
- La limite de 20 analyses par heure de la fonction IA est gardée en mémoire et repart à zéro à chaque redémarrage du serveur.

## Lancer le projet

Avec [Node.js](https://nodejs.org) installé :

```bash
git clone https://github.com/mklyann/suivi-candidatures.git
cd suivi-candidatures
npm install
npm run dev
```

L'application s'ouvre sur http://localhost:5173 avec six candidatures d'exemple, marquées « Exemple », et une carte de bienvenue qui propose une visite guidée en quatre étapes. Le bouton « Commencer avec mes données » retire les exemples et garde les fiches ajoutées à la main.

## Architecture

Tout tourne dans le navigateur, sauf l'appel facultatif à Claude.

```
src/components/      tableau de bord, liste, étapes, formulaire, visite guidée
src/useApplications.ts   l'état de l'application, enregistré dans le localStorage
src/lib/             la logique, sans React, testée à part
  extraction.ts        lecture d'un mail par règles
  jobBoards.ts         lecture des PDF Indeed et Hellowork (positions des mots)
  insights.ts          taux, délais, relances, réponses par canal
  storage.ts, csv.ts   sauvegarde, restauration, export Excel
api/extraire.ts      fonction serverless Vercel : Claude avec sortie JSON imposée
```

Un mail collé passe d'abord par `extraction.ts`. Il n'est envoyé à `api/extraire.ts` que si l'utilisateur clique sur « Envoyer à l'IA », et seulement si la variable `ANTHROPIC_API_KEY` est définie sur Vercel. Un PDF est lu par pdf.js, découpé par `jobBoards.ts`, puis montré avant l'ajout.

## Tests

24 tests Vitest, sur la logique et la fonction serverless :

- `extraction.test.ts` (5) : convocation, refus, accusé de réception, ville, casse du nom d'entreprise, domaines des sites d'offres ignorés
- `jobBoards.test.ts` (3) : page Indeed coupée par un saut de page, tableau Hellowork aux cellules sur plusieurs lignes, PDF sans rapport
- `insights.test.ts` (11) : relances après dix jours, brouillons exclus des envois, taux, délai moyen, réponses par canal, entretiens à venir
- `storage.test.ts` (2) et `csv.test.ts` (1) : entrées invalides écartées d'une sauvegarde, cellules CSV échappées
- `api/extraire.test.ts` (2) : la réponse de l'IA est revérifiée champ par champ, les valeurs hors format sont rejetées

Les deux formats PDF ont été réglés sur mes propres exports : 31 candidatures sur 31 lues sur Indeed, 16 sur 16 sur Hellowork.

```bash
npm test         # lance les tests
npm run build    # prépare la version de production
```

## Ce que j'ai appris

Des règles bien choisies couvrent la plupart des mails de recrutement. Les formules sont répétitives (« malheureusement », « vous rencontrer », « accusé de réception »), et une expression régulière les trouve sans coût ni délai. J'ai gardé le modèle en secours, pour les formulations que les règles ratent, parce qu'un appel payant pour chaque mail n'avait pas de sens sur un outil gratuit.

Quand on appelle un modèle, il faut contrôler ce qu'il renvoie. Le schéma JSON imposé ne suffit pas : la fonction revérifie chaque champ avant de le passer à l'interface.

Les PDF ne contiennent pas de tableau, seulement des mots posés à des coordonnées. Pour Hellowork, j'ai dû ranger chaque mot dans sa colonne d'après sa position horizontale, puis recoller les cellules écrites sur plusieurs lignes.

Importer, c'est aussi dédoublonner. Un import PDF compare l'entreprise et le poste, sans tenir compte des majuscules, et ignore ce qui est déjà suivi. La règle est simple et a ses limites : un même poste renommé par le recruteur passera pour une nouvelle candidature.

Enfin, une démo publique doit dire ce qui est faux. Les fiches d'exemple sont étiquetées, et un bouton les retire pour commencer avec ses propres données.

## Prochaines étapes

- un backend pour retrouver ses candidatures sur plusieurs appareils
- la lecture directe de la boîte mail (Gmail, Outlook), sans copier-coller
- un rappel la veille d'un entretien

Réalisé par [Yann Moukoulou](https://yannmoukoulou.com), étudiant en informatique, à la recherche d'une alternance pour la rentrée 2027.
