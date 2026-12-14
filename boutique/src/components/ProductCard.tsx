import Image from "next/image";
import Link from "next/link";

import { CardAddButton } from "./CardAddButton";
import { pick, type Product } from "@/lib/catalog/types";
import { formatRange } from "@/lib/money";
import { path, type Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n";

export function productImage(stem: string): string {
  // Les photos envoyées depuis l'admin arrivent en URL absolue ; ceux du catalogue figé
  // sont des noms de fichiers posés dans /public/media/products.
  return stem.startsWith("http") ? stem : `/media/products/${stem}.webp`;
}

export function ProductCard({
  product,
  locale,
  t,
  priority = false,
}: {
  product: Product;
  locale: Locale;
  t: Dictionary;
  priority?: boolean;
}) {
  const cover = product.images[0];
  const motifs = product.variants.length;

  return (
    <article className="product-card group">
      <Link href={path(locale, `p/${product.slug}`)} className="block">
        <div className="product-frame aspect-[4/5]">
          {cover ? (
            <Image
              src={productImage(cover)}
              alt={pick(product.name, locale)}
              fill
              sizes="(max-width: 640px) 45vw, (max-width: 1024px) 32vw, 24vw"
              className="object-cover"
              priority={priority}
            />
          ) : null}

          {product.orthopedic ? (
            <span className="t-meta absolute start-3 top-3 rounded-full bg-white/95 px-3 py-1 font-semibold text-vertex-700 shadow-sm">
              {t.product.orthopedic}
            </span>
          ) : null}

          {product.outOfStock ? (
            <span className="t-meta absolute end-3 top-3 rounded-full bg-ink-900/90 px-3 py-1 font-semibold text-white">
              {t.product.outOfStock}
            </span>
          ) : null}

          <span className="price-stamp t-meta t-mono absolute bottom-3 end-3">
            {formatRange(product.priceMinDzd, product.priceMaxDzd, locale)}
          </span>

          {/* L'ajout rapide, en face du prix. Premier motif du produit. */}
          {!product.outOfStock && product.variants[0] ? (
            <CardAddButton
              label={t.cart.addToCart}
              line={{
                ref: product.ref,
                sku: product.variants[0].sku,
                name: pick(product.name, locale),
                motif: pick(product.variants[0].motif, locale),
                priceDzd: product.variants[0].priceDzd,
                image: product.images[0] ?? "",
                slug: product.slug,
              }}
            />
          ) : null}
        </div>

        <h3 className="t-strong mt-4 text-ink-900 group-hover:text-vertex-600">
          {pick(product.name, locale)}
        </h3>
      </Link>

      <p className="t-meta mt-1 text-ink-500">
        {motifs > 1 ? (
          <>
            {motifs} {t.product.motifs.toLowerCase()}
          </>
        ) : (
          <span className="t-mono">{product.ref.toUpperCase()}</span>
        )}
      </p>
    </article>
  );
}
