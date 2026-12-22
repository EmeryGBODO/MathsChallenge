# Maths Challenge

Application locale de révision destinée aux classes de 4e et seconde C. Les trois livrets constituent la banque de 900 questions. Deux profils distincts utilisent chacun leurs 300 questions de maths et les 300 questions communes de culture générale.

## Développement
Node.js 22+ ; npm install ; npm run dev.

## Version de production
`npm run build` produit le dossier statique `out/`, service worker inclus. `npm start` permet de tester cette version. Déployer le contenu du dossier out via HTTPS (ou localhost pour le développement).

## Tests
`npm test` vérifie la banque, le barème, la comparaison et la répétition. `npm run typecheck` contrôle le typage.

## Données
IndexedDB : base maths-challenge-v1, object store app. Les profils sont indépendants, sans compte serveur, sans synchronisation entre appareils. Export/import dans Profil. Le service worker précache les ressources de production pour l'utilisation hors connexion après une première ouverture réussie. Le navigateur peut effacer les données ; une sauvegarde JSON régulière est recommandée.

Les réponses sont comparées textuellement et numériquement lorsque la notation est simple. Une réponse équivalente peut être auto-validée après affichage du corrigé. Pas de correction symbolique universelle.
