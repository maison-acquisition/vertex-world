"use client";
import { useState, useTransition } from "react";
import { deleteMessage, markRead } from "./actions";

export type Message = { id: number; kind: string; payload: Record<string, string>; read: boolean; created_at: string };

const KIND: Record<string, string> = { contact: "Contact", revendeur: "Revendeur" };
const SITE: Record<string, string> = { vitrine: "Site vitrine", boutique: "Site de vente" };
// Libellés lisibles des champs envoyés par les formulaires.
const LABEL: Record<string, string> = {
  name: "Nom", contact: "Interlocuteur", company: "Société", email: "E-mail", phone: "Téléphone",
  wilaya: "Wilaya", type: "Type d'activité", subject: "Sujet", langue: "Langue du visiteur",
};
const HIDDEN = new Set(["message", "site"]);

export function MessageList({ messages }: { messages: Message[] }) {
  const [open, setOpen] = useState<number | null>(null);
  const [pending, start] = useTransition();
  if (!messages.length) return <div className="bloc"><div className="vide-bloc"><p>Aucun message ici.</p></div></div>;
  return (
    <div className="bloc">
      <div className="liste">
        {messages.map((m) => {
          const p = m.payload;
          const who = p.company ? `${p.company} — ${p.contact || p.name || ""}` : p.name || p.contact || p.email;
          const isOpen = open === m.id;
          const toggle = () => {
            setOpen(isOpen ? null : m.id);
            if (!isOpen && !m.read) start(() => markRead(m.id, true));
          };
          const subject = encodeURIComponent(`Re: ${p.subject || (m.kind === "revendeur" ? "Votre demande revendeur VERTEX" : "Votre message à VERTEX")}`);
          return (
            <div key={m.id} className="item" style={{ display: "block", cursor: "default" }}>
              <button type="button" onClick={toggle} className="discret" style={{ width: "100%", display: "flex", gap: 12, alignItems: "center", justifyContent: "space-between", textAlign: "left", padding: 0, border: 0, background: "none" }} aria-expanded={isOpen}>
                <span className="qui">
                  <strong style={{ fontWeight: m.read ? 500 : 800 }}>{!m.read && <span className="point" style={{ display: "inline-block", width: 8, height: 8, borderRadius: 99, background: "var(--braise)", marginRight: 8 }} />}{who}</strong>
                  <span className="detail" style={{ display: "block" }}>
                    {p.subject ? `${p.subject} · ` : ""}{(p.message || "").slice(0, 90)}{(p.message || "").length > 90 ? "…" : ""}
                  </span>
                </span>
                <span className="fin">
                  <span className="pastille">{KIND[m.kind] ?? m.kind}</span>
                  <span className="mini discret-txt">{SITE[p.site] ?? ""} · {new Date(m.created_at).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" })}</span>
                </span>
              </button>
              {isOpen && (
                <div style={{ marginTop: 14 }}>
                  <dl style={{ display: "grid", gridTemplateColumns: "max-content 1fr", gap: "4px 16px", margin: 0 }}>
                    {Object.entries(p).filter(([k, v]) => !HIDDEN.has(k) && v).map(([k, v]) => (
                      <div key={k} style={{ display: "contents" }}>
                        <dt className="mini discret-txt">{LABEL[k] ?? k}</dt>
                        <dd style={{ margin: 0 }}>{k === "email" ? <a href={`mailto:${v}`}>{v}</a> : k === "phone" ? <a href={`tel:${v}`}>{v}</a> : v}</dd>
                      </div>
                    ))}
                  </dl>
                  {p.message && <p style={{ whiteSpace: "pre-wrap", marginTop: 14 }}>{p.message}</p>}
                  <div className="ligne" style={{ marginTop: 14 }}>
                    <a className="bouton plein petit" href={`mailto:${p.email}?subject=${subject}`}>Répondre par e-mail</a>
                    {p.phone && <a className="bouton petit" href={`tel:${p.phone}`}>Appeler</a>}
                    <button className="petit" disabled={pending} onClick={() => start(() => markRead(m.id, !m.read))}>{m.read ? "Marquer non lu" : "Marquer lu"}</button>
                    <button className="discret petit" disabled={pending} onClick={() => start(() => deleteMessage(m.id))}>Supprimer</button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
