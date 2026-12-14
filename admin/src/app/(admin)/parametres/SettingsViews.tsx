"use client";
import { useState, useTransition } from "react";
import { computeShipping, wilayaCode, type ShippingConfig, type ShippingRule } from "@/lib/shipping-calc";
import { addWebhook, deleteWebhook, newApiKey, revokeApiKey, saveCoordonnees, saveShipping, testWebhooks, type Coordonnees, type Reseau } from "./actions";

const dzd = (n: number) => `${n.toLocaleString("fr-FR")} DA`;
const date = (iso: string | null) => (iso ? new Date(iso).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" }) : "jamais");

/* ------------------------------------------------------------ Livraison --- */

export function ShippingForm({ initial, wilayas }: { initial: ShippingConfig; wilayas: string[] }) {
  const [cfg, setCfg] = useState<ShippingConfig>(initial);
  const [pending, start] = useTransition();
  const [saved, setSaved] = useState(false);
  const [sim, setSim] = useState({ total: 8000, wilaya: wilayas[15] ?? wilayas[0], mode: "domicile" as "domicile" | "stopdesk" });
  const set = (patch: Partial<ShippingConfig>) => {
    setCfg((c) => ({ ...c, ...patch }));
    setSaved(false);
  };
  const setRule = (i: number, patch: Partial<ShippingRule>) => set({ rules: cfg.rules.map((r, k) => (k === i ? { ...r, ...patch } : r)) });
  const num = (v: string) => (v === "" ? 0 : Number(v));
  const result = computeShipping(cfg, sim.total, sim.wilaya, sim.mode);
  const kmCount = Object.keys(cfg.km).length;

  return (
    <section className="bloc">
      <div className="bloc-titre"><h2>Frais de livraison</h2></div>
      <p className="aide">Tarif de base = forfait + prix au km × distance de la wilaya. Les règles ci-dessous peuvent ensuite rendre la livraison moins chère ou gratuite. Tout à 0 = livraison gratuite partout.</p>

      <div className="champs">
        <div className="champ"><label>Forfait à domicile (DA)</label><input type="number" min={0} value={cfg.base_domicile} onChange={(e) => set({ base_domicile: num(e.target.value) })} /></div>
        <div className="champ"><label>Forfait point de retrait (DA)</label><input type="number" min={0} value={cfg.base_stopdesk} onChange={(e) => set({ base_stopdesk: num(e.target.value) })} /></div>
        <div className="champ"><label>Prix au km (DA)</label><input type="number" min={0} step="0.5" value={cfg.per_km} onChange={(e) => set({ per_km: num(e.target.value) })} /></div>
      </div>

      <h3 style={{ margin: "8px 0 6px" }}>Règles</h3>
      <p className="aide">Exemple : à partir de 6 000 DA, jusqu&apos;à 20 km → 0 DA (gratuit). Laissez « km max » vide pour « sans limite ». Si plusieurs règles s&apos;appliquent, la moins chère est retenue.</p>
      {cfg.rules.length === 0 && <p className="mini discret-txt">Aucune règle.</p>}
      <div className="pile" style={{ gap: 8 }}>
        {cfg.rules.map((r, i) => (
          <div key={i} className="ligne" style={{ gap: 8, flexWrap: "wrap", alignItems: "end" }}>
            <div className="champ" style={{ margin: 0 }}><label>À partir de (DA)</label><input type="number" min={0} value={r.min_order} onChange={(e) => setRule(i, { min_order: num(e.target.value) })} /></div>
            <div className="champ" style={{ margin: 0 }}><label>Km max</label><input type="number" min={0} placeholder="sans limite" value={r.max_km ?? ""} onChange={(e) => setRule(i, { max_km: e.target.value === "" ? null : Number(e.target.value) })} /></div>
            <div className="champ" style={{ margin: 0 }}><label>Livraison à (DA)</label><input type="number" min={0} value={r.price} onChange={(e) => setRule(i, { price: num(e.target.value) })} /></div>
            <button type="button" className="petit discret rouge" onClick={() => set({ rules: cfg.rules.filter((_, k) => k !== i) })}>Retirer</button>
          </div>
        ))}
      </div>
      <button type="button" className="petit" style={{ marginTop: 10 }} onClick={() => set({ rules: [...cfg.rules, { min_order: 6000, max_km: 20, price: 0 }] })}>+ Ajouter une règle</button>

      <details style={{ marginTop: 18 }}>
        <summary style={{ cursor: "pointer", fontWeight: 600 }}>Distance de chaque wilaya depuis le dépôt ({kmCount}/{wilayas.length} renseignées)</summary>
        <p className="aide" style={{ marginTop: 8 }}>Sans distance, le prix au km ne s&apos;applique pas et les règles limitées en km ne jouent pas pour cette wilaya.</p>
        <div className="champs">
          {wilayas.map((w) => {
            const code = wilayaCode(w);
            return (
              <div className="champ" key={code} style={{ margin: 0 }}>
                <label className="mini">{w}</label>
                <input type="number" min={0} placeholder="km" value={cfg.km[code] ?? ""} onChange={(e) => {
                  const km = { ...cfg.km };
                  if (e.target.value === "") delete km[code];
                  else km[code] = Number(e.target.value);
                  set({ km });
                }} />
              </div>
            );
          })}
        </div>
      </details>

      <div className="avis" style={{ marginTop: 18, flexWrap: "wrap", gap: 8 }}>
        <strong>Simuler :</strong>
        <input type="number" min={0} value={sim.total} onChange={(e) => setSim({ ...sim, total: num(e.target.value) })} style={{ width: 110 }} aria-label="Montant de la commande" /> DA,
        <select value={sim.wilaya} onChange={(e) => setSim({ ...sim, wilaya: e.target.value })} style={{ width: "auto" }} aria-label="Wilaya">
          {wilayas.map((w) => <option key={w}>{w}</option>)}
        </select>
        <select value={sim.mode} onChange={(e) => setSim({ ...sim, mode: e.target.value as "domicile" | "stopdesk" })} style={{ width: "auto" }} aria-label="Mode">
          <option value="domicile">à domicile</option>
          <option value="stopdesk">point de retrait</option>
        </select>
        → <strong>{result.price === 0 ? "livraison gratuite" : dzd(result.price)}</strong>
        <span className="mini discret-txt">({result.km === null ? "distance non renseignée" : `${result.km} km`}, tarif de base {dzd(result.base)}{result.rule ? ", règle appliquée" : ""})</span>
      </div>

      <div className="barre-enregistrer" style={{ marginTop: 16 }}>
        <button className="plein" disabled={pending} onClick={() => start(async () => { await saveShipping(cfg); setSaved(true); })}>
          {pending ? "Enregistrement…" : "Enregistrer les frais"}
        </button>
        {saved && <span className="mini">Enregistré. Appliqué aux prochaines commandes.</span>}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------- Clés API --- */

type Key = { id: number; name: string; prefix: string; can_write: boolean; created_at: string; last_used_at: string | null; revoked_at: string | null };

export function ApiKeys({ keys }: { keys: Key[] }) {
  const [name, setName] = useState("");
  const [write, setWrite] = useState(false);
  const [fresh, setFresh] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const [confirmId, setConfirmId] = useState<number | null>(null);

  return (
    <section className="bloc">
      <div className="bloc-titre"><h2>Clés API</h2></div>
      <p className="aide">
        Pour relier l&apos;admin à une autre plateforme (prestataire de livraison, logiciel de stock, comptabilité…) : elle pourra lire les commandes, les produits, le stock et les clients, et, si vous l&apos;autorisez, modifier le stock et le statut des commandes. Adresse de l&apos;API : <code>/api/v1</code> (la liste des routes s&apos;y affiche avec la clé).
      </p>

      {fresh && (
        <div className="avis urgent" style={{ flexDirection: "column", alignItems: "stretch", gap: 8 }}>
          <strong>Copiez cette clé maintenant : elle ne sera plus jamais affichée.</strong>
          <code style={{ wordBreak: "break-all", userSelect: "all" }}>{fresh}</code>
          <div className="ligne">
            <button className="petit" onClick={() => navigator.clipboard?.writeText(fresh)}>Copier</button>
            <button className="petit discret" onClick={() => setFresh(null)}>C&apos;est noté</button>
          </div>
        </div>
      )}

      <div className="ligne" style={{ gap: 8, flexWrap: "wrap", alignItems: "end", marginBottom: 14 }}>
        <div className="champ" style={{ margin: 0, flex: "1 1 220px" }}><label>Nom (à qui est la clé)</label><input value={name} onChange={(e) => setName(e.target.value)} placeholder="Ex. Yalidine" /></div>
        <label className="coche"><input type="checkbox" checked={write} onChange={(e) => setWrite(e.target.checked)} /> Peut aussi modifier (stock, statuts)</label>
        <button className="plein" disabled={pending} onClick={() => start(async () => {
          try { setErr(null); const r = await newApiKey(name, write); if ("error" in r) setErr(r.error ?? null); else { setFresh(r.key); setName(""); setWrite(false); } } catch { setErr("Création impossible, réessayez."); }
        })}>Créer une clé</button>
      </div>
      {err && <div className="avis urgent">{err}</div>}

      {keys.length === 0 ? <p className="mini discret-txt">Aucune clé pour l&apos;instant.</p> : (
        <div className="liste">
          {keys.map((k) => (
            <div key={k.id} className="item" style={k.revoked_at ? { opacity: 0.55 } : undefined}>
              <div className="qui">
                <strong>{k.name}</strong>
                <div className="detail">{k.prefix}… · créée le {date(k.created_at)} · dernière utilisation : {date(k.last_used_at)}</div>
              </div>
              <div className="fin">
                <span className={`pastille ${k.can_write ? "attente" : "ok"}`}><span className="point" />{k.can_write ? "Lecture + écriture" : "Lecture seule"}</span>
                {k.revoked_at ? <span className="mini discret-txt">Révoquée</span> : confirmId === k.id ? (
                  <>
                    <button className="petit rouge" onClick={() => start(async () => { await revokeApiKey(k.id); setConfirmId(null); })}>Révoquer</button>
                    <button className="petit discret" onClick={() => setConfirmId(null)}>Non</button>
                  </>
                ) : <button className="petit discret rouge" onClick={() => setConfirmId(k.id)}>Révoquer…</button>}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

/* ------------------------------------------------------------- Webhooks --- */

type Hook = { id: number; name: string; url: string; events: string[]; last_status: number | null; last_at: string | null; last_error: string | null };

export function Webhooks({ hooks, events }: { hooks: Hook[]; events: Record<string, string> }) {
  const [name, setName] = useState("");
  const [url, setUrl] = useState("");
  const [ev, setEv] = useState<string[]>(["commande.creee", "commande.statut"]);
  const [secret, setSecret] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [pending, start] = useTransition();

  return (
    <section className="bloc">
      <div className="bloc-titre"><h2>Envoi automatique (webhooks)</h2></div>
      <p className="aide">L&apos;admin prévient une adresse fournie par la plateforme connectée à chaque évènement choisi, sans qu&apos;elle ait à venir lire les commandes.</p>

      {secret && (
        <div className="avis urgent" style={{ flexDirection: "column", alignItems: "stretch", gap: 8 }}>
          <strong>Secret de signature, à transmettre à la plateforme (affiché une seule fois) :</strong>
          <code style={{ wordBreak: "break-all", userSelect: "all" }}>{secret}</code>
          <button className="petit discret" style={{ alignSelf: "flex-start" }} onClick={() => setSecret(null)}>C&apos;est noté</button>
        </div>
      )}

      <div className="champs">
        <div className="champ"><label>Nom</label><input value={name} onChange={(e) => setName(e.target.value)} placeholder="Ex. Yalidine" /></div>
        <div className="champ" style={{ gridColumn: "span 2" }}><label>Adresse (https://…)</label><input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://prestataire.example/webhooks/vertex" /></div>
      </div>
      <div className="ligne" style={{ gap: 14, flexWrap: "wrap", marginBottom: 12 }}>
        {Object.entries(events).map(([id, label]) => (
          <label key={id} className="coche">
            <input type="checkbox" checked={ev.includes(id)} onChange={(e) => setEv(e.target.checked ? [...ev, id] : ev.filter((x) => x !== id))} /> {label}
          </label>
        ))}
      </div>
      <div className="ligne" style={{ gap: 8 }}>
        <button className="plein" disabled={pending} onClick={() => start(async () => {
          try { setErr(null); const r = await addWebhook(name, url, ev); if ("error" in r) setErr(r.error ?? null); else { setSecret(r.secret); setName(""); setUrl(""); } } catch { setErr("Ajout impossible, réessayez."); }
        })}>Ajouter l&apos;adresse</button>
        {hooks.length > 0 && <button disabled={pending} onClick={() => start(() => testWebhooks())}>Envoyer un essai</button>}
      </div>
      {err && <div className="avis urgent" style={{ marginTop: 10 }}>{err}</div>}

      {hooks.length > 0 && (
        <div className="liste" style={{ marginTop: 14 }}>
          {hooks.map((h) => (
            <div key={h.id} className="item">
              <div className="qui">
                <strong>{h.name}</strong>
                <div className="detail" style={{ wordBreak: "break-all" }}>{h.url}</div>
                <div className="detail">{h.events.map((e) => events[e] ?? e).join(" · ")}</div>
              </div>
              <div className="fin">
                {h.last_at ? (
                  <span className={`pastille ${h.last_error ? "urgent" : "ok"}`}><span className="point" />{h.last_error ? `Échec : ${h.last_error}` : `OK (${h.last_status})`} · {date(h.last_at)}</span>
                ) : <span className="mini discret-txt">Pas encore d&apos;envoi</span>}
                <button className="petit discret rouge" onClick={() => start(() => deleteWebhook(h.id))}>Supprimer</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

/* ---------------------------------------------------- Coordonnées ---------- */

export function ContactForm({ initial, initialNets }: { initial: Coordonnees; initialNets: Reseau[] }) {
  const [c, setC] = useState<Coordonnees>(initial);
  const [nets, setNets] = useState<Reseau[]>(initialNets);
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<string | null>(null);
  const addr = (k: keyof Coordonnees["address"], v: string) => setC({ ...c, address: { ...c.address, [k]: v } });
  const field = (label: string, value: string, on: (v: string) => void, wide = false) => (
    <div className="champ" style={wide ? { gridColumn: "span 2" } : undefined}><label>{label}</label><input value={value} onChange={(e) => on(e.target.value)} /></div>
  );
  return (
    <section className="bloc">
      <div className="bloc-titre"><h2>Coordonnées et réseaux</h2></div>
      <p className="aide">Affichés sur le site vitrine (pied de page, page contact) et transmis à Google.</p>
      <div className="champs">
        {field("E-mail", c.email, (v) => setC({ ...c, email: v }))}
        {field("Téléphones (séparés par une virgule)", c.phones.join(", "), (v) => setC({ ...c, phones: v.split(",") }))}
        {field("Adresse", c.address.street, (v) => addr("street", v), true)}
        {field("Commune", c.address.locality, (v) => addr("locality", v))}
        {field("Wilaya", c.address.region, (v) => addr("region", v))}
        {field("Code postal", c.address.postalCode, (v) => addr("postalCode", v))}
        {field("Lien Google Maps", c.mapsUrl, (v) => setC({ ...c, mapsUrl: v }), true)}
      </div>
      <h3 style={{ margin: "8px 0 6px" }}>Réseaux sociaux</h3>
      <div className="pile" style={{ gap: 8 }}>
        {nets.map((n, i) => (
          <div key={i} className="ligne" style={{ gap: 8, flexWrap: "wrap", alignItems: "end" }}>
            {(["name", "handle", "url"] as const).map((k) => (
              <div key={k} className="champ" style={{ margin: 0, flex: k === "url" ? "2 1 260px" : "1 1 140px" }}>
                <label>{k === "name" ? "Réseau" : k === "handle" ? "Nom affiché" : "Lien"}</label>
                <input value={n[k]} onChange={(e) => setNets(nets.map((x, j) => (j === i ? { ...x, [k]: e.target.value } : x)))} />
              </div>
            ))}
            <button type="button" className="petit discret rouge" onClick={() => setNets(nets.filter((_, j) => j !== i))}>Retirer</button>
          </div>
        ))}
      </div>
      <button type="button" className="petit" style={{ marginTop: 10 }} onClick={() => setNets([...nets, { name: "", handle: "", url: "https://" }])}>+ Ajouter un réseau</button>
      <div className="barre-enregistrer" style={{ marginTop: 16 }}>
        <button className="plein" disabled={pending} onClick={() => start(async () => {
          try { const r = await saveCoordonnees(c, nets); setMsg(r && "error" in r ? r.error : "Enregistré. Visible sur les deux sites d'ici une minute."); } catch { setMsg("Enregistrement impossible, réessayez."); }
        })}>{pending ? "Enregistrement…" : "Enregistrer"}</button>
        {msg && <span className="mini">{msg}</span>}
      </div>
    </section>
  );
}
