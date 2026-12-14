/** Les deux sites dont l'admin gère le fond (textes, photos). */
export type Site = "vitrine" | "boutique";
export const isSite = (s: string): s is Site => s === "vitrine" || s === "boutique";

type PageDef = Record<string, { label: string; aide: string }>;

/** Libellés lisibles des pages de la vitrine (clé = premier segment du contenu). */
export const PAGES: PageDef = {
  home: { label: "Accueil", aide: "La page d'arrivée : bannière vidéo, marque, univers, qualité, boutique." },
  marque: { label: "La marque", aide: "L'histoire de VERTEX et du groupe." },
  univers: { label: "Univers produits", aide: "Les familles de produits et les gammes." },
  qualite: { label: "Qualité", aide: "Sécurité enfant, contrôle, normes." },
  international: { label: "International", aide: "Pays, filiales, présence dans le monde." },
  revendeurs: { label: "Revendeurs", aide: "La page pour devenir revendeur et son formulaire." },
  contact: { label: "Contact", aide: "Textes de la page contact (les coordonnées sont dans Paramètres)." },
  actualites: { label: "Page Blog", aide: "Titre et textes de la page Blog (les articles se publient dans le module Blog)." },
  nav: { label: "Menu", aide: "Les intitulés du menu." },
  footer: { label: "Pied de page", aide: "Les textes du bas de chaque page." },
  common: { label: "Textes communs", aide: "Boutons et messages repris sur plusieurs pages." },
  meta: { label: "Référencement Google", aide: "Titre et description de chaque page dans les résultats Google." },
};

/** Libellés des pages du site de vente. Les fiches produits, elles, se gèrent dans « Produits & stock ». */
export const BOUTIQUE_PAGES: PageDef = {
  home: { label: "Accueil", aide: "Bannière (photos et slogan) et titres des rubriques de la page d'arrivée." },
  banner: { label: "Bannière", aide: "Les textes posés sur les photos de la bannière." },
  catalogue: { label: "Catalogue", aide: "Titres, tri et messages de la liste des produits." },
  filters: { label: "Filtres", aide: "Les intitulés des filtres du catalogue." },
  levels: { label: "Niveaux scolaires", aide: "Le nom de chaque niveau (crèche, primaire, CEM…)." },
  levelHints: { label: "Âges des niveaux", aide: "La précision d'âge sous chaque niveau." },
  product: { label: "Fiche produit", aide: "Les textes autour de chaque produit (boutons, stock, livraison). Le nom, la description et les photos d'un produit se changent dans « Produits & stock »." },
  cart: { label: "Panier", aide: "Les textes du panier." },
  checkout: { label: "Commande", aide: "Le formulaire de commande : champs, livraison, paiement à la livraison, confirmation." },
  account: { label: "Compte client", aide: "Inscription, connexion, vérification, historique des commandes." },
  contact: { label: "Contact", aide: "Textes de la page contact de la boutique." },
  legal: { label: "Pages légales", aide: "Titres des conditions générales et des mentions légales." },
  nav: { label: "Menu", aide: "Les intitulés du menu et de l'en-tête." },
  footer: { label: "Pied de page", aide: "Les textes du bas de chaque page." },
  meta: { label: "Référencement Google", aide: "Titre et description de la boutique dans les résultats Google." },
};

export const SITES: Record<Site, { label: string; aide: string; pages: PageDef }> = {
  vitrine: { label: "Site vitrine", aide: "Textes, photos et vidéo de chaque page de vertex-world. Le design ne bouge pas : seul le fond change.", pages: PAGES },
  boutique: { label: "Site de vente", aide: "Textes et photos de la boutique en ligne. Les produits (nom, prix, photos, stock) se gèrent dans « Produits & stock » : ils sont les mêmes partout.", pages: BOUTIQUE_PAGES },
};

export const PAGE_ORDER = Object.keys(PAGES);
