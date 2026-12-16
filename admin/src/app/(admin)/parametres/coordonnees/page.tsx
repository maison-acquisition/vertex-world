import { requireUser } from "@/lib/auth";
import { q } from "@/lib/db";
import type { Coordonnees, Reseau } from "../actions";
import { Rubrique } from "../Retour";
import { ContactForm } from "../SettingsViews";

export const metadata = { title: "Coordonnées et réseaux" };

export default async function Page() {
  await requireUser("parametres");
  const sets = await q<{ key: string; value: unknown }>("SELECT `key`, value FROM settings WHERE `key` IN ('coordonnees', 'reseaux')");
  const get = (k: string) => sets.find((s) => s.key === k)?.value;
  const coord = (get("coordonnees") ?? {}) as Partial<Coordonnees>;
  const contact: Coordonnees = {
    email: coord.email ?? "",
    phones: coord.phones ?? [],
    mapsUrl: coord.mapsUrl ?? "",
    address: { street: "", locality: "", region: "", postalCode: "", country: "DZ", countryName: "Algérie", ...(coord.address ?? {}) },
    hours: coord.hours ?? { open: "", closed: [] },
  };
  return (
    <Rubrique titre="Coordonnées et réseaux" sous="Repris par la vitrine et la boutique : pied de page, page contact, fiche Google.">
      <ContactForm initial={contact} initialNets={(get("reseaux") ?? []) as Reseau[]} />
    </Rubrique>
  );
}
