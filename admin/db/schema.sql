-- =============================================================================
-- Admin VERTEX : schéma Postgres `vertex` (projet Supabase partagé, schéma à part).
--
-- Un texte traduisible est un jsonb de forme
--   { "fr": "...", "ar": "...", "en": "...", "v": { "fr": 3, "ar": 3, "en": 2 } }
-- `v.fr` monte à chaque modification du français ; une traduction enregistrée
-- prend le numéro du français qu'elle traduit. Le site n'affiche l'arabe ou
-- l'anglais que si le texte existe ET que son numéro égale `v.fr` ; sinon il
-- affiche le français (règle du projet, 11/12/2026).
-- =============================================================================

CREATE SCHEMA IF NOT EXISTS vertex;
SET search_path = vertex;

-- --- comptes de l'admin -------------------------------------------------------

CREATE TABLE IF NOT EXISTS users (
  id            serial PRIMARY KEY,
  email         text NOT NULL UNIQUE,
  name          text NOT NULL,
  role          text NOT NULL CHECK (role IN ('gerant', 'redacteur', 'livreur')),
  password_hash text NOT NULL,
  active        boolean NOT NULL DEFAULT true,
  created_at    timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS sessions (
  token_hash text PRIMARY KEY,
  user_id    integer NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at timestamptz NOT NULL
);
CREATE INDEX IF NOT EXISTS sessions_user_id_idx ON sessions (user_id);

-- --- contenu de la vitrine ----------------------------------------------------
-- Une ligne par champ modifiable. `key` reprend le chemin du dictionnaire de la
-- vitrine (ex. « home.hero.title »), ce qui permet au site de superposer
-- l'admin à son dictionnaire sans rien renommer.

CREATE TABLE IF NOT EXISTS content (
  key        text PRIMARY KEY,
  page       text NOT NULL,
  kind       text NOT NULL DEFAULT 'text' CHECK (kind IN ('text', 'long', 'image', 'video', 'url')),
  position   integer NOT NULL DEFAULT 0,
  value      jsonb NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now(),
  updated_by integer REFERENCES users(id) ON DELETE SET NULL
);
CREATE INDEX IF NOT EXISTS content_page_idx ON content (page, position);
-- Deux sites, un seul contenu : vitrine, ou site de vente (clés préfixées « b: »).
ALTER TABLE content ADD COLUMN IF NOT EXISTS site text NOT NULL DEFAULT 'vitrine' CHECK (site IN ('vitrine', 'boutique'));

-- Réglages simples (contacts, réseaux sociaux…), un objet par clé.
CREATE TABLE IF NOT EXISTS settings (
  key        text PRIMARY KEY,
  value      jsonb NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- --- blog ---------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS posts (
  id          serial PRIMARY KEY,
  status      text NOT NULL DEFAULT 'brouillon' CHECK (status IN ('brouillon', 'publie', 'masque')),
  pinned      boolean NOT NULL DEFAULT false,
  publish_at  timestamptz NOT NULL DEFAULT now(),
  body        jsonb NOT NULL,
  media       jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_by  integer REFERENCES users(id) ON DELETE SET NULL,
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS posts_publish_at_idx ON posts (status, publish_at DESC);

-- --- catalogue ----------------------------------------------------------------

CREATE TABLE IF NOT EXISTS products (
  id          serial PRIMARY KEY,
  ref         text NOT NULL UNIQUE,
  slug        text NOT NULL UNIQUE,
  category    text NOT NULL,
  level       text,
  orthopedic  boolean NOT NULL DEFAULT false,
  name        jsonb NOT NULL,
  description jsonb NOT NULL,
  hidden      boolean NOT NULL DEFAULT false,
  position    integer NOT NULL DEFAULT 0,
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS variants (
  id           serial PRIMARY KEY,
  product_id   integer NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  sku          text NOT NULL UNIQUE,
  motif        jsonb NOT NULL,
  price_dzd    integer NOT NULL CHECK (price_dzd >= 0),
  colors       text[] NOT NULL DEFAULT '{}',
  ages         text[] NOT NULL DEFAULT '{}',
  images       text[] NOT NULL DEFAULT '{}',
  -- NULL = stock non suivi ; 0 = rupture.
  stock        integer,
  out_of_stock boolean NOT NULL DEFAULT false,
  position     integer NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS variants_product_id_idx ON variants (product_id, position);

-- --- clients et commandes -----------------------------------------------------

CREATE TABLE IF NOT EXISTS customers (
  id                serial PRIMARY KEY,
  email             text NOT NULL UNIQUE,
  name              text NOT NULL,
  phone             text,
  password_hash     text NOT NULL,
  verified          boolean NOT NULL DEFAULT false,
  verify_code_hash  text,
  verify_expires_at timestamptz,
  verify_sent       integer NOT NULL DEFAULT 0,
  verify_window_at  timestamptz,
  created_at        timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS customer_sessions (
  token_hash  text PRIMARY KEY,
  customer_id integer NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  expires_at  timestamptz NOT NULL
);

CREATE TABLE IF NOT EXISTS promos (
  id         serial PRIMARY KEY,
  code       text NOT NULL UNIQUE,
  kind       text NOT NULL CHECK (kind IN ('pourcent', 'montant')),
  amount     integer NOT NULL CHECK (amount > 0),
  starts_at  timestamptz,
  ends_at    timestamptz,
  active     boolean NOT NULL DEFAULT true,
  uses       integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS orders (
  id           serial PRIMARY KEY,
  number       text NOT NULL UNIQUE,
  customer_id  integer REFERENCES customers(id) ON DELETE SET NULL,
  name         text NOT NULL,
  phone        text NOT NULL,
  email        text,
  wilaya       text NOT NULL,
  commune      text NOT NULL,
  delivery     text NOT NULL CHECK (delivery IN ('domicile', 'stopdesk')),
  address      text,
  note         text,
  status       text NOT NULL DEFAULT 'nouvelle'
               CHECK (status IN ('nouvelle', 'confirmee', 'expediee', 'livree', 'annulee')),
  subtotal_dzd integer NOT NULL,
  discount_dzd integer NOT NULL DEFAULT 0,
  shipping_dzd integer NOT NULL DEFAULT 0,
  total_dzd    integer NOT NULL,
  promo_code   text,
  courier_id   integer REFERENCES users(id) ON DELETE SET NULL,
  created_at   timestamptz NOT NULL DEFAULT now(),
  updated_at   timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS orders_created_at_idx ON orders (created_at DESC);
CREATE INDEX IF NOT EXISTS orders_status_idx ON orders (status);

CREATE TABLE IF NOT EXISTS order_items (
  id         serial PRIMARY KEY,
  order_id   integer NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id integer REFERENCES products(id) ON DELETE SET NULL,
  variant_id integer REFERENCES variants(id) ON DELETE SET NULL,
  label      text NOT NULL,
  sku        text NOT NULL,
  qty        integer NOT NULL CHECK (qty > 0),
  unit_dzd   integer NOT NULL
);
CREATE INDEX IF NOT EXISTS order_items_order_id_idx ON order_items (order_id);

-- Messages du formulaire contact / revendeurs de la vitrine.
CREATE TABLE IF NOT EXISTS messages (
  id         serial PRIMARY KEY,
  kind       text NOT NULL DEFAULT 'contact',
  payload    jsonb NOT NULL,
  read       boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- --- connexions à d'autres plateformes (11/12/2026) ------------------------------
-- Clés d'accès à l'API /api/v1 : seule l'empreinte est gardée, la clé n'est
-- montrée qu'une fois, à la création.
CREATE TABLE IF NOT EXISTS api_keys (
  id           serial PRIMARY KEY,
  name         text NOT NULL,
  prefix       text NOT NULL,
  key_hash     text NOT NULL UNIQUE,
  can_write    boolean NOT NULL DEFAULT false,
  created_by   integer REFERENCES users(id) ON DELETE SET NULL,
  created_at   timestamptz NOT NULL DEFAULT now(),
  last_used_at timestamptz,
  revoked_at   timestamptz
);

-- Adresses prévenues à chaque évènement (nouvelle commande, statut, stock).
CREATE TABLE IF NOT EXISTS webhooks (
  id           serial PRIMARY KEY,
  name         text NOT NULL,
  url          text NOT NULL,
  events       text[] NOT NULL DEFAULT '{}',
  secret       text NOT NULL,
  active       boolean NOT NULL DEFAULT true,
  created_at   timestamptz NOT NULL DEFAULT now(),
  last_status  integer,
  last_at      timestamptz,
  last_error   text
);

-- Distance de livraison : km depuis le dépôt, par wilaya (saisie dans l'admin).
ALTER TABLE orders ADD COLUMN IF NOT EXISTS distance_km integer;

-- --- limite d'essais (13/12/2026) -----------------------------------------------
-- Échecs de connexion / de code, par clé (« admin:email », « client:email »,
-- « verif:id »). Au-delà de la limite, la clé est bloquée 15 minutes.
CREATE TABLE IF NOT EXISTS auth_failures (
  key text NOT NULL,
  at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS auth_failures_key_idx ON auth_failures (key, at);

-- --- publication différée du contenu (13/12/2026) ------------------------------
-- « Enregistrer » écrit un brouillon (draft) ; « Publier » le met en ligne une
-- minute plus tard, le temps de se raviser (Annuler). Seuls les brouillons
-- enregistrés avant l'appui sur Publier partent.
ALTER TABLE content ADD COLUMN IF NOT EXISTS draft jsonb;
ALTER TABLE content ADD COLUMN IF NOT EXISTS draft_at timestamptz;
CREATE TABLE IF NOT EXISTS publications (
  site         text PRIMARY KEY CHECK (site IN ('vitrine', 'boutique')),
  requested_at timestamptz NOT NULL DEFAULT now(),
  publish_at   timestamptz NOT NULL,
  requested_by integer REFERENCES users(id) ON DELETE SET NULL
);

-- --- catégories de produits, modifiables (13/12/2026) ---------------------------
CREATE TABLE IF NOT EXISTS categories (
  id         text PRIMARY KEY,
  name       jsonb NOT NULL,
  position   integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
INSERT INTO categories (id, name, position) VALUES
  ('cartables', '{"fr":"Cartables","en":"Backpacks","ar":"حقائب مدرسية","v":{"fr":1,"en":1,"ar":1}}', 1),
  ('tabliers', '{"fr":"Tabliers","en":"School smocks","ar":"مآزر","v":{"fr":1,"en":1,"ar":1}}', 2),
  ('trousses', '{"fr":"Trousses","en":"Pencil cases","ar":"مقلمات","v":{"fr":1,"en":1,"ar":1}}', 3),
  ('lunch-bags', '{"fr":"Lunch bags","en":"Lunch bags","ar":"حقائب الوجبات","v":{"fr":1,"en":1,"ar":1}}', 4),
  ('jeux-educatifs', '{"fr":"Jeux éducatifs","en":"Educational games","ar":"ألعاب تعليمية","v":{"fr":1,"en":1,"ar":1}}', 5)
ON CONFLICT (id) DO NOTHING;
