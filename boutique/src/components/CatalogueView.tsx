import Link from "next/link";

import { Filters, type FilterOption } from "./Filters";
import { ProductCard } from "./ProductCard";
import { Label } from "./ui";
import {
  LEVEL_IDS,
  MOTIF_THEMES,
  pick,
  type Category,
  type CategoryId,
  type Product,
} from "@/lib/catalog/types";
import { path, type Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n";

/**
 * La vue catalogue, partagée par « tout le catalogue » et par chaque page de
 * catégorie. Le filtrage et le tri se font ici, côté serveur, à partir de
 * l'URL : la grille arrive déjà filtrée dans le HTML.
 */

export type Query = {
  q?: string;
  famille?: string;
  niveau?: string;
  couleur?: string;
  motif?: string;
  prixMin?: string;
  prixMax?: string;
  tri?: string;
};

/** Recherche simple : le nom dans les trois langues, la référence, les motifs. */
function matches(product: Product, needle: string): boolean {
  const haystack = [
    product.ref,
    product.name.fr,
    product.name.en ?? "",
    product.name.ar ?? "",
    ...product.variants.map((v) => v.motif.fr),
  ]
    .join(" ")
    .toLowerCase();
  return needle
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .every((word) => haystack.includes(word));
}

function sortProducts(products: Product[], tri?: string): Product[] {
  const sorted = [...products];
  switch (tri) {
    case "prix-desc":
      return sorted.sort((a, b) => b.priceMinDzd - a.priceMinDzd);
    case "nom":
      return sorted.sort((a, b) => a.name.fr.localeCompare(b.name.fr, "fr"));
    default:
      return sorted.sort((a, b) => a.priceMinDzd - b.priceMinDzd);
  }
}

export function CatalogueView({
  locale,
  t,
  title,
  scope,
  categories,
  query,
  fixedCategory,
}: {
  locale: Locale;
  t: Dictionary;
  title: string;
  /** Les produits du périmètre : tout le catalogue, ou une seule catégorie. */
  scope: Product[];
  categories: Category[];
  query: Query;
  fixedCategory?: CategoryId;
}) {
  const prices = scope.map((p) => p.priceMinDzd);
  const bounds = {
    min: Math.floor(Math.min(...prices, 0) / 100) * 100,
    max: Math.ceil(Math.max(...prices, 1000) / 100) * 100,
  };

  const min = Number(query.prixMin ?? bounds.min);
  const max = Number(query.prixMax ?? bounds.max);

  const filtered = sortProducts(
    scope
      .filter((p) => (query.q ? matches(p, query.q) : true))
      .filter((p) => (query.famille && !fixedCategory ? p.category === query.famille : true))
      .filter((p) => (query.niveau ? p.level === query.niveau : true))
      .filter((p) => (query.couleur ? p.colors.includes(query.couleur) : true))
      .filter((p) =>
        query.motif ? p.motifThemes.includes(query.motif as (typeof MOTIF_THEMES)[number]) : true,
      )
      .filter((p) => p.priceMinDzd >= min && p.priceMinDzd <= max),
    query.tri,
  );

  // Les compteurs des filtres sont calculés sur le périmètre, pas sur le
  // résultat : sinon les options disparaissent au fur et à mesure des clics.
  const levelOptions: FilterOption[] = LEVEL_IDS.map((id) => ({
    id,
    label: t.levels[id],
    count: scope.filter((p) => p.level === id).length,
  })).filter((o) => o.count > 0);

  const colorOptions: FilterOption[] = [...new Set(scope.flatMap((p) => p.colors))]
    .sort((a, b) => a.localeCompare(b, "fr"))
    .map((color) => ({
      id: color,
      label: color.charAt(0).toUpperCase() + color.slice(1),
      count: scope.filter((p) => p.colors.includes(color)).length,
    }));

  const motifOptions: FilterOption[] = MOTIF_THEMES.map((theme) => ({
    id: theme,
    label: t.filters.motifs[theme],
    count: scope.filter((p) => p.motifThemes.includes(theme)).length,
  })).filter((o) => o.count > 0);

  const categoryOptions: FilterOption[] | undefined = fixedCategory
    ? undefined
    : categories.map((c) => ({
        id: c.id,
        label: pick(c.name, locale),
        count: scope.filter((p) => p.category === c.id).length,
      }));

  return (
    <>
      <div className="shell-wide pb-8 pt-14 md:pt-16">
        <Label>{fixedCategory ? t.nav.catalogue : t.nav.allCategories}</Label>
        <h1 className="t-display mt-5">{title}</h1>
        {query.q ? (
          <p className="t-meta mt-4 text-ink-500">
            <span className="t-mono">« {query.q} »</span>
          </p>
        ) : null}
      </div>

      <div className="sticky-filters border-y border-ink-200 bg-paper/95 backdrop-blur">
        <div className="shell-wide py-4">
          <Filters
            t={t}
            groups={{
              category: categoryOptions,
              level: levelOptions,
              color: colorOptions,
              motif: motifOptions,
            }}
            bounds={bounds}
            total={filtered.length}
          />
        </div>
      </div>

      <div className="shell-wide py-12 md:py-16">
        {filtered.length === 0 ? (
          <div className="border-t border-ink-200 pt-14 text-center">
            <p className="t-title">{t.catalogue.empty}</p>
            <Link
              href={path(locale, fixedCategory ? `catalogue?famille=${fixedCategory}` : "catalogue")}
              className="t-strong mt-7 inline-flex rounded-full bg-ink-900 px-7 py-4 text-white"
            >
              {t.catalogue.emptyAction}
            </Link>
          </div>
        ) : (
          <ul className="grid grid-cols-2 gap-x-4 gap-y-12 sm:gap-x-5 lg:grid-cols-3 xl:grid-cols-4">
            {filtered.map((product, index) => (
              <li key={product.ref}>
                <ProductCard product={product} locale={locale} t={t} priority={index < 4} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
