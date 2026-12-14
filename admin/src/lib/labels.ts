/** Transforme une clé technique (« home.heroTitle ») en libellé lisible. */
const MOTS: Record<string, string> = {
  hero: "bannière", title: "titre", body: "texte", lead: "chapô", label: "étiquette", cta: "bouton",
  description: "description", subtitle: "sous-titre", intro: "introduction", items: "élément",
  text: "texte", name: "nom", button: "bouton", caption: "légende", eyebrow: "surtitre", quote: "citation",
  heading: "titre", values: "valeur", steps: "étape", stats: "chiffre", value: "valeur", note: "note",
  placeholder: "exemple dans le champ", error: "message d'erreur", success: "message de confirmation",
  shop: "boutique", media: "média", alt: "texte alternatif", tagline: "accroche", list: "liste",
};

/** Les clés du site de vente portent le préfixe « b: » : il ne s'affiche jamais. */
const bare = (key: string) => key.replace(/^b:/, "");

export function humanize(key: string): string {
  const parts = bare(key).split(".").slice(1);
  return parts
    .map((p) => (/^\d+$/.test(p) ? `n°${Number(p) + 1}` : p.replace(/([a-z])([A-Z])/g, "$1 $2").toLowerCase().split(/[\s-]+/).map((w) => MOTS[w] ?? w).join(" ")))
    .join(" › ")
    .replace(/^./, (c) => c.toUpperCase());
}

export function sectionOf(key: string): string {
  const parts = bare(key).split(".");
  if (parts[0] === "media") return "Photos et vidéos";
  // Un champ isolé (« marque.title ») appartient au haut de la page ; un groupe
  // (« marque.timeline.0.year ») forme sa propre section.
  if (parts.length <= 2) return "Haut de page";
  return humanize("x." + parts[1]);
}
