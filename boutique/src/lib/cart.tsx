"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

/**
 * Le panier.
 *
 * Il vit dans le navigateur (localStorage) et ne transporte JAMAIS de prix
 * vers le serveur : à la commande, seuls les couples référence/SKU/quantité
 * partent, et l'admin VERTEX recalcule tout — c'est sa règle, un client ne fixe
 * pas son total. Les prix affichés ici ne servent qu'à l'aperçu.
 */

export type CartLine = {
  /** Référence produit du catalogue (ex. « vs-4758 »). */
  ref: string;
  /** SKU de la variante choisie (ex. « VS-4758-2 »). */
  sku: string;
  qty: number;
  /* --- affichage seulement, jamais envoyé --- */
  name: string;
  motif: string;
  priceDzd: number;
  image: string;
  slug: string;
};

type CartApi = {
  lines: CartLine[];
  count: number;
  totalDzd: number;
  add: (line: Omit<CartLine, "qty">, qty?: number) => void;
  setQty: (sku: string, qty: number) => void;
  remove: (sku: string) => void;
  clear: () => void;
};

const CartContext = createContext<CartApi | null>(null);

const STORAGE_KEY = "vertex-panier";

function readStorage(): CartLine[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((l) => l && l.sku && l.qty > 0) : [];
  } catch {
    return [];
  }
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  // Vide au premier rendu — identique côté serveur et côté client — puis
  // rechargé après le montage : c'est ce qui évite une erreur d'hydratation.
  const [lines, setLines] = useState<CartLine[]>([]);
  // Tant que le panier enregistré n'est pas relu, on n'écrit rien : sinon le
  // panier vide du premier rendu écraserait celui du visiteur.
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect --
       lecture d'un système extérieur (localStorage), impossible avant le montage */
    setLines(readStorage());
    setLoaded(true);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);

  useEffect(() => {
    if (!loaded) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(lines));
    } catch {
      /* stockage indisponible : le panier vit le temps de la page */
    }
  }, [lines, loaded]);

  const add = useCallback((line: Omit<CartLine, "qty">, qty = 1) => {
    setLines((current) => {
      const existing = current.find((l) => l.sku === line.sku);
      if (existing) {
        return current.map((l) => (l.sku === line.sku ? { ...l, qty: l.qty + qty } : l));
      }
      return [...current, { ...line, qty }];
    });
  }, []);

  const setQty = useCallback((sku: string, qty: number) => {
    setLines((current) =>
      qty <= 0
        ? current.filter((l) => l.sku !== sku)
        : current.map((l) => (l.sku === sku ? { ...l, qty: Math.min(99, qty) } : l)),
    );
  }, []);

  const remove = useCallback(
    (sku: string) => setLines((current) => current.filter((l) => l.sku !== sku)),
    [],
  );

  const clear = useCallback(() => setLines([]), []);

  const value = useMemo<CartApi>(
    () => ({
      lines,
      count: lines.reduce((sum, l) => sum + l.qty, 0),
      totalDzd: lines.reduce((sum, l) => sum + l.priceDzd * l.qty, 0),
      add,
      setQty,
      remove,
      clear,
    }),
    [lines, add, setQty, remove, clear],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartApi {
  const api = useContext(CartContext);
  if (!api) throw new Error("useCart doit être utilisé sous <CartProvider>.");
  return api;
}
