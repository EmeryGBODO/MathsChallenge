# Maths Challenge V2

Application Next.js autonome pour les classes de 4e et Seconde C. 900 questions originales issues des trois livrets (300 par classe, 300 de culture générale communes). Les profils élèves restent distincts.

## Démarrage
Node.js 22 ou supérieur (Node 24 recommandé).

- `npm start` : sert la version statique déjà compilée dans `out/`.
- `npm ci` puis `npm run dev` : développement.
- `npm run build` : reconstruit `out/`, service worker inclus.
- `npm test` : vérifie le contenu, le barème, la répétition, les matchs, la notation et les trois PDF.
- `npm run typecheck` : contrôle TypeScript.

## Nouveautés V2
- Libellés de sauvegarde simplifiés ; les fichiers restent compatibles avec la V1.
- Bilan élève PDF A5 : activité, maîtrise par matière et chapitre, scores récents et priorités.
- Espace organisateur à `/admin/`, accessible aussi depuis Profil et l'accueil initial.
- Création du code PIN local à la première ouverture. Ce code n’est pas une authentification serveur ; les données et la banque de questions existent sur l’appareil.
- Génération de matchs à deux participants : 56 questions au total et 500 points maximum par élève, alternance du premier joueur par rubrique de maths, culture générale commune au buzzer avec droit de réponse et priorité aux questions non utilisées dans les anciens matchs. Si la banque est épuisée, des questions déjà utilisées seront réemployées.
- Sélection manuelle des questions équivalentes en préparation et pendant le match (tour non noté). Le remplacement confirmé conserve le barème et les scores, remet le chronomètre à zéro (durée complète, en pause) et réinitialise le buzzer. Les questions retirées en direct ne peuvent plus être proposées dans ce match. Fiches organisateur PDF A4, notation (correct/incorrect/partiel), chronomètre démarré par l'arbitre et résultats PDF A5. Le score ne dépend pas automatiquement du chronomètre : l'arbitre tranche.
- Historique local des matchs. Les points et le statut sont sauvegardés à chaque action. Reprise au premier tour non noté ; le chronomètre est réinitialisé à la reprise.
- Sauvegarde/récupération des matchs dans les paramètres organisateur, sans inclure le PIN dans le fichier.
- Les rapports PDF sont générés dans le navigateur avec jsPDF et DejaVu Sans (licence dans `public/fonts/`).

## Données et hébergement
Indexer la même origine HTTPS pour garder les données élèves V1 : base IndexedDB `maths-challenge-v1`, object store `app`, clé `state` inchangée. La clé `organizer-v1` est indépendante et ne fait pas partie de la sauvegarde élève. Aucun backend, synchronisation, compte serveur ni collecte des scores distants. Les élèves peuvent transmettre leur bilan PDF à l'organisateur. Effectuer régulièrement les copies de sauvegarde ; un changement d'origine ou un effacement du navigateur peut entraîner la perte des données.

Voir DEPLOIEMENT.md pour déployer. Après la première ouverture connectée, le cache de production inclut les écrans élèves, organisateur et polices PDF. Tester le mode hors connexion et le téléchargement sur les téléphones utilisés. Les équivalences mathématiques peuvent toujours être validées manuellement dans les quiz.
