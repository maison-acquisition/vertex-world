/**
 * La politique de commande, partagée par le tunnel (client) et le proxy
 * `/api/commande` (serveur) — une seule règle, appliquée aux deux bouts.
 *
 * Décision du client (04/09/2026) : **commander exige un compte vérifié**,
 * pour couper court aux fausses commandes. L'e-mail est vérifié par code ;
 * le téléphone le sera par SMS dès qu'un fournisseur couvrant l'Algérie
 * sera choisi — d'ici là, la bascule ci-dessous reste à `false`, sinon plus
 * personne ne pourrait commander.
 */

/** À passer à `true` le jour où la vérification par SMS est en service. */
export const PHONE_VERIFICATION_REQUIRED = false;

export type CompteStatut = {
  email?: string;
  name?: string;
  phone?: string;
  email_verifie?: boolean;
  telephone_verifie?: boolean;
};

export type OrderBlock = "compte" | "email" | "telephone" | null;

/** Pourquoi ce visiteur ne peut pas commander — `null` s'il le peut. */
export function orderBlock(compte: CompteStatut | null | undefined): OrderBlock {
  if (!compte) return "compte";
  if (!compte.email_verifie) return "email";
  if (PHONE_VERIFICATION_REQUIRED && !compte.telephone_verifie) return "telephone";
  return null;
}
