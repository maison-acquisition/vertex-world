"use client";

import Image from "next/image";
import Link from "next/link";

import { productImage } from "./ProductCard";
import { CloseIcon } from "./icons";
import { useCart } from "@/lib/cart";
import { formatDzd } from "@/lib/money";
import { path, type Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n";

/** La page panier : les lignes, les quantités, le sous-total, et le tunnel. */
export function CartView({ locale, t }: { locale: Locale; t: Dictionary }) {
  const { lines, totalDzd, setQty, remove } = useCart();

  if (lines.length === 0) {
    return (
      <div className="border-t border-ink-200 pt-14 text-center">
        <p className="t-title">{t.cart.empty}</p>
        <Link
          href={path(locale, "catalogue")}
          className="t-strong mt-7 inline-flex rounded-full bg-ink-900 px-7 py-4 text-white"
        >
          {t.cart.emptyAction}
        </Link>
      </div>
    );
  }

  return (
    <div className="grid gap-12 lg:grid-cols-[1.5fr_1fr] lg:gap-16">
      <ul>
        {lines.map((line) => (
          <li key={line.sku} className="flex gap-5 border-b border-ink-200 py-6 first:border-t">
            <Link
              href={path(locale, `p/${line.slug}`)}
              className="product-frame relative h-28 w-24 shrink-0"
            >
              {line.image ? (
                <Image src={productImage(line.image)} alt="" fill sizes="96px" className="object-cover" />
              ) : null}
            </Link>

            <div className="flex flex-1 flex-wrap items-start justify-between gap-4">
              <div>
                <Link href={path(locale, `p/${line.slug}`)} className="t-strong hover:text-vertex-600">
                  {line.name}
                </Link>
                <p className="t-meta mt-1 text-ink-500">{line.motif}</p>
                <p className="t-meta t-mono mt-1 text-ink-500">{line.sku}</p>

                <div className="mt-3 inline-flex items-center rounded-full border border-ink-300">
                  <button
                    type="button"
                    onClick={() => setQty(line.sku, line.qty - 1)}
                    aria-label="-1"
                    className="grid h-9 w-9 place-items-center rounded-full hover:bg-ink-100"
                  >
                    −
                  </button>
                  <span className="t-meta t-mono w-8 text-center font-semibold">{line.qty}</span>
                  <button
                    type="button"
                    onClick={() => setQty(line.sku, line.qty + 1)}
                    aria-label="+1"
                    className="grid h-9 w-9 place-items-center rounded-full hover:bg-ink-100"
                  >
                    +
                  </button>
                </div>
              </div>

              <div className="flex flex-col items-end gap-3">
                <p className="t-strong t-mono">{formatDzd(line.priceDzd * line.qty, locale)}</p>
                <button
                  type="button"
                  onClick={() => remove(line.sku)}
                  className="t-meta inline-flex items-center gap-1.5 text-ink-500 hover:text-vertex-600"
                >
                  <CloseIcon className="h-4 w-4" />
                  {t.cart.remove}
                </button>
              </div>
            </div>
          </li>
        ))}
      </ul>

      <aside className="h-fit rounded-[var(--radius-card)] border border-ink-200 bg-white p-8 lg:sticky lg:top-28">
        <div className="flex items-baseline justify-between">
          <span className="t-strong">{t.cart.subtotal}</span>
          <span className="t-title t-mono">{formatDzd(totalDzd, locale)}</span>
        </div>
        <p className="t-meta mt-4 text-ink-500">{t.cart.shippingNote}</p>

        <Link
          href={path(locale, "commande")}
          className="t-strong mt-7 flex justify-center rounded-full bg-vertex-500 px-7 py-4 text-white transition-colors hover:bg-vertex-600"
        >
          {t.cart.checkout}
        </Link>
        <Link
          href={path(locale, "catalogue")}
          className="t-meta mt-4 block text-center font-semibold text-ink-600 underline underline-offset-4"
        >
          {t.cart.continueShopping}
        </Link>
      </aside>
    </div>
  );
}
