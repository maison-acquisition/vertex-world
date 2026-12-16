-- =============================================================================
-- Admin VERTEX : schéma MariaDB (base `vertex`). Passage depuis PostgreSQL le
-- 16/12/2026 : le serveur du client n'accepte que MariaDB. Testé sur MariaDB
-- 10.6 et plus récent (aucune fonction propre aux versions récentes).
--
-- Un texte traduisible est un JSON de forme
--   { "fr": "...", "ar": "...", "en": "...", "v": { "fr": 3, "ar": 3, "en": 2 } }
-- `v.fr` monte à chaque modification du français ; une traduction enregistrée
-- prend le numéro du français qu'elle traduit. Le site n'affiche l'arabe ou
-- l'anglais que si le texte existe ET que son numéro égale `v.fr` ; sinon il
-- affiche le français.
--
-- Dates : DATETIME(3) en heure universelle (la connexion règle time_zone sur
-- +00:00). Listes (couleurs, âges, photos, évènements) : tableaux JSON.
-- =============================================================================

SET NAMES utf8mb4;

-- --- comptes de l'admin -------------------------------------------------------

CREATE TABLE IF NOT EXISTS users (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  email         VARCHAR(191) NOT NULL UNIQUE,
  name          VARCHAR(191) NOT NULL,
  role          VARCHAR(20) NOT NULL CHECK (role IN ('gerant', 'redacteur', 'livreur')),
  password_hash VARCHAR(255) NOT NULL,
  active        BOOLEAN NOT NULL DEFAULT TRUE,
  created_at    DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS sessions (
  token_hash CHAR(64) NOT NULL PRIMARY KEY,
  user_id    INT NOT NULL,
  expires_at DATETIME(3) NOT NULL,
  KEY sessions_user_id_idx (user_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --- contenu des deux sites ---------------------------------------------------
-- Une ligne par champ modifiable. `key` reprend le chemin du dictionnaire du
-- site (ex. « home.hero.title » ; clés du site de vente préfixées « b: »).
-- « Enregistrer » écrit un brouillon (draft) ; « Publier » le met en ligne une
-- minute plus tard (table publications).

CREATE TABLE IF NOT EXISTS content (
  `key`      VARCHAR(191) COLLATE utf8mb4_bin NOT NULL PRIMARY KEY,
  site       VARCHAR(20) NOT NULL DEFAULT 'vitrine' CHECK (site IN ('vitrine', 'boutique')),
  page       VARCHAR(100) NOT NULL,
  kind       VARCHAR(10) NOT NULL DEFAULT 'text' CHECK (kind IN ('text', 'long', 'image', 'video', 'url')),
  position   INT NOT NULL DEFAULT 0,
  value      LONGTEXT NOT NULL CHECK (JSON_VALID(value)),
  draft      LONGTEXT NULL CHECK (draft IS NULL OR JSON_VALID(draft)),
  draft_at   DATETIME(3) NULL,
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_by INT NULL,
  KEY content_page_idx (page, position),
  FOREIGN KEY (updated_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Réglages simples (coordonnées, réseaux, livraison…), un objet par clé.
CREATE TABLE IF NOT EXISTS settings (
  `key`      VARCHAR(191) COLLATE utf8mb4_bin NOT NULL PRIMARY KEY,
  value      LONGTEXT NOT NULL CHECK (JSON_VALID(value)),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS publications (
  site         VARCHAR(20) NOT NULL PRIMARY KEY CHECK (site IN ('vitrine', 'boutique')),
  requested_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  publish_at   DATETIME(3) NOT NULL,
  requested_by INT NULL,
  FOREIGN KEY (requested_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --- blog ---------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS posts (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  status     VARCHAR(20) NOT NULL DEFAULT 'brouillon' CHECK (status IN ('brouillon', 'publie', 'masque')),
  pinned     BOOLEAN NOT NULL DEFAULT FALSE,
  publish_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  body       LONGTEXT NOT NULL CHECK (JSON_VALID(body)),
  media      LONGTEXT NOT NULL DEFAULT '[]' CHECK (JSON_VALID(media)),
  created_by INT NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  KEY posts_publish_at_idx (status, publish_at),
  FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --- catalogue ----------------------------------------------------------------

CREATE TABLE IF NOT EXISTS categories (
  id         VARCHAR(100) COLLATE utf8mb4_bin NOT NULL PRIMARY KEY,
  name       LONGTEXT NOT NULL CHECK (JSON_VALID(name)),
  position   INT NOT NULL DEFAULT 0,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS products (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  ref         VARCHAR(100) NOT NULL UNIQUE,
  slug        VARCHAR(191) NOT NULL UNIQUE,
  category    VARCHAR(100) NOT NULL,
  level       VARCHAR(100) NULL,
  orthopedic  BOOLEAN NOT NULL DEFAULT FALSE,
  name        LONGTEXT NOT NULL CHECK (JSON_VALID(name)),
  description LONGTEXT NOT NULL CHECK (JSON_VALID(description)),
  hidden      BOOLEAN NOT NULL DEFAULT FALSE,
  position    INT NOT NULL DEFAULT 0,
  created_at  DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at  DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS variants (
  id           INT AUTO_INCREMENT PRIMARY KEY,
  product_id   INT NOT NULL,
  sku          VARCHAR(100) NOT NULL UNIQUE,
  motif        LONGTEXT NOT NULL CHECK (JSON_VALID(motif)),
  price_dzd    INT NOT NULL CHECK (price_dzd >= 0),
  colors       LONGTEXT NOT NULL DEFAULT '[]' CHECK (JSON_VALID(colors)),
  ages         LONGTEXT NOT NULL DEFAULT '[]' CHECK (JSON_VALID(ages)),
  images       LONGTEXT NOT NULL DEFAULT '[]' CHECK (JSON_VALID(images)),
  -- NULL = stock non suivi ; 0 = rupture.
  stock        INT NULL,
  out_of_stock BOOLEAN NOT NULL DEFAULT FALSE,
  position     INT NOT NULL DEFAULT 0,
  KEY variants_product_id_idx (product_id, position),
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --- clients et commandes -----------------------------------------------------

CREATE TABLE IF NOT EXISTS customers (
  id                INT AUTO_INCREMENT PRIMARY KEY,
  email             VARCHAR(191) NOT NULL UNIQUE,
  name              VARCHAR(191) NOT NULL,
  phone             VARCHAR(50) NULL,
  password_hash     VARCHAR(255) NOT NULL,
  verified          BOOLEAN NOT NULL DEFAULT FALSE,
  verify_code_hash  VARCHAR(255) NULL,
  verify_expires_at DATETIME(3) NULL,
  verify_sent       INT NOT NULL DEFAULT 0,
  verify_window_at  DATETIME(3) NULL,
  created_at        DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS customer_sessions (
  token_hash  CHAR(64) NOT NULL PRIMARY KEY,
  customer_id INT NOT NULL,
  expires_at  DATETIME(3) NOT NULL,
  FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS promos (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  code       VARCHAR(100) NOT NULL UNIQUE,
  kind       VARCHAR(20) NOT NULL CHECK (kind IN ('pourcent', 'montant')),
  amount     INT NOT NULL CHECK (amount > 0),
  starts_at  DATETIME(3) NULL,
  ends_at    DATETIME(3) NULL,
  active     BOOLEAN NOT NULL DEFAULT TRUE,
  uses       INT NOT NULL DEFAULT 0,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS orders (
  id           INT AUTO_INCREMENT PRIMARY KEY,
  number       VARCHAR(30) NOT NULL UNIQUE,
  customer_id  INT NULL,
  name         VARCHAR(191) NOT NULL,
  phone        VARCHAR(50) NOT NULL,
  email        VARCHAR(191) NULL,
  wilaya       VARCHAR(100) NOT NULL,
  commune      VARCHAR(100) NOT NULL,
  delivery     VARCHAR(20) NOT NULL CHECK (delivery IN ('domicile', 'stopdesk')),
  address      TEXT NULL,
  note         TEXT NULL,
  status       VARCHAR(20) NOT NULL DEFAULT 'nouvelle'
               CHECK (status IN ('nouvelle', 'confirmee', 'expediee', 'livree', 'annulee')),
  subtotal_dzd INT NOT NULL,
  discount_dzd INT NOT NULL DEFAULT 0,
  shipping_dzd INT NOT NULL DEFAULT 0,
  total_dzd    INT NOT NULL,
  promo_code   VARCHAR(100) NULL,
  courier_id   INT NULL,
  -- Distance de livraison : km depuis le dépôt, par wilaya (saisie dans l'admin).
  distance_km  INT NULL,
  created_at   DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at   DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  KEY orders_created_at_idx (created_at),
  KEY orders_status_idx (status),
  FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE SET NULL,
  FOREIGN KEY (courier_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS order_items (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  order_id   INT NOT NULL,
  product_id INT NULL,
  variant_id INT NULL,
  label      VARCHAR(255) NOT NULL,
  sku        VARCHAR(100) NOT NULL,
  qty        INT NOT NULL CHECK (qty > 0),
  unit_dzd   INT NOT NULL,
  KEY order_items_order_id_idx (order_id),
  FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE SET NULL,
  FOREIGN KEY (variant_id) REFERENCES variants(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Messages du formulaire contact / revendeurs de la vitrine.
CREATE TABLE IF NOT EXISTS messages (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  kind       VARCHAR(20) NOT NULL DEFAULT 'contact',
  payload    LONGTEXT NOT NULL CHECK (JSON_VALID(payload)),
  `read`     BOOLEAN NOT NULL DEFAULT FALSE,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --- connexions à d'autres plateformes ----------------------------------------
-- Clés d'accès à l'API /api/v1 : seule l'empreinte est gardée.
CREATE TABLE IF NOT EXISTS api_keys (
  id           INT AUTO_INCREMENT PRIMARY KEY,
  name         VARCHAR(191) NOT NULL,
  prefix       VARCHAR(20) NOT NULL,
  key_hash     CHAR(64) NOT NULL UNIQUE,
  can_write    BOOLEAN NOT NULL DEFAULT FALSE,
  created_by   INT NULL,
  created_at   DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  last_used_at DATETIME(3) NULL,
  revoked_at   DATETIME(3) NULL,
  FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Adresses prévenues à chaque évènement (nouvelle commande, statut, stock).
CREATE TABLE IF NOT EXISTS webhooks (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  name        VARCHAR(191) NOT NULL,
  url         TEXT NOT NULL,
  events      LONGTEXT NOT NULL DEFAULT '[]' CHECK (JSON_VALID(events)),
  secret      VARCHAR(255) NOT NULL,
  active      BOOLEAN NOT NULL DEFAULT TRUE,
  created_at  DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  last_status INT NULL,
  last_at     DATETIME(3) NULL,
  last_error  TEXT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --- limite d'essais ------------------------------------------------------------
-- Échecs de connexion / de code, par clé (« admin:email », « client:email »,
-- « verif:id »). Au-delà de la limite, la clé est bloquée 15 minutes.
CREATE TABLE IF NOT EXISTS auth_failures (
  id    BIGINT AUTO_INCREMENT PRIMARY KEY,
  `key` VARCHAR(191) NOT NULL,
  at    DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  KEY auth_failures_key_idx (`key`, at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --- catégories de départ -------------------------------------------------------
INSERT IGNORE INTO categories (id, name, position) VALUES
  ('cartables', '{"fr":"Cartables","en":"Backpacks","ar":"حقائب مدرسية","v":{"fr":1,"en":1,"ar":1}}', 1),
  ('tabliers', '{"fr":"Tabliers","en":"School smocks","ar":"مآزر","v":{"fr":1,"en":1,"ar":1}}', 2),
  ('trousses', '{"fr":"Trousses","en":"Pencil cases","ar":"مقلمات","v":{"fr":1,"en":1,"ar":1}}', 3),
  ('lunch-bags', '{"fr":"Lunch bags","en":"Lunch bags","ar":"حقائب الوجبات","v":{"fr":1,"en":1,"ar":1}}', 4),
  ('jeux-educatifs', '{"fr":"Jeux éducatifs","en":"Educational games","ar":"ألعاب تعليمية","v":{"fr":1,"en":1,"ar":1}}', 5);
