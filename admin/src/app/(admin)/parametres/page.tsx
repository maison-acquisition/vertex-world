import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { modulesOf } from "@/lib/modules";
import { Icon } from "@/components/Icon";

export const metadata = { title: "Paramètres" };

const AIDE: Record<string, string> = {
  parametres: "Adresse, téléphones, e-mail, horaires et réseaux sociaux affichés sur les deux sites.",
  api: "Clés API et envois automatiques (webhooks) vers d'autres plateformes.",
  utilisateurs: "Ajouter un utilisateur, changer son rôle, suspendre un accès.",
  compte: "Votre nom, votre e-mail de connexion et votre mot de passe.",
};

/** Une rubrique à la fois : un rectangle par rubrique, la flèche ouvre la page de la rubrique. */
export default async function Page() {
  const user = await requireUser();
  const rubriques = modulesOf(user.role).filter((m) => m.partie === "parametres");
  return (
    <>
      <div className="entete">
        <div>
          <h1>Paramètres</h1>
          <p className="sous">Choisissez une rubrique pour la voir et la modifier.</p>
        </div>
      </div>
      <div className="rubriques">
        {rubriques.map((m) => (
          <Link key={m.id} href={m.href} className="rubrique">
            <Icon name={m.id} />
            <span><strong>{m.label}</strong><span>{AIDE[m.id]}</span></span>
            <span className="fleche" aria-hidden="true">›</span>
          </Link>
        ))}
      </div>
    </>
  );
}
