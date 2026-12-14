"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { CartIcon } from "./icons";
import { useCart, type CartLine } from "@/lib/cart";
import { path, type Locale } from "@/i18n/config";

/**
 * Le bouton « Ajouter au panier » d'une fiche produit. Après l'ajout, un
 * lien « Voir le panier » apparaît trois secondes — la confirmation vit à
 * côté du geste, pas dans une notification qui vole ailleurs.
 */
export function AddToCart({
  line,
  locale,
  labels,
}: {
  line: Omit<CartLine, "qty">;
  locale: Locale;
  labels: { add: string; added: string; view: string };
}) {
  const { add } = useCart();
  const [confirmed, setConfirmed] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  function onAdd() {
    add(line);
    setConfirmed(true);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setConfirmed(false), 3000);
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <button
        type="button"
        onClick={onAdd}
        className="t-strong inline-flex items-center gap-2.5 rounded-full bg-vertex-500 px-7 py-4 text-white transition-all hover:bg-vertex-600 active:scale-[0.98]"
      >
        <CartIcon className="h-5 w-5" />
        {confirmed ? labels.added : labels.add}
      </button>

      {confirmed ? (
        <Link href={path(locale, "panier")} className="link-underline t-strong">
          {labels.view}
        </Link>
      ) : null}
    </div>
  );
}
