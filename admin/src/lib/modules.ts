/**
 * Les modules de l'admin, dans l'ordre du menu, rangés en quatre grandes
 * sections (demande du client, 13/12/2026) : Accueil, Boutique, Gestion du site
 * internet, Paramètres. Chaque section est un rectangle avec une flèche, qui
 * s'ouvre sur ses sous-sections.
 * `court` = libellé de la barre du bas sur téléphone.
 */
export type Role = "gerant" | "redacteur" | "livreur";

export const ROLE_LABEL: Record<Role, string> = {
  gerant: "Gérant",
  redacteur: "Rédacteur",
  livreur: "Livreur",
};

export type SectionId = "accueil" | "boutique" | "site" | "parametres";

export const SECTIONS: { id: SectionId; label: string; court: string; href: string }[] = [
  { id: "accueil", label: "Accueil", court: "Accueil", href: "/" },
  { id: "boutique", label: "Boutique", court: "Boutique", href: "/commandes" },
  { id: "site", label: "Gestion du site internet", court: "Site", href: "/contenu/vitrine" },
  { id: "parametres", label: "Paramètres", court: "Réglages", href: "/parametres" },
];

export const MODULES = [
  { id: "accueil", href: "/", label: "Accueil", court: "Accueil", roles: ["gerant", "redacteur"], partie: "accueil" },
  // Boutique : l'activité (commandes, colis, stock, clients, promos).
  { id: "commandes", href: "/commandes", label: "Commandes", court: "Cmd", roles: ["gerant"], partie: "boutique" },
  { id: "livraisons", href: "/livraisons", label: "Livraisons", court: "Colis", roles: ["gerant", "livreur"], partie: "boutique" },
  { id: "produits", href: "/produits", label: "Produits & stock", court: "Produits", roles: ["gerant"], partie: "boutique" },
  { id: "categories", href: "/produits/categories", label: "Catégories", court: "Catégories", roles: ["gerant"], partie: "boutique" },
  { id: "clients", href: "/clients", label: "Clients", court: "Clients", roles: ["gerant"], partie: "boutique" },
  { id: "promotions", href: "/promotions", label: "Promotions", court: "Promos", roles: ["gerant"], partie: "boutique" },
  // Gestion du site internet : le fond des deux sites (textes, photos), le blog, les messages reçus.
  { id: "contenu", href: "/contenu/vitrine", label: "Site vitrine", court: "Vitrine", roles: ["gerant", "redacteur"], partie: "site" },
  { id: "vente", href: "/contenu/boutique", label: "Site de vente", court: "Vente", roles: ["gerant", "redacteur"], partie: "site" },
  { id: "blog", href: "/blog", label: "Blog", court: "Blog", roles: ["gerant", "redacteur"], partie: "site" },
  { id: "messages", href: "/messages", label: "Messages", court: "Messages", roles: ["gerant", "redacteur"], partie: "site" },
  // Paramètres : une information à la fois.
  { id: "parametres", href: "/parametres/coordonnees", label: "Coordonnées et réseaux", court: "Coordonnées", roles: ["gerant"], partie: "parametres" },
  { id: "api", href: "/parametres/api", label: "API admin", court: "API", roles: ["gerant"], partie: "parametres" },
  { id: "utilisateurs", href: "/parametres/utilisateurs", label: "Utilisateurs", court: "Utilisateurs", roles: ["gerant"], partie: "parametres" },
  { id: "compte", href: "/parametres/compte", label: "Mon compte", court: "Compte", roles: ["gerant", "redacteur", "livreur"], partie: "parametres" },
] as const;

export type ModuleId = (typeof MODULES)[number]["id"];

export function modulesOf(role: Role) {
  return MODULES.filter((m) => (m.roles as readonly string[]).includes(role));
}

export function canSee(role: Role, id: ModuleId) {
  return modulesOf(role).some((m) => m.id === id);
}

/** Page d'arrivée après connexion. */
export function homeOf(role: Role) {
  return role === "livreur" ? "/livraisons" : "/";
}
