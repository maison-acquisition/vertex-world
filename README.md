# VERTEX — vitrine, boutique et administration

Trois applications qui fonctionnent ensemble :

| Dossier     | Rôle                                                                 | Port conseillé |
|-------------|----------------------------------------------------------------------|----------------|
| `admin/`    | Administration : catalogue, stock, commandes, clients, textes, blog. Seule application reliée à la base de données. | 3200 |
| `vitrine/`  | Site de la marque (fr / ar / en). Lit ses contenus dans l'admin.      | 3101 |
| `boutique/` | Site de vente Algérie (fr / ar / en). Lit le catalogue et passe les commandes par l'admin. | 3102 |

## Technologies

- **Langage : TypeScript / JavaScript**, avec le framework **Next.js 16** (React 19).
  Il n'y a **pas de PHP** : les trois sites tournent avec **Node.js**.
- **Base de données : MariaDB** (10.6 ou plus, testé en 10.11), dans une base `vertex`
  à part, avec son propre utilisateur. Elle est indépendante des autres bases du serveur.
  Seule l'administration s'y connecte.

## Prérequis du serveur

- Node.js 20 ou plus (testé en 24) et npm
- MariaDB 10.6 ou plus
- Un serveur web en frontal (nginx conseillé) pour le HTTPS et les noms de domaine
- Un gestionnaire de processus pour garder les sites allumés (pm2 ou systemd)

## Installation

Pour chaque dossier (`admin`, `vitrine`, `boutique`) :

```bash
cd admin            # puis vitrine, puis boutique
cp .env.example .env.local   # et remplir les valeurs
npm ci
npm run build
npm run start -- -p 3200     # 3101 pour la vitrine, 3102 pour la boutique
```

Base de données, une seule fois. Créer la base et son utilisateur (avec un compte
administrateur MariaDB) :

```sql
CREATE DATABASE vertex CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'vertex'@'localhost' IDENTIFIED BY 'MOT_DE_PASSE';
GRANT ALL PRIVILEGES ON vertex.* TO 'vertex'@'localhost';
```

Puis, depuis `admin/` :

```bash
npm run db:schema                                          # crée les tables de la base `vertex`
node scripts/admin-user.mjs <email> <mot-de-passe> "<Nom>" gerant   # premier compte gérant
```

Le contenu actuel (catalogue, textes, photos) est fourni à part, sous forme d'une
sauvegarde de la base à importer avec `mariadb vertex < sauvegarde.sql`.

## Photos ajoutées depuis l'admin

Sur un serveur classique, l'admin enregistre les photos dans `admin/public/uploads/`.
Next.js ne sert pas les fichiers ajoutés après la construction : il faut les faire
servir par nginx, par exemple :

```nginx
location /uploads/ {
    alias /chemin/vers/admin/public/uploads/;
    expires 30d;
}
```

Ce dossier est à sauvegarder avec la base.

## Exemple nginx (un domaine par application)

```nginx
server {
    server_name admin.vertex-world.com;
    location / { proxy_pass http://127.0.0.1:3200; proxy_set_header Host $host; proxy_set_header X-Forwarded-For $remote_addr; proxy_set_header X-Forwarded-Proto $scheme; }
}
# idem pour vertex-world.com → 3101 et vertexworld.online → 3102
```
