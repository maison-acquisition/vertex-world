import { requireUser } from "@/lib/auth";
import { ROLE_LABEL } from "@/lib/modules";
import { MyAccount } from "../CompteViews";
import { Rubrique } from "../Retour";

export const metadata = { title: "Mon compte" };

export default async function Page() {
  const me = await requireUser("compte");
  return (
    <Rubrique titre="Mon compte" sous={`Connecté en tant que ${ROLE_LABEL[me.role].toLowerCase()}.`}>
      <MyAccount name={me.name} email={me.email} />
    </Rubrique>
  );
}
