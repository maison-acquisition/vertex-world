/** Référentiel du catalogue, partagé par l'admin et repris de la boutique. */
export const CATEGORIES = [
  { id: "cartables", label: "Cartables" },
  { id: "tabliers", label: "Tabliers" },
  { id: "trousses", label: "Trousses" },
  { id: "lunch-bags", label: "Lunch bags" },
  { id: "jeux-educatifs", label: "Jeux éducatifs" },
] as const;

export const LEVELS = [
  { id: "creche", label: "Crèche" },
  { id: "prescolaire", label: "Préscolaire" },
  { id: "primaire", label: "Primaire" },
  { id: "cem", label: "CEM" },
  { id: "lycee", label: "Lycée" },
] as const;

/** Photo d'un produit : nom de fichier de la boutique, ou envoi de l'admin. */
export function productImage(img: string): string {
  if (img.startsWith("/uploads/") || img.startsWith("http")) return img;
  return `/media/products/${img}.webp`;
}

export const dzd = (n: number) => `${n.toLocaleString("fr-FR")} DA`;
