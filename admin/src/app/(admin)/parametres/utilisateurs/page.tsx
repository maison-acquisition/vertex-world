import { requireUser } from "@/lib/auth";
import { q } from "@/lib/db";
import type { Role } from "@/lib/modules";
import { NewUser, UserList } from "../CompteViews";
import { Rubrique } from "../Retour";

export const metadata = { title: "Utilisateurs" };

export default async function Page() {
  const me = await requireUser("utilisateurs");
  const users = await q<{ id: number; name: string; email: string; role: Role; active: boolean; created_at: string }>(
    "SELECT id, name, email, role, active, created_at FROM users ORDER BY active DESC, role, name",
  );
  return (
    <Rubrique titre="Utilisateurs" sous="Qui peut se connecter à l'admin, et ce que chacun voit.">
      <NewUser />
      <UserList users={users} me={me.id} />
    </Rubrique>
  );
}
