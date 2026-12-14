import { requireUser } from "@/lib/auth";
import { one } from "@/lib/db";
import { modulesOf, ROLE_LABEL, SECTIONS } from "@/lib/modules";
import { Nav } from "@/components/Nav";
import { Icon } from "@/components/Icon";
import { logout } from "../actions-auth";

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const items = modulesOf(user.role).map(({ id, href, label, court, partie }) => ({ id, href, label, court, partie }));
  const c = await one<{ nouvelles: number; messages: number }>(
    `SELECT (SELECT count(*) FROM orders WHERE status = 'nouvelle')::int AS nouvelles,
            (SELECT count(*) FROM messages WHERE NOT read)::int AS messages`,
  );
  return (
    <div className="app">
      <aside className="side">
        <div className="enseigne">
          <div className="maison">Admin</div>
          <strong>VERTEX</strong>
          <span className="pack">{ROLE_LABEL[user.role]}</span>
        </div>
        <Nav sections={SECTIONS} items={items} counts={{ commandes: c?.nouvelles ?? 0, messages: c?.messages ?? 0 }} />
        <div className="side-pied">
          <div className="qui">{user.name}</div>
          <form action={logout}>
            <button className="discret petit" style={{ width: "100%", justifyContent: "flex-start" }}>
              <Icon name="quitter" size={16} /> Se déconnecter
            </button>
          </form>
        </div>
      </aside>
      <main>{children}</main>
    </div>
  );
}
