import Link from "next/link";
import { Icon } from "@/components/Icon";

/** En-tête d'une rubrique des paramètres, avec le retour à la liste. */
export function Rubrique({ titre, sous, children }: { titre: string; sous: string; children: React.ReactNode }) {
  return (
    <>
      <Link href="/parametres" className="retour-lien"><Icon name="retour" size={16} /> Paramètres</Link>
      <div className="entete">
        <div>
          <h1>{titre}</h1>
          <p className="sous">{sous}</p>
        </div>
      </div>
      <div className="pile">{children}</div>
    </>
  );
}
