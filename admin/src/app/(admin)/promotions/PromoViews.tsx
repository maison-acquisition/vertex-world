"use client";
import { useState, useTransition } from "react";
import { deletePromo, savePromo, togglePromo, type PromoInput } from "./actions";

export type Promo = { id: number; code: string; kind: "pourcent" | "montant"; amount: number; starts_at: string | null; ends_at: string | null; active: boolean; uses: number; total_discount: number };

const dzd = (n: number) => `${n.toLocaleString("fr-FR")} DA`;
const day = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString("fr-FR") : null);

function etat(p: Promo): { txt: string; cls: string } {
  const now = Date.now();
  if (!p.active) return { txt: "Désactivé", cls: "" };
  if (p.starts_at && new Date(p.starts_at).getTime() > now) return { txt: "Programmé", cls: "attente" };
  if (p.ends_at && new Date(p.ends_at).getTime() < now) return { txt: "Terminé", cls: "" };
  return { txt: "Actif", cls: "ok" };
}

export function NewPromo() {
  const vide: PromoInput = { code: "", kind: "pourcent", amount: 10, starts_at: "", ends_at: "" };
  const [p, setP] = useState<PromoInput>(vide);
  const [msg, setMsg] = useState<{ ok: boolean; txt: string } | null>(null);
  const [pending, start] = useTransition();
  const set = (patch: Partial<PromoInput>) => { setP((x) => ({ ...x, ...patch })); setMsg(null); };
  return (
    <section className="bloc">
      <div className="bloc-titre"><h2>Nouveau code promo</h2></div>
      <p className="aide">Le client tape le code dans le formulaire de commande de la boutique. La remise s&apos;applique sur les produits (pas sur la livraison).</p>
      <div className="champs">
        <div className="champ"><label htmlFor="pr-code">Code</label><input id="pr-code" value={p.code} onChange={(e) => set({ code: e.target.value.toUpperCase() })} placeholder="RENTREE26" /></div>
        <div className="champ">
          <label htmlFor="pr-kind">Type de remise</label>
          <select id="pr-kind" value={p.kind} onChange={(e) => set({ kind: e.target.value as PromoInput["kind"] })}>
            <option value="pourcent">Pourcentage (%)</option>
            <option value="montant">Montant fixe (DA)</option>
          </select>
        </div>
        <div className="champ"><label htmlFor="pr-amount">{p.kind === "pourcent" ? "Remise (%)" : "Remise (DA)"}</label><input id="pr-amount" type="number" min={1} value={p.amount} onChange={(e) => set({ amount: Number(e.target.value) })} /></div>
        <div className="champ"><label htmlFor="pr-start">Début (facultatif)</label><input id="pr-start" type="date" value={p.starts_at} onChange={(e) => set({ starts_at: e.target.value })} /></div>
        <div className="champ"><label htmlFor="pr-end">Fin incluse (facultatif)</label><input id="pr-end" type="date" value={p.ends_at} onChange={(e) => set({ ends_at: e.target.value })} /></div>
      </div>
      <div className="ligne" style={{ marginTop: 12 }}>
        <button
          className="plein"
          disabled={pending || !p.code.trim()}
          onClick={() => start(async () => {
            const r = await savePromo(p);
            if ("error" in r && r.error) setMsg({ ok: false, txt: r.error });
            else { setMsg({ ok: true, txt: `Code ${p.code} créé.` }); setP(vide); }
          })}
        >
          {pending ? "Création…" : "Créer le code"}
        </button>
        {msg && <span className="mini" style={{ color: msg.ok ? "var(--olive)" : "var(--braise)" }}>{msg.txt}</span>}
      </div>
    </section>
  );
}

export function PromoList({ promos }: { promos: Promo[] }) {
  const [pending, start] = useTransition();
  const [err, setErr] = useState<string | null>(null);
  if (!promos.length) return <div className="bloc"><div className="vide-bloc"><p>Aucun code promo pour l&apos;instant.</p></div></div>;
  return (
    <section className="bloc">
      <div className="bloc-titre"><h2>Codes promo</h2></div>
      {err && <p className="mini" style={{ color: "var(--braise)" }}>{err}</p>}
      <div className="liste">
        {promos.map((p) => {
          const e = etat(p);
          const periode = [day(p.starts_at) && `du ${day(p.starts_at)}`, day(p.ends_at) && `au ${day(p.ends_at)}`].filter(Boolean).join(" ") || "sans limite de date";
          return (
            <div key={p.id} className="item">
              <div className="qui">
                <strong style={{ fontFamily: "var(--mono, monospace)" }}>{p.code}</strong>
                <div className="detail">
                  {p.kind === "pourcent" ? `−${p.amount} %` : `−${dzd(p.amount)}`} · {periode} · utilisé {p.uses} fois{p.total_discount ? ` (${dzd(p.total_discount)} de remises)` : ""}
                </div>
              </div>
              <div className="fin">
                <span className={`pastille ${e.cls}`}><span className="point" />{e.txt}</span>
                <button className="petit" disabled={pending} onClick={() => start(() => togglePromo(p.id, !p.active))}>{p.active ? "Désactiver" : "Réactiver"}</button>
                {p.uses === 0 && (
                  <button className="discret petit" disabled={pending} onClick={() => start(async () => { const r = await deletePromo(p.id); setErr("error" in r && r.error ? r.error : null); })}>Supprimer</button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
