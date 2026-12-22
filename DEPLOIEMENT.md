# Déploiement autonome — Maths Challenge V1

Le code source correspond à la V1 publiée (commit bb4a0b8fd89e7abd806ab98de6a01e89a8a9d9e1).
Le dossier `out/` contient la version compilée de cette même V1, extraite de l'archive de production. La configuration d'hébergement spécifique à ChatGPT Sites a été retirée de la copie.

## 1. Tester immédiatement

Prérequis : Node.js 22 ou plus récent.

Ouvrir un terminal dans le dossier `maths-challenge` et exécuter :

```bash
npm start
```

Ouvrir http://localhost:3000. Cette commande utilise le dossier `out/` déjà fourni, sans installation de dépendances.

## 2. Développer et reconstruire

```bash
npm ci
npm run dev
```

Ouvrir http://localhost:3000.

Pour produire une nouvelle version, arrêter le serveur de développement, puis lancer :

```bash
npm run build
npm start
```

Le dossier `out/` est régénéré avec son service worker.

## 3. Hébergement statique (recommandé)

Copier **le contenu** de `out/` à la racine du dossier web du domaine ou sous-domaine choisi. Aucun serveur Node, API, base de données distante ni variable d'environnement n'est nécessaire pour cet hébergement.

Exemple de bloc Nginx, à adapter au domaine et au chemin des fichiers :

```nginx
server {
    listen 80;
    server_name maths.example.com;
    root /var/www/maths-challenge;
    index index.html;

    location / {
        try_files $uri $uri/ =404;
    }

    location = /sw.js {
        add_header Cache-Control "no-cache";
        try_files $uri =404;
    }

    location ~* ^/_next/static/ {
        expires 1y;
        add_header Cache-Control "public, immutable";
    }
}
```

Configurer ensuite HTTPS (certificat TLS valide et redirection HTTP vers HTTPS). HTTPS est requis pour le service worker hors localhost. Héberger à la racine d'un domaine/sous-domaine : le code actuel utilise des chemins absolus et n'est pas configuré pour un sous-chemin tel que /maths/.

## 4. Contenu et sauvegarde

- `app/` : interface responsive Next.js.
- `data/questions.json` : les 900 questions avec réponses et astuces.
- `data/chapters.json` : chapitres des trois banques.
- `lib/model.ts` : règles de révision, barème et correction.
- `lib/db.ts` : stockage IndexedDB.
- `public/` : ressources et manifeste PWA.
- `scripts/` : serveur statique et génération du cache hors ligne.
- `tests/` : tests métier.
- `out/` : version statique compilée, prête à publier.

Les données de progression sont conservées par navigateur et par origine (domaine, protocole et port). En changeant de domaine ou d'appareil, exporter les sauvegardes JSON depuis l'ancien site puis les importer sur le nouveau.

Le fonctionnement hors ligne dépend de la première ouverture réussie sous HTTPS et de la mise en cache des ressources. Tester l'installation et le mode hors ligne sur les téléphones des élèves. Le score des réponses équivalentes non reconnues automatiquement peut être validé manuellement.
