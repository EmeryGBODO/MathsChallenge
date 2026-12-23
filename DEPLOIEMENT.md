# Déploiement autonome — Maths Challenge V2

La V2 conserve les données locales et les sauvegardes de la V1. Elle ajoute la génération locale de PDF et l'espace organisateur. Aucun service externe n'est requis pour le fonctionnement normal.

## Tester la version compilée

Prérequis : Node.js 22+ (24 recommandé). Dans le dossier maths-challenge :

```bash
npm start
```

Ouvrir http://localhost:3000. L'organisateur se connecte à http://localhost:3000/admin/. Le code à 4–8 chiffres est créé lors de la première ouverture. Ce PIN local protège seulement contre les accès accidentels.

## Reconstruire

```bash
npm ci
npm run dev
```

Pour la production, arrêter le serveur de développement, puis :

```bash
npm run build
npm start
```

Le dossier `out/` contient l'export Next.js statique et son service worker. Pour héberger, copier son **contenu** à la racine du domaine (les chemins sont absolus), sans conserver les anciens fichiers obsolètes. Les élèves peuvent continuer à utiliser leur ancienne progression si le domaine, protocole et port restent identiques.

## Nginx ou Apache

Exemple de bloc Nginx (adapter le nom et le chemin, puis configurer HTTPS) :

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

    location ^~ /_next/static/ {
        expires 1y;
        add_header Cache-Control "public, immutable";
    }
}
```

La racine et /admin/ doivent toutes deux servir leur index.html. Sur un hébergeur statique, utiliser `npm run build` comme commande et `out` comme dossier publié. HTTPS est nécessaire pour le service worker et le code PIN (Web Crypto) en production. Aucune variable d'environnement n'est nécessaire.

## Mise à jour V1 → V2

1. Sur l'ancien site, enregistrer une copie des progrès des élèves.
2. Publier le contenu de `out/` de la V2 sur la même origine.
3. Actualiser l'application en ligne (au besoin la fermer et la rouvrir pour mettre à jour le service worker).
4. Vérifier les compteurs de progression, télécharger un bilan et ouvrir /admin/.
5. Tester un match et l'installation hors ligne sur les téléphones.

Ne pas effacer IndexedDB pour mettre à jour. Les matchs sont indépendants des profils élèves. En cas de changement d'origine, récupérer les deux sauvegardes sur le nouveau site. Une véritable authentification sécurisée ou une remontée automatique des progrès vers l’organisateur nécessiterait un backend.
