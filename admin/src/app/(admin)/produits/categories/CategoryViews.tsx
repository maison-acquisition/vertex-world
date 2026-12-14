"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { status, type TText } from "@/lib/text";
import { createCategory, deleteCategory, moveCategory, renameCategory } from "./actions";

type Cat = { id: string; name: TText; products: number };
type Tri = { fr: string; ar: string; en: string };
const tri = (t?: TText): Tri => ({ fr: t?.fr ?? "", ar: t?.ar ?? "", en: t?.en ?? "" });

function Noms({ value, onChange, saved, prefix }: { value: Tri; onChange: (v: Tri) => void; saved?: TText; prefix: string }) {
  return (
    <div className="trad">
      {(["fr", "ar", "en"] as const).map((l) => {
        const st = l !== "fr" && saved ? status(saved, l) : null;
        return (
          <div key={l}>
            <div className="langue">
              <label htmlFor={`${prefix}-${l}`}>{l === "fr" ? "Français" : l === "ar" ? "Arabe" : "Anglais"}</label>
              {st && st !== "ok" && <span className={`pastille ${st === "ancienne" ? "attente" : ""}`}>{st === "ancienne" ? "À revoir" : "Vide"}</span>}
            </div>
            <input id={`${prefix}-${l}`} dir={l === "ar" ? "rtl" : "ltr"} lang={l} value={value[l]} onChange={(e) => onChange({ ...value, [l]: e.target.value })} placeholder={l === "fr" ? "" : "Vide = le français s'affiche"} />
          </div>
        );
      })}
    </div>
  );
}

export function NewCategory() {
  const router = useRouter();
  const [v, setV] = useState<Tri>({ fr: "", ar: "", en: "" });
  const [msg, setMsg] = useState<{ ok: boolean; txt: string } | null>(null);
  const [pending, start] = useTransition();
  return (
    <section className="bloc">
      <div className="bloc-titre"><h2>Nouvelle catégorie</h2></div>
      <form onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const r = await createCategory(v).catch(() => ({ error: "Création impossible, réessayez." }));
          if ("error" in r && r.error) return setMsg({ ok: false, txt: r.error });
          setMsg({ ok: true, txt: `Catégorie « ${v.fr} » créée. Elle apparaît sur le site dès qu'un produit y est rangé.` });
          setV({ fr: "", ar: "", en: "" });
          router.refresh();
        });
      }}>
        <Noms value={v} onChange={setV} prefix="nc" />
        <div className="ligne" style={{ marginTop: 14 }}>
          <button className="plein" disabled={pending || !v.fr.trim()}>{pending ? "Création…" : "Créer la catégorie"}</button>
          {msg && <span className="mini" style={{ color: msg.ok ? "var(--olive)" : "var(--braise)" }}>{msg.txt}</span>}
        </div>
      </form>
    </section>
  );
}

function Ligne({ c, first, last }: { c: Cat; first: boolean; last: boolean }) {
  const router = useRouter();
  const [edit, setEdit] = useState(false);
  const [v, setV] = useState<Tri>(tri(c.name));
  const [err, setErr] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const run = (fn: () => Promise<{ error?: string }>, after?: () => void) =>
    start(async () => {
      const r = await fn().catch(() => ({ error: "L'opération n'a pas abouti. Réessayez." }));
      if (r.error) return setErr(r.error);
      setErr(null);
      after?.();
      router.refresh();
    });
  return (
    <div className="item" style={{ display: "block", padding: "14px 4px" }}>
      <div className="entre">
        <div>
          <strong>{c.name.fr}</strong>
          <div className="mini discret-txt">{c.products} produit{c.products > 1 ? "s" : ""}{c.products === 0 ? " · pas affichée sur le site tant qu'elle est vide" : ""}</div>
        </div>
        <div className="ligne">
          <button className="petit" aria-label="Monter" disabled={pending || first} onClick={() => run(() => moveCategory(c.id, -1))}>↑</button>
          <button className="petit" aria-label="Descendre" disabled={pending || last} onClick={() => run(() => moveCategory(c.id, 1))}>↓</button>
          <button className="petit" disabled={pending} onClick={() => setEdit(!edit)}>{edit ? "Fermer" : "Renommer"}</button>
          <button className="petit rouge" disabled={pending} onClick={() => { if (window.confirm(`Supprimer la catégorie « ${c.name.fr} » ?`)) run(() => deleteCategory(c.id)); }}>Supprimer</button>
        </div>
      </div>
      {edit && (
        <div style={{ marginTop: 12 }}>
          <Noms value={v} onChange={setV} saved={c.name} prefix={`c-${c.id}`} />
          <div className="ligne" style={{ marginTop: 10 }}>
            <button className="plein petit" disabled={pending} onClick={() => run(() => renameCategory(c.id, v), () => setEdit(false))}>Enregistrer</button>
          </div>
        </div>
      )}
      {err && <p className="erreur">{err}</p>}
    </div>
  );
}

export function CategoryList({ cats }: { cats: Cat[] }) {
  return (
    <section className="bloc">
      <div className="bloc-titre"><h2>Catégories ({cats.length})</h2></div>
      <p className="aide">L&apos;ordre ici est celui du menu et de la page d&apos;accueil de la boutique. La photo d&apos;une catégorie est prise dans ses produits.</p>
      <div className="liste">
        {cats.map((c, i) => <Ligne key={c.id} c={c} first={i === 0} last={i === cats.length - 1} />)}
      </div>
    </section>
  );
}
