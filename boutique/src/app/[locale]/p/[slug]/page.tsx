import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { ProductCard, productImage } from "@/components/ProductCard";
import { ProductViewer } from "@/components/ProductViewer";
import { Badge, ButtonAnchor, Fact, Label, Section } from "@/components/ui";
import { getCatalog, getProduct, getProducts } from "@/lib/catalog";
import { pick } from "@/lib/catalog/types";
import { formatDzd } from "@/lib/money";
import { formatPhone, getCompany } from "@/lib/site";
import { getDictionary } from "@/i18n";
import { isLocale, locales, path, SITE_URL, type Locale } from "@/i18n/config";

export async function generateStaticParams() {
  const products = await getProducts();
  return locales.flatMap((locale) => products.map((p) => ({ locale, slug: p.slug })));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!isLocale(locale)) return {};
  const product = await getProduct(slug);
  if (!product) return {};

  const name = pick(product.name, locale);
  const description = pick(product.description, locale).slice(0, 300);

  return {
    title: name,
    description,
    alternates: {
      canonical: `/${locale}/p/${slug}`,
      languages: Object.fromEntries(locales.map((l) => [l, `/${l}/p/${slug}`])),
    },
    openGraph: {
      type: "website",
      title: name,
      description,
      images: product.images[0] ? [{ url: productImage(product.images[0]), alt: name }] : undefined,
    },
  };
}

