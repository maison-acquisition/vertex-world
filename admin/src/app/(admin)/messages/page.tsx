import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { q } from "@/lib/db";
import { MessageList, type Message } from "./MessageViews";

export const metadata = { title: "Messages" };

const FILTRES = { tous: "Tous", nonlus: "Non lus", contact: "Contact", revendeur: "Revendeurs" } as const;

export default async function Page({ searchParams }: { searchParams: Promise<{ f?: string }> }) {
  await requireUser("messages");
  const f = ((await searchParams).f ?? "tous") as keyof typeof FILTRES;
  const where = f === "nonlus" ? "WHERE NOT `read`" : f === "contact" || f === "revendeur" ? "WHERE kind = $1" : "";
  const messages = await q<Message>(
    `SELECT id, kind, payload, \`read\`, created_at FROM messages ${where} ORDER BY created_at DESC LIMIT 200`,
    f === "contact" || f === "revendeur" ? [f] : [],
  );
  return (
    <>
      <div className="entete">
        <div>
          <div className="mini discret-txt" style={{ marginBottom: 6 }}>Gestion du site internet</div>
          <h1>Messages</h1>
          <p className="sous">Les formulaires des deux sites : contact de la boutique et demandes revendeur de la vitrine. Une alerte part aussi par e-mail à l&apos;adresse de contact.</p>
        </div>
      </div>
      <div className="ligne" style={{ marginBottom: 16, flexWrap: "wrap" }}>
        {Object.entries(FILTRES).map(([k, label]) => (
          <Link key={k} href={k === "tous" ? "/messages" : `/messages?f=${k}`} className={`bouton petit${f === k ? " plein" : ""}`}>{label}</Link>
        ))}
      </div>
      <MessageList messages={messages} />
    </>
  );
}
