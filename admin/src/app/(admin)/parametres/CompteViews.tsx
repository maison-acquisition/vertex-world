"use client";
import { useState, useTransition } from "react";
import { ROLE_LABEL, type Role } from "@/lib/modules";
import { addUser, deleteUser, saveMyAccount, updateUser } from "./comptes";

type U = { id: number; name: string; email: string; role: Role; active: boolean; created_at: string };

function Msg({ m }: { m: { error?: string; ok?: string } | null }) {
  if (!m) return null;
  return <p className={m.error ? "erreur" : "succes"} role="status">{m.error ?? m.ok}</p>;
}

/** Mot de passe proposé : 14 caractères lisibles (sans 0/O ni 1/l). */
function genere() {
  const a = "abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const v = crypto.getRandomValues(new Uint32Array(14));
  let s = Array.from(v, (n) => a[n % a.length]).join("");
  if (!/\d/.test(s)) s = s.slice(0, 13) + "7";
  return s;
}

export function NewUser() {
  const [f, setF] = useState({ name: "", email: "", role: "redacteur", password: "" });
  const [m, setM] = useState<{ error?: string; ok?: string } | null>(null);
  const [pending, start] = useTransition();
  return (
    <section className="bloc">
      <div className="bloc-titre"><h2>Ajouter un utilisateur</h2></div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          start(async () => {
            const r = await addUser(f).catch(() => ({ error: "Ajout impossible, réessayez." }));
            setM(r);
            if (!r.error) setF({ name: "", email: "", role: "redacteur", password: "" });
          });
        }}
      >
        <div className="champs">
          <div className="champ"><label htmlFor="nu-nom">Nom</label><input id="nu-nom" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} required /></div>
          <div className="champ"><label htmlFor="nu-email">E-mail de connexion</label><input id="nu-email" type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} required /></div>
          <div className="champ">
            <label htmlFor="nu-role">Rôle</label>
            <select id="nu-role" value={f.role} onChange={(e) => setF({ ...f, role: e.target.value })}>
              <option value="gerant">Gérant — tout l&apos;admin</option>
              <option value="redacteur">Rédacteur — contenu des sites, blog, messages</option>
              <option value="livreur">Livreur — ses livraisons seulement</option>
            </select>
          </div>
          <div className="champ">
            <label htmlFor="nu-mdp">Mot de passe</label>
            <div className="ligne" style={{ flexWrap: "nowrap" }}>
              <input id="nu-mdp" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} required autoComplete="new-password" />
              <button type="button" className="petit" onClick={() => setF({ ...f, password: genere() })}>Générer</button>
            </div>
            <p className="aide">10 caractères minimum, lettres et chiffres. Notez-le pour le transmettre à la personne.</p>
          </div>
        </div>
        <div className="ligne" style={{ marginTop: 14 }}>
          <button className="plein" disabled={pending}>{pending ? "Ajout…" : "Ajouter l'utilisateur"}</button>
        </div>
        <Msg m={m} />
      </form>
    </section>
  );
}

export function UserList({ users, me }: { users: U[]; me: number }) {
  const [m, setM] = useState<{ error?: string; ok?: string } | null>(null);
  const [pending, start] = useTransition();
  const run = (fn: () => Promise<{ error?: string; ok?: string }>) =>
    start(async () => setM(await fn().catch(() => ({ error: "L'opération n'a pas abouti. Réessayez." }))));
  return (
    <section className="bloc">
      <div className="bloc-titre"><h2>Utilisateurs ({users.length})</h2></div>
      <div className="liste">
        {users.map((u) => (
          <div key={u.id} className="item" style={{ opacity: u.active ? 1 : 0.55 }}>
            <div style={{ flex: 1, minWidth: 200 }}>
              <strong>{u.name}</strong>{u.id === me && <span className="mini discret-txt"> (vous)</span>}
              <div className="mini discret-txt">{u.email}{u.active ? "" : " · accès suspendu"}</div>
            </div>
            <div className="fin ligne">
              <select aria-label={`Rôle de ${u.name}`} value={u.role} disabled={pending || u.id === me} onChange={(e) => run(() => updateUser(u.id, { role: e.target.value }))}>
                {(["gerant", "redacteur", "livreur"] as Role[]).map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}
              </select>
              {u.id !== me && (
                <>
                  <button type="button" className="petit" disabled={pending} onClick={() => {
                    const pw = window.prompt(`Nouveau mot de passe pour ${u.name} (10 caractères minimum, lettres et chiffres) :`, genere());
                    if (pw) run(() => updateUser(u.id, { password: pw }));
                  }}>Mot de passe</button>
                  <button type="button" className="petit" disabled={pending} onClick={() => run(() => updateUser(u.id, { active: !u.active }))}>
                    {u.active ? "Suspendre" : "Réactiver"}
                  </button>
                  <button type="button" className="petit rouge" disabled={pending} onClick={() => {
                    if (window.confirm(`Supprimer définitivement ${u.name} ?`)) run(() => deleteUser(u.id));
                  }}>Supprimer</button>
                </>
              )}
            </div>
          </div>
        ))}
      </div>
      <Msg m={m} />
    </section>
  );
}

export function MyAccount({ name, email }: { name: string; email: string }) {
  const [f, setF] = useState({ name, email, current: "", password: "" });
  const [m, setM] = useState<{ error?: string; ok?: string } | null>(null);
  const [pending, start] = useTransition();
  const sensible = f.email.trim().toLowerCase() !== email.toLowerCase() || f.password !== "";
  return (
    <section className="bloc">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          start(async () => {
            const r = await saveMyAccount(f).catch(() => ({ error: "Enregistrement impossible, réessayez." }));
            setM(r);
            if (!r.error) setF((x) => ({ ...x, current: "", password: "" }));
          });
        }}
      >
        <div className="champs">
          <div className="champ"><label htmlFor="mc-nom">Nom</label><input id="mc-nom" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} required /></div>
          <div className="champ"><label htmlFor="mc-email">E-mail de connexion</label><input id="mc-email" type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} required /></div>
          <div className="champ"><label htmlFor="mc-mdp">Nouveau mot de passe</label><input id="mc-mdp" type="password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} autoComplete="new-password" placeholder="Laisser vide pour le garder" /></div>
          {sensible && (
            <div className="champ"><label htmlFor="mc-actuel">Mot de passe actuel</label><input id="mc-actuel" type="password" value={f.current} onChange={(e) => setF({ ...f, current: e.target.value })} autoComplete="current-password" required /></div>
          )}
        </div>
        <div className="ligne" style={{ marginTop: 14 }}>
          <button className="plein" disabled={pending}>{pending ? "Enregistrement…" : "Enregistrer"}</button>
        </div>
        <Msg m={m} />
      </form>
    </section>
  );
}
