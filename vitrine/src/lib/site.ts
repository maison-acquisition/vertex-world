/**
 * Données factuelles de l'entreprise.
 * Source : vertex-world.com, fiche Google Maps « AL-Aseel (VERTEX) » et pages À propos.
 * Un seul endroit à corriger si le client met à jour une coordonnée.
 */

export const company = {
  brand: "VERTEX",
  legalName: "AL-ASEEL",
  group: "Al-Aseel Group",
  industrialArm: "Al-Fares Industries",
  founded: 1991,
  industrialSince: 2004,
  founder: "Arafat Obeid",
  countries: 63,
  branches: 8,

  address: {
    street: "Lot N°4, Hai Aissa Bouraada",
    locality: "Ouled Hedadj",
    postalCode: "35052",
    region: "Boumerdès",
    country: "DZ",
    countryName: "Algérie",
  },

  /** Coordonnées de la fiche Google Maps « AL-Aseel (VERTEX) », Ouled Hedadj
   *  (plus code M8WH+CJQ) — lien fourni par le client le 04/09/2026. */
  geo: { lat: 36.6960887, lng: 3.3291044 },
  /** La fiche Google Maps elle-même (lien de partage du client). */
  mapsUrl: "https://maps.app.goo.gl/CxmAUf3kfYwi78d59",

  // Le seul numéro affiché par la fiche Google « AL-Aseel (VERTEX) » ; les
  // deux autres étaient des numéros de remplissage (retirés le 20/10/2026).
  phones: ["+213775408638"],
  email: "contact@vertex-world.com",

  hours: {
    open: "Su,Mo,Tu,We,Th 08:30-16:30",
    closed: ["Fr", "Sa"],
  },

  socials: [
    { name: "Instagram", handle: "@vertex.world", url: "https://www.instagram.com/vertex.world/" },
    { name: "Facebook", handle: "Vertex WORLD", url: "https://www.facebook.com/p/Vertex-WORLD-100090715204787/" },
    { name: "TikTok", handle: "@vertex.world", url: "https://www.tiktok.com/@vertex.world" },
    { name: "LinkedIn", handle: "Vertex World", url: "https://www.linkedin.com/company/vertex-algeria" },
    { name: "YouTube", handle: "Vertex World", url: "https://www.youtube.com/@vertexworld" },
  ],
} as const;

/** Un numéro lisible à l'écran à partir du format E.164. */
export function formatPhone(e164: string): string {
  const digits = e164.replace(/[^\d+]/g, "");
  const m = digits.match(/^\+213(\d{3})(\d{2})(\d{2})(\d{2})$/);
  return m ? `+213 ${m[1]} ${m[2]} ${m[3]} ${m[4]}` : e164;
}

type Social = { name: string; handle: string; url: string };
export type Company = Omit<typeof company, "phones" | "email" | "address" | "mapsUrl" | "socials"> & {
  phones: readonly string[];
  email: string;
  address: { street: string; locality: string; postalCode: string; region: string; country: string; countryName: string };
  mapsUrl: string;
  socials: readonly Social[];
};

/**
 * Les coordonnées affichées : celles du code, remplacées par celles saisies
 * dans l'admin (Paramètres) quand l'admin répond.
 */
export async function getCompany(): Promise<Company> {
  const { getAdminContent } = await import("./admin");
  const s = (await getAdminContent())?.settings as
    | { coordonnees?: Partial<Company>; reseaux?: Social[] }
    | undefined;
  if (!s) return company;
  const c = s.coordonnees ?? {};
  return {
    ...company,
    phones: c.phones?.length ? c.phones : company.phones,
    email: c.email || company.email,
    address: { ...company.address, ...(c.address ?? {}) },
    mapsUrl: c.mapsUrl || company.mapsUrl,
    socials: s.reseaux?.length ? s.reseaux : company.socials,
  };
}
