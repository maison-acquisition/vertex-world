import { requireUser } from "@/lib/auth";
import { q } from "@/lib/db";
import { EVENTS } from "@/lib/webhooks";
import { Rubrique } from "../Retour";
import { ApiKeys, Webhooks } from "../SettingsViews";

export const metadata = { title: "API admin" };

export default async function Page() {
  await requireUser("api");
  const [keys, hooks] = await Promise.all([
    q<{ id: number; name: string; prefix: string; can_write: boolean; created_at: string; last_used_at: string | null; revoked_at: string | null }>(
      "SELECT id, name, prefix, can_write, created_at, last_used_at, revoked_at FROM api_keys ORDER BY revoked_at NULLS FIRST, created_at DESC",
    ),
    q<{ id: number; name: string; url: string; events: string[]; last_status: number | null; last_at: string | null; last_error: string | null }>(
      "SELECT id, name, url, events, last_status, last_at, last_error FROM webhooks ORDER BY id",
    ),
  ]);
  return (
    <Rubrique titre="API admin" sous="Connexions avec d'autres plateformes : clés API et envois automatiques.">
      <ApiKeys keys={keys} />
      <Webhooks hooks={hooks} events={EVENTS} />
    </Rubrique>
  );
}
