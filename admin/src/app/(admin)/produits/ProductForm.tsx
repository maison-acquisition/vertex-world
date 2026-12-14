"use client";
import { uploadMedia } from "@/lib/upload-client";
import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/Icon";
import Link from "next/link";
import { LEVELS, productImage } from "@/lib/catalog";
import type { Product } from "@/lib/products";
import { status, type TText } from "@/lib/text";
import { saveProduct, type ProductInput, type VariantInput } from "./actions";

type Tri = { fr: string; ar?: string; en?: string };
const tri = (t?: TText): Tri => ({ fr: t?.fr ?? "", ar: t?.ar ?? "", en: t?.en ?? "" });

/** Français + arabe + anglais, avec l'état de chaque traduction. */
function TriInput({ label, value, onChange, saved, long }: { label: string; value: Tri; onChange: (v: Tri) => void; saved?: TText; long?: boolean }) {
  const Box = long ? "textarea" : "input";
  return (
    <div className="champ">
      <label>{label}</label>
      <div className="trad">
        {(["fr", "ar", "en"] as const).map((l) => {
          const st = l !== "fr" && saved ? status(saved, l) : null;
          return (
            <div key={l}>
              <div className="langue">
                <span className="mini discret-txt">{l === "fr" ? "Français" : l === "ar" ? "Arabe" : "Anglais"}</span>
                {st && st !== "ok" && <span className={`pastille ${st === "ancienne" ? "attente" : ""}`}>{st === "ancienne" ? "À revoir" : "Vide"}</span>}
              </div>
              <Box
                dir={l === "ar" ? "rtl" : "ltr"}
                lang={l}
                value={value[l] ?? ""}
                onChange={(e) => onChange({ ...value, [l]: e.target.value })}
                placeholder={l === "fr" ? "" : "Vide = le français s'affiche"}
                style={long ? { minHeight: 120 } : undefined}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}

type V = Omit<VariantInput, "motif" | "price_dzd" | "stock" | "stock_base" | "stock_add"> & {
  motif: Tri; price: string; stockTxt: string; base: number | null; arrivage: string; suivi: boolean; saved?: TText; key: string;
};
type Cat = { id: string; label: string };

/** Le stock d'une variante : le site le décompte seul à chaque vente ; un arrivage s'ajoute. */
function Stock({ v, onChange }: { v: V; onChange: (p: Partial<V>) => void }) {
  const n = v.stockTxt.trim() === "" ? null : Number(v.stockTxt);
  const add = Number(v.arrivage) || 0;
  const apres = n === null ? null : n + add;
  return (
    <div className="stock-case">
      <label className="coche">
        <input type="checkbox" checked={v.suivi} onChange={(e) => onChange({ suivi: e.target.checked, stockTxt: e.target.checked ? (v.stockTxt || "0") : "" })} />
        <strong>Suivre le stock</strong>
      </label>
      {v.suivi ? (
        <>
          <div className="champs" style={{ marginTop: 10 }}>
            <div className="champ"><label>En stock</label><input inputMode="numeric" className="stock-nb" value={v.stockTxt} onChange={(e) => onChange({ stockTxt: e.target.value.replace(/[^\d]/g, "") })} /></div>
            <div className="champ"><label>Arrivage à ajouter (+)</label><input inputMode="numeric" placeholder="ex. 1000" value={v.arrivage} onChange={(e) => onChange({ arrivage: e.target.value.replace(/[^\d]/g, "") })} /></div>
          </div>
          <p className="aide" style={{ margin: "8px 0 0" }}>
            {add > 0 && apres !== null ? <>Après enregistrement : <strong>{apres}</strong> en stock. </> : null}
            Chaque vente sur le site retire l&apos;article du stock ; à 0, le produit s&apos;affiche « épuisé » et ne peut plus être commandé.
          </p>
          {n === 0 && add === 0 && <span className="pastille urgent" style={{ marginTop: 8 }}><span className="point" />Rupture</span>}
        </>
      ) : (
        <p className="aide" style={{ margin: "6px 0 0" }}>Stock non suivi : le site vend sans compter.</p>
      )}
    </div>
  );
}

function Photos({ images, onChange }: { images: string[]; onChange: (i: string[]) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  async function add(files: FileList) {
    setBusy(true);
    setErr(null);
    const next = [...images];
    try {
      for (const f of Array.from(files)) {
        const data = await uploadMedia(f, "produits");
        if (data.type !== "image") throw new Error("Une photo, pas une vidéo.");
        next.push(data.url);
      }
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      onChange(next);
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  }
  return (
    <div>
      <div className="galerie" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(88px, 1fr))" }}>
        {images.map((img, i) => (
          <div key={img} className="galerie-case">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={productImage(img)} alt="" style={{ objectFit: "contain", background: "#fff", border: "1px solid var(--trait)" }} />
            {i === 0 ? (
              <span className="pastille" style={{ position: "absolute", left: 4, bottom: 4, fontSize: 11, padding: "1px 6px" }}>Couverture</span>
            ) : (
              <button className="petit" style={{ position: "absolute", left: 4, bottom: 4, padding: "2px 6px", fontSize: 11 }} onClick={() => onChange([img, ...images.filter((x) => x !== img)])}>
                En premier
              </button>
            )}
            <button className="petit retirer" aria-label="Retirer la photo" onClick={() => onChange(images.filter((x) => x !== img))}>
              <Icon name="fermer" size={12} />
            </button>
          </div>
        ))}
      </div>
      <div className="ligne" style={{ marginTop: 8 }}>
        <button className="petit" disabled={busy} onClick={() => input.current?.click()}>
          <Icon name="photo" size={15} /> {busy ? "Envoi…" : "Ajouter des photos"}
        </button>
        {err && <span className="mini" style={{ color: "var(--braise)" }}>{err}</span>}
      </div>
      <input ref={input} type="file" hidden multiple accept="image/*" onChange={(e) => e.target.files && add(e.target.files)} />
    </div>
  );
}

export function ProductForm({ product, categories }: { product?: Product; categories: Cat[] }) {
  const router = useRouter();
  const [ref, setRef] = useState(product?.ref ?? "");
  const [category, setCategory] = useState(product?.category ?? categories[0]?.id ?? "");
  const [level, setLevel] = useState(product?.level ?? "");
  const [hidden, setHidden] = useState(product?.hidden ?? false);
  const [name, setName] = useState(tri(product?.name));
  const [description, setDesc] = useState(tri(product?.description));
  const [variants, setVariants] = useState<V[]>(
    (product?.variants ?? []).map((v) => ({
      id: v.id, sku: v.sku, motif: tri(v.motif), price: String(v.price_dzd), stockTxt: v.stock === null ? "" : String(v.stock),
      base: v.stock, arrivage: "", suivi: v.stock !== null,
      out_of_stock: v.out_of_stock, images: v.images, saved: v.motif, key: String(v.id),
    })),
  );
  const [msg, setMsg] = useState<{ ok: boolean; txt: string } | null>(null);
  const [pending, start] = useTransition();

  const setV = (i: number, patch: Partial<V>) => setVariants(variants.map((v, j) => (j === i ? { ...v, ...patch } : v)));
  const addVariant = () =>
    setVariants([...variants, { sku: `${ref || "REF"}-${variants.length + 1}`, motif: { fr: "" }, price: variants.at(-1)?.price ?? "", stockTxt: "0", base: null, arrivage: "", suivi: true, out_of_stock: false, images: [], key: `n${Date.now()}` }]);

  function save() {
    setMsg(null);
    const payload: ProductInput = {
      id: product?.id, ref, category, level: level || null, orthopedic: product?.orthopedic ?? false, hidden, name, description,
      variants: variants.map((v) => ({
        id: v.id, sku: v.sku, motif: v.motif, images: v.images, out_of_stock: v.out_of_stock,
        price_dzd: Number(v.price.replace(/\s/g, "")),
        stock: v.suivi ? Number(v.stockTxt || 0) : null, stock_base: v.base, stock_add: v.suivi ? Number(v.arrivage) || 0 : 0,
      })),
    };
    start(async () => {
      const r = await saveProduct(payload);
      if (r.error) return setMsg({ ok: false, txt: r.error });
      setMsg({ ok: true, txt: "Enregistré — visible sur le site de vente." });
      if (!product) router.replace(`/produits/${r.id}`);
      else {
        // Les arrivages sont comptés : on repart des valeurs enregistrées.
        setVariants((vs) => vs.map((v) => {
          const st = r.stocks?.[v.sku.trim().toUpperCase()];
          return st === undefined ? { ...v, arrivage: "" } : { ...v, arrivage: "", stockTxt: st === null ? "" : String(st), base: st, suivi: st !== null };
        }));
        router.refresh();
      }
    });
  }

  return (
    <div className="pile">
      <section className="bloc">
        <div className="bloc-titre"><h2>Fiche</h2></div>
        <TriInput label="Nom" value={name} onChange={setName} saved={product?.name} />
        <div className="champs">
          <div className="champ"><label>Référence</label><input value={ref} onChange={(e) => setRef(e.target.value)} placeholder="VS-4757" /></div>
          <div className="champ">
            <label>Catégorie</label>
            <select value={category} onChange={(e) => setCategory(e.target.value)}>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
            </select>
            <Link href="/produits/categories" className="mini" style={{ marginTop: 6, display: "inline-block" }}>+ Nouvelle catégorie</Link>
          </div>
          <div className="champ">
            <label>Niveau scolaire</label>
            <select value={level} onChange={(e) => setLevel(e.target.value)}>
              <option value="">—</option>
              {LEVELS.map((l) => <option key={l.id} value={l.id}>{l.label}</option>)}
            </select>
          </div>
        </div>
        <div className="ligne" style={{ gap: 22 }}>
          <label className="coche"><input type="checkbox" checked={hidden} onChange={(e) => setHidden(e.target.checked)} /> Masquer du site</label>
        </div>
      </section>

      <section className="bloc">
        <div className="bloc-titre">
          <h2>Variantes, prix et stock</h2>
          <button className="petit" onClick={addVariant}><Icon name="plus" size={15} /> Ajouter une variante</button>
        </div>
        <p className="aide">Un produit = un modèle. Chaque motif ou couleur de ce modèle est une variante, avec son stock, son prix et ses propres photos (sur le site, le client choisit la variante sur la fiche du produit).</p>
        <div className="liste">
          {variants.map((v, i) => (
            <div key={v.key} className="item" style={{ display: "block", padding: "18px 4px" }}>
              <div className="entre" style={{ marginBottom: 10 }}>
                <strong>Variante {i + 1}</strong>
                <button className="petit discret rouge" onClick={() => setVariants(variants.filter((_, j) => j !== i))} disabled={variants.length === 1}>
                  Retirer
                </button>
              </div>
              <Stock v={v} onChange={(p) => setV(i, p)} />
              <TriInput label="Motif / couleur" value={v.motif} onChange={(m) => setV(i, { motif: m })} saved={v.saved} />
              <div className="champs">
                <div className="champ"><label>Référence (SKU)</label><input value={v.sku} onChange={(e) => setV(i, { sku: e.target.value })} /></div>
                <div className="champ"><label>Prix (DA)</label><input inputMode="numeric" value={v.price} onChange={(e) => setV(i, { price: e.target.value })} /></div>
              </div>
              <label className="coche" style={{ marginBottom: 12 }}>
                <input type="checkbox" checked={v.out_of_stock} onChange={(e) => setV(i, { out_of_stock: e.target.checked })} /> Mettre en rupture à la main (même s&apos;il reste du stock)
              </label>
              <Photos images={v.images} onChange={(images) => setV(i, { images })} />
            </div>
          ))}
        </div>
        {variants.length === 0 && <div className="vide-bloc"><p>Ajoutez au moins une variante pour donner un prix.</p></div>}
      </section>

      <section className="bloc">
        <div className="bloc-titre"><h2>Description</h2></div>
        <TriInput label="Description" value={description} onChange={setDesc} saved={product?.description} long />
      </section>

      <div className="barre-enregistrer">
        <button className="plein" disabled={pending} onClick={save}>{pending ? "Enregistrement…" : product ? "Enregistrer" : "Créer le produit"}</button>
        {msg && <span className="mini" style={{ color: msg.ok ? "var(--olive)" : "var(--braise)" }}>{msg.txt}</span>}
      </div>
    </div>
  );
}
