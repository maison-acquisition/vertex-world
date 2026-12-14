import Image from "next/image";
import Link from "next/link";

import { CardAddButton } from "./CardAddButton";
import { productImage } from "./ProductCard";
import { pick, type Category, type Product } from "@/lib/catalog/types";
import { formatRange } from "@/lib/money";
import { path, type Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n";

/**
 * Les cartes des rails, sur le modèle demandé : la photo, puis sous elle le
 * nom en gras, une ligne descriptive en gris, et le prix en gras.
 */

export function RailProductCard({
  product,
  locale,
  t,
}: {
  product: Product;
  locale: Locale;
  t: Dictionary;
}) {
  const cover = product.images[0];
  // La ligne descriptive : ce qui distingue vraiment deux modèles.
  const details = [
    product.variants.length > 1 ? `${product.variants.length} ${t.product.motifs.toLowerCase()}` : null,
    product.level ? t.levels[product.level] : null,
    product.orthopedic ? t.product.orthopedic.toLowerCase() : null,
  ].filter(Boolean);

  return (
    <li style={{ scrollSnapAlign: "start" }}>
      <Link href={path(locale, `p/${product.slug}`)} className="product-card group block">
        <div className="product-frame aspect-square">
          {cover ? (
            <Image
              src={productImage(cover)}
              alt={pick(product.name, locale)}
              fill
              sizes="(max-width: 640px) 60vw, (max-width: 1024px) 38vw, 19vw"
              className="object-cover"
            />
          ) : null}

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

        <p className="t-strong mt-4 group-hover:text-vertex-600">{pick(product.name, locale)}</p>
        <p className="t-meta mt-1 text-ink-500">{details.join(", ")}</p>
        <p className="t-strong t-mono mt-2">
          {formatRange(product.priceMinDzd, product.priceMaxDzd, locale)}
        </p>
      </Link>
    </li>
  );
}

export function RailCategoryCard({
  category,
  cover,
  locale,
  t,
}: {
  category: Category;
  cover?: string;
  locale: Locale;
  t: Dictionary;
}) {
  return (
    <li style={{ scrollSnapAlign: "start" }}>
      <Link href={path(locale, `catalogue?famille=${category.id}`)} className="product-card group block">
        <div className="product-frame aspect-square">
          {cover ? (
            <Image
              src={productImage(cover)}
              alt=""
              fill
              sizes="(max-width: 640px) 60vw, (max-width: 1024px) 38vw, 19vw"
              className="object-cover"
            />
          ) : null}
        </div>

        <p className="t-strong mt-4 group-hover:text-vertex-600">{pick(category.name, locale)}</p>
        <p className="t-meta mt-1 text-ink-500">
          {category.count} {category.count > 1 ? t.catalogue.results : t.catalogue.result}
        </p>
      </Link>
    </li>
  );
}