export default async function ProductPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const company = await getCompany();
  const { locale, slug } = await params;
  if (!isLocale(locale)) notFound();
  const typed = locale as Locale;
  const t = await getDictionary(typed);

  const product = await getProduct(slug);
  if (!product) notFound();

  const { products, categories } = await getCatalog();
  const category = categories.find((c) => c.id === product.category);
  const related = products
    .filter((p) => p.category === product.category && p.ref !== product.ref)
    .slice(0, 4);

  // Le balisage Schema.org : le produit, ses photos et sa fourchette de prix.
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: pick(product.name, typed),
    description: pick(product.description, typed),
    sku: product.variants[0]?.sku ?? product.ref,
    brand: { "@type": "Brand", name: company.brand },
    image: product.images.slice(0, 6).map((i) => `${SITE_URL}${productImage(i)}`),
    offers: {
      "@type": "AggregateOffer",
      priceCurrency: "DZD",
      lowPrice: product.priceMinDzd,
      highPrice: product.priceMaxDzd,
      offerCount: product.variants.length,
      availability: product.outOfStock
        ? "https://schema.org/OutOfStock"
        : "https://schema.org/InStock",
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <div className="bg-paper pt-10">
        <div className="shell-wide">
        <nav
          aria-label="fil d'ariane"
          className="t-meta flex flex-wrap items-center gap-2 text-ink-500"
        >
          <Link href={path(typed, "catalogue")} className="link-underline hover:text-ink-900">
            {t.nav.catalogue}
          </Link>
          {category ? (
            <>
              <span aria-hidden="true">/</span>
              <Link
                href={path(typed, `catalogue?famille=${category.id}`)}
                className="link-underline hover:text-ink-900"
              >
                {pick(category.name, typed)}
              </Link>
            </>
          ) : null}
        </nav>
        </div>
      </div>

      <div className="bg-paper">
        <div className="shell-wide py-10 md:py-14">
        <ProductViewer
          product={product}
          locale={typed}
          labels={{
            motifs: t.product.motifs,
            oneMotif: t.product.oneMotif,
            photo: t.product.photo,
            gallery: t.product.gallery,
            outOfStock: t.product.outOfStock,
            reference: t.product.reference,
            addToCart: t.cart.addToCart,
            added: t.cart.added,
            viewCart: t.cart.viewCart,
            qty: t.cart.qty,
            inStock: t.product.inStock,
            reassurance: t.product.reassurance,
          }}
        />
        </div>
      </div>

      {/* ---------- Description et caractéristiques ---------- */}
      <Section tone="cream">
        <div className="shell-wide grid gap-12 lg:grid-cols-[1.3fr_1fr] lg:gap-20">
          <div>
            <Label>{t.product.description}</Label>
            {/* Le pavé d'origine est découpé en phrases : une liste se
                parcourt d'un coup d'œil, un paragraphe se lit — et personne
                ne lit sur une fiche produit. */}
            <ul className="mt-6 max-w-2xl space-y-3">
              {pick(product.description, typed)
                .split(/(?<=[.!؟?])\s+/)
                .filter((sentence) => sentence.trim().length > 0)
                .map((sentence) => (
                  <li key={sentence} className="t-body flex gap-3 text-ink-700">
                    <span className="mt-2.5 inline-block h-[6px] w-[6px] shrink-0 rotate-45 bg-gold-400" />
                    {sentence.trim()}
                  </li>
                ))}
            </ul>

            <div className="mt-8 flex flex-wrap gap-2">
              {product.orthopedic ? <Badge tone="red">{t.product.orthopedic}</Badge> : null}
              {product.level ? <Badge>{t.levels[product.level]}</Badge> : null}
              {category ? <Badge tone="ink">{pick(category.name, typed)}</Badge> : null}
            </div>

            {product.orthopedic ? (
              <p className="t-body mt-6 max-w-xl border-s-2 border-vertex-500 ps-5 text-ink-700">
                {t.product.orthopedicNote}
              </p>
            ) : null}
          </div>

          <div>
            <Label>{t.product.details}</Label>
            <dl className="mt-6">
              <Fact term={t.product.reference}>
                <span className="t-mono">{product.ref.toUpperCase()}</span>
              </Fact>
              {category ? <Fact term={t.product.family}>{pick(category.name, typed)}</Fact> : null}
              {product.level ? <Fact term={t.product.level}>{t.levels[product.level]}</Fact> : null}
              <Fact term={t.product.motifs}>{product.variants.length}</Fact>
              <Fact term={t.product.priceFrom}>
                <span className="t-mono">{formatDzd(product.priceMinDzd, typed)}</span>
              </Fact>
              {product.colors.length ? (
                <Fact term={t.product.colors}>{product.colors.join(", ")}</Fact>
              ) : null}
              {product.ages.length ? (
                <Fact term={t.product.ages}>{product.ages.join(", ")}</Fact>
              ) : null}
            </dl>
          </div>
        </div>
      </Section>

      {/* ---------- Comment l'obtenir ---------- */}
      <Section tone="ink">
        <div className="shell-wide grid items-center gap-10 lg:grid-cols-[1.2fr_1fr]">
          <div>
            <h2 className="t-title text-white">{t.product.orderTitle}</h2>
            <p className="t-body mt-4 max-w-xl text-ink-400">{t.product.orderLead}</p>
          </div>
          <div className="flex flex-wrap gap-3 lg:justify-end">
            <ButtonAnchor href={`tel:${company.phones[0]}`} variant="light">
              {t.product.call} · <span className="t-mono">{formatPhone(company.phones[0])}</span>
            </ButtonAnchor>
            <ButtonAnchor
              href={`mailto:${company.email}?subject=${encodeURIComponent(`${company.brand} ${product.ref.toUpperCase()}`)}`}
              variant="outline"
              className="!border-ink-700 !text-ink-200 hover:!border-white"
            >
              {t.product.email}
            </ButtonAnchor>
          </div>
        </div>
      </Section>

      {/* ---------- La même famille ---------- */}
      {related.length ? (
        <Section>
          <div className="shell-wide">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <h2 className="t-title">{t.product.related}</h2>
              <Link
                href={path(typed, `catalogue?famille=${product.category}`)}
                className="link-underline t-strong ms-auto"
              >
                {t.home.seeAll}
              </Link>
            </div>
            <ul className="mt-10 grid grid-cols-2 gap-x-5 gap-y-12 lg:grid-cols-4">
              {related.map((p) => (
                <li key={p.ref}>
                  <ProductCard product={p} locale={typed} t={t} />
                </li>
              ))}
            </ul>
          </div>
        </Section>
      ) : null}

      {/* Reserve la hauteur de la barre d'achat fixe sur telephone. */}
      <div aria-hidden="true" className="h-20 lg:hidden" />
    </>
  );
}
