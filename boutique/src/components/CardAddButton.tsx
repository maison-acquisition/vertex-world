"use client";

import { useEffect, useRef, useState } from "react";

import { CartIcon } from "./icons";
import { useCart, type CartLine } from "@/lib/cart";

/**
 * Le bouton d'ajout rapide des cartes du catalogue : rond, rouge, posé en bas
 * à gauche de la photo — face au prix. Il ajoute le premier motif du produit
 * et acquiesce sur place (✓) sans quitter la grille.
 */
export function CardAddButton({
  line,
  label,
}: {
  line: Omit<CartLine, "qty">;
  label: string;
}) {
  const { add } = useCart();
  const [confirmed, setConfirmed] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  return (
    <button
      type="button"
      aria-label={`${label} — ${line.name}`}
      onClick={(event) => {
        // La carte entière est un lien : l'ajout ne doit pas naviguer.
        event.preventDefault();
        event.stopPropagation();
        add(line);
        setConfirmed(true);
        if (timer.current) clearTimeout(timer.current);
        timer.current = setTimeout(() => setConfirmed(false), 2000);
      }}
      className="absolute bottom-3 start-3 z-10 grid h-11 w-11 place-items-center rounded-full bg-vertex-500 text-white shadow-md transition-colors hover:bg-vertex-600 active:scale-95"
    >
      {confirmed ? <span aria-hidden="true">✓</span> : <CartIcon className="h-5 w-5" />}
    </button>
  );
}
