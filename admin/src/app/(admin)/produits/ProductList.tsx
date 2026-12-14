"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { dzd } from "@/lib/catalog";
import type { Product } from "@/lib/products";

const out = (v: { out_of_stock: boolean; stock: number | null }) => v.out_of_stock || (v.stock !== null && v.stock <= 0);

export function ProductList({ products, categories }: { products: Product[]; categories: { id: string; label: string }[] }) {
  const [cat, setCat] = useState<string>("tous");
  const [search, setSearch] = useState("");
  const [only, setOnly] = useState<"tous" | "rupture" | "masques">("tous");

  const list = useMemo(() => {
    const s = search.trim().toLowerCase();
    return products.filter((p) => {
      if (cat !== "tous" && p.category !== cat) return false;
      if (only === "rupture" && !p.variants.some(out)) return false;
      if (only === "masques" && !p.hidden) return false;
      if (!s) return true;
      return [p.ref, p.name.fr, ...p.variants.map((v) => `${v.sku} ${v.motif.fr}`)].join(" ").toLowerCase().includes(s);
    });
  }, [products, cat, search, only]);

  const ruptures = products.filter((p) => p.variants.some(out)).length;

  return (
    <>
      <div className="barre-liste">
        <input type="search" placeholder="Chercher un nom, une référence, un motif…" value={search} onChange={(e) => setSearch(e.target.value)} style={{ maxWidth: 340 }} />
        <div className="segment" role="group" aria-label="Catégorie">
          {[{ id: "tous", label: "Tous" }, ...categories].map((c) => (
            <button key={c.id} aria-pressed={cat === c.id} onClick={() => setCat(c.id)}>{c.label}</button>
          ))}
        </div>
        <div className="segment" role="group" aria-label="Filtre">
          <button aria-pressed={only === "tous"} onClick={() => setOnly("tous")}>Tout</button>
          <button aria-pressed={only === "rupture"} onClick={() => setOnly("rupture")}>En rupture ({ruptures})</button>
          <button aria-pressed={only === "masques"} onClick={() => setOnly("masques")}>Masqués</button>
        </div>
      </div>
      <div className="bloc">
        {list.length === 0 ? (
          <div className="vide-bloc"><p>Aucun produit ne correspond.</p></div>
        ) : (
          <div className="liste">
            {list.map((p) => {
              const prices = p.variants.map((v) => v.price_dzd);
              const min = Math.min(...prices), max = Math.max(...prices);
              const nOut = p.variants.filter(out).length;
              const suivis = p.variants.filter((v) => v.stock !== null);
              const stock = suivis.reduce((t, v) => t + (v.stock ?? 0), 0);
              return (
                <Link key={p.id} href={`/produits/${p.id}`} className="item ouvrable">
                  <div className="qui">
                    <strong>{p.name.fr}</strong>
                    <div className="detail">
                      {p.ref} · {categories.find((c) => c.id === p.category)?.label ?? p.category} · {p.variants.length} variante{p.variants.length > 1 ? "s" : ""}
                    </div>
                  </div>
                  <div className="fin">
                    <span className="mono">{min === max ? dzd(min) : `${dzd(min)} – ${dzd(max)}`}</span>
                    <span className="pastille">{suivis.length ? `${stock} en stock` : "Stock non suivi"}</span>
                    {p.hidden && <span className="pastille">Masqué</span>}
                    {nOut > 0 && <span className="pastille urgent"><span className="point" />{nOut === p.variants.length ? "Rupture" : `${nOut} en rupture`}</span>}
                    <span className="bouton petit">Modifier</span>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </>
  );
}
