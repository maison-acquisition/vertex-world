"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

import { CartIcon, CashIcon, CloseIcon, SwapIcon, TruckIcon } from "./icons";
import { productImage } from "./ProductCard";
import { useCart } from "@/lib/cart";
import { pick, type Product } from "@/lib/catalog/types";
import { formatDzd } from "@/lib/money";
import { path, type Locale } from "@/i18n/config";

/**
 * La fiche produit, pensée pour l'achat :
 *
 * — le prix et le bouton d'ajout sont les éléments les plus visibles, posés
 *   juste sous le titre, au-dessus de la ligne de flottaison sur écran ;
 * — la quantité recalcule le prix affiché immédiatement, sans rechargement ;
 * — changer de motif change la photo et le prix ;
 * — sur téléphone, une barre fixe en bas d'écran garde prix + bouton sous le
 *   pouce pendant tout le défilement ;
 * — l'ajout confirme sur place (bouton qui acquiesce + lien panier), jamais
 *   de redirection brutale. Aucune animation décorative.
 */
export function ProductViewer({
  product,
  locale,
  labels,
}: {
  product: Product;
  locale: Locale;
  labels: {
    motifs: string;
    oneMotif: string;
    photo: string;
    gallery: string;
    outOfStock: string;
    reference: string;
    addToCart: string;
    added: string;
    viewCart: string;
    qty: string;
    inStock: string;
    reassurance: { delivery: string; cod: string; exchange: string };
  };
}) {
  const { add } = useCart();
  const [variantIndex, setVariantIndex] = useState(0);
  const [imageIndex, setImageIndex] = useState(0);
  const [qty, setQtyState] = useState(1);
  const [confirmed, setConfirmed] = useState(false);
  const [zoomed, setZoomed] = useState(false);
  const [mounted, setMounted] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  /* eslint-disable react-hooks/set-state-in-effect --
     le portail de la barre mobile ne peut exister qu'après le montage */
  useEffect(() => setMounted(true), []);
  /* eslint-enable react-hooks/set-state-in-effect */
  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  // Le zoom se ferme a Echap, comme n'importe quelle boite de dialogue.
  useEffect(() => {
    if (!zoomed) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setZoomed(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [zoomed]);

  const variant = product.variants[variantIndex];
  // Un motif sans photo propre retombe sur celles du produit : mieux vaut une
  // image du bon modèle qu'un cadre vide.
  const images = variant?.images.length ? variant.images : product.images;
  const current = images[Math.min(imageIndex, images.length - 1)];

  const unitPrice = variant?.priceDzd ?? product.priceMinDzd;
  const totalPrice = unitPrice * qty;
  const buyable = Boolean(variant) && !product.outOfStock && !variant?.outOfStock;

  function chooseVariant(index: number) {
    setVariantIndex(index);
    setImageIndex(0);
  }

  function onAdd() {
    if (!variant) return;
    add(
      {
        ref: product.ref,
        sku: variant.sku,
        name: pick(product.name, locale),
        motif: pick(variant.motif, locale),
        priceDzd: variant.priceDzd,
        image: images[0] ?? "",
        slug: product.slug,
      },
      qty,
    );
    setConfirmed(true);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setConfirmed(false), 3000);
  }

  const stepper = (
    <div className="inline-flex items-center rounded-full border border-ink-300 bg-white">
      <button
        type="button"
        onClick={() => setQtyState((q) => Math.max(1, q - 1))}
        aria-label="-1"
        className="grid h-11 w-11 place-items-center rounded-full text-lg hover:bg-ink-100"
      >
        −
      </button>
      <span className="t-strong t-mono w-10 text-center" aria-live="polite">
        {qty}
      </span>
      <button
        type="button"
        onClick={() => setQtyState((q) => Math.min(99, q + 1))}
        aria-label="+1"
        className="grid h-11 w-11 place-items-center rounded-full text-lg hover:bg-ink-100"
      >
        +
      </button>
    </div>
  );

  const addButton = (grow = false) => (
    <button
      type="button"
      onClick={onAdd}
      disabled={!buyable}
      className={`t-strong inline-flex items-center justify-center gap-2.5 rounded-full bg-vertex-500 px-8 py-4 text-white transition-colors hover:bg-vertex-600 active:scale-[0.99] disabled:opacity-50 ${
        grow ? "flex-1" : ""
      }`}
    >
      <CartIcon className="h-5 w-5" />
      {confirmed ? `✓ ${labels.added}` : labels.addToCart}
    </button>
  );

  return (
    <div className="grid gap-10 lg:grid-cols-[1.2fr_1fr] lg:gap-16">
      {/* ---------- Les photos ---------- */}
      <div>
        <button
          type="button"
          onClick={() => current && setZoomed(true)}
          aria-label={labels.photo}
          className="product-frame block aspect-[4/5] w-full cursor-zoom-in"
        >
          {current ? (
            <Image
              key={current}
              src={productImage(current)}
              alt={`${pick(product.name, locale)} — ${variant ? pick(variant.motif, locale) : ""}`}
              fill
              sizes="(max-width: 1024px) 92vw, 48vw"
              className="object-cover"
              priority
            />
          ) : null}

          {product.outOfStock || variant?.outOfStock ? (
            <span className="t-meta absolute end-4 top-4 rounded-full bg-ink-900/90 px-3.5 py-1.5 font-semibold text-white">
              {labels.outOfStock}
            </span>
          ) : null}
        </button>

        {images.length > 1 ? (
          <ul className="rail mt-3" aria-label={labels.gallery}>
            {images.map((image, index) => (
              <li key={image}>
                <button
                  type="button"
                  onClick={() => setImageIndex(index)}
                  aria-label={`${labels.photo} ${index + 1}`}
                  aria-current={index === imageIndex ? "true" : undefined}
                  data-active={index === imageIndex}
                  className="motif-chip relative block h-20 w-20"
                >
                  <Image src={productImage(image)} alt="" fill sizes="80px" className="object-cover" />
                </button>
              </li>
            ))}
          </ul>
        ) : null}
      </div>

      {/* ---------- L'achat d'abord, le reste ensuite ---------- */}
      <div className="lg:sticky lg:top-28 lg:self-start">
        <p className="t-meta text-ink-500">
          {labels.reference} <span className="t-mono">{product.ref.toUpperCase()}</span>
        </p>

        <h1 className="t-title mt-2">{pick(product.name, locale)}</h1>

        {/* Le prix : l'élément le plus visible de la page, recalculé avec la
            quantité. La pastille reprend le rouge/or des cartes. */}
        <p className="mt-5">
          <span
            className="price-stamp t-mono !text-[clamp(1.5rem,1.1rem+1.3vw,2.1rem)] leading-none"
            aria-live="polite"
          >
            {formatDzd(totalPrice, locale)}
          </span>
          {qty > 1 ? (
            <span className="t-meta t-mono ms-3 text-ink-500">
              {qty} × {formatDzd(unitPrice, locale)}
            </span>
          ) : null}
        </p>

        {/* Disponibilité : une ligne, pas un discours. */}
        <p className="t-meta mt-3 font-semibold text-ink-700" aria-live="polite">
          {buyable ? (
            <>
              <span
                aria-hidden="true"
                className="me-1.5 inline-block h-2 w-2 rounded-full bg-[#12A150] align-middle"
              />
              {labels.inStock}
            </>
          ) : (
            <>
              <span
                aria-hidden="true"
                className="me-1.5 inline-block h-2 w-2 rounded-full bg-ink-400 align-middle"
              />
              {labels.outOfStock}
            </>
          )}
        </p>

        {/* Quantité + ajout, au-dessus de la ligne de flottaison. */}
        <div className="mt-5 flex flex-wrap items-center gap-3">
          {stepper}
          {addButton()}
        </div>

        {/* Réassurance : une ligne d'icônes, pas un paragraphe. */}
        <ul className="t-meta mt-5 flex flex-wrap gap-x-5 gap-y-2 text-ink-600">
          <li className="flex items-center gap-1.5">
            <TruckIcon className="h-4 w-4 shrink-0 text-vertex-500" />
            {labels.reassurance.delivery}
          </li>
          <li className="flex items-center gap-1.5">
            <CashIcon className="h-4 w-4 shrink-0 text-vertex-500" />
            {labels.reassurance.cod}
          </li>
          <li className="flex items-center gap-1.5">
            <SwapIcon className="h-4 w-4 shrink-0 text-vertex-500" />
            {labels.reassurance.exchange}
          </li>
        </ul>
        {confirmed ? (
          <p className="t-meta mt-3 font-semibold" aria-live="polite">
            <Link href={path(locale, "panier")} className="link-underline text-vertex-600">
              {labels.viewCart} →
            </Link>
          </p>
        ) : null}

        {/* Les motifs, après l'essentiel. */}
        {product.variants.length > 1 ? (
          <div className="mt-9 border-t border-ink-200 pt-7">
            <h2 className="t-label !text-ink-500">{labels.motifs}</h2>
            <p className="t-strong mt-2">{variant ? pick(variant.motif, locale) : ""}</p>

            <ul className="mt-4 flex flex-wrap gap-2.5">
              {product.variants.map((v, index) => (
                <li key={v.sku}>
                  <button
                    type="button"
                    onClick={() => chooseVariant(index)}
                    title={pick(v.motif, locale)}
                    aria-label={pick(v.motif, locale)}
                    aria-pressed={index === variantIndex}
                    data-active={index === variantIndex}
                    className="motif-chip relative block h-16 w-16"
                  >
                    {v.images[0] ? (
                      <Image
                        src={productImage(v.images[0])}
                        alt=""
                        fill
                        sizes="64px"
                        className="object-cover"
                      />
                    ) : null}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ) : variant ? (
          <div className="mt-9 border-t border-ink-200 pt-7">
            <h2 className="t-label !text-ink-500">{labels.oneMotif}</h2>
            <p className="t-strong mt-2">{pick(variant.motif, locale)}</p>
          </div>
        ) : null}

        <p className="t-meta t-mono mt-7 text-ink-500">{variant?.sku}</p>
      </div>

      {/* ---------- Le zoom plein écran ---------- */}
      {mounted && zoomed && current
        ? createPortal(
            <div
              role="dialog"
              aria-modal="true"
              aria-label={labels.gallery}
              className="fixed inset-0 z-[110] bg-ink-900/95 p-4 md:p-10"
            >
              <button
                type="button"
                onClick={() => setZoomed(false)}
                aria-label={labels.photo}
                className="absolute inset-0 h-full w-full cursor-zoom-out"
              />
              <div className="pointer-events-none relative mx-auto h-full max-w-5xl">
                <Image
                  src={productImage(current)}
                  alt={pick(product.name, locale)}
                  fill
                  sizes="100vw"
                  className="object-contain"
                />
              </div>
              <button
                type="button"
                onClick={() => setZoomed(false)}
                aria-label="Fermer"
                className="absolute end-5 top-5 grid h-12 w-12 place-items-center rounded-full bg-white text-ink-900"
              >
                <CloseIcon />
              </button>
            </div>,
            document.body,
          )
        : null}

      {/* ---------- La barre d'achat fixe, sur téléphone ---------- */}
      {mounted && buyable
        ? createPortal(
            <div className="fixed inset-x-0 bottom-0 z-40 border-t border-ink-200 bg-white p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:hidden">
              <div className="mx-auto flex max-w-xl items-center gap-2.5">
                <span className="price-stamp t-mono shrink-0 !px-2.5 !text-[1.05rem] leading-none">
                  {formatDzd(totalPrice, locale)}
                </span>
                <div className="inline-flex shrink-0 items-center rounded-full border border-ink-300 bg-white">
                  <button
                    type="button"
                    onClick={() => setQtyState((q) => Math.max(1, q - 1))}
                    aria-label="-1"
                    className="grid h-10 w-9 place-items-center rounded-full hover:bg-ink-100"
                  >
                    −
                  </button>
                  <span className="t-meta t-mono w-6 text-center font-semibold">{qty}</span>
                  <button
                    type="button"
                    onClick={() => setQtyState((q) => Math.min(99, q + 1))}
                    aria-label="+1"
                    className="grid h-10 w-9 place-items-center rounded-full hover:bg-ink-100"
                  >
                    +
                  </button>
                </div>
                <button
                  type="button"
                  onClick={onAdd}
                  disabled={!buyable}
                  className="t-meta min-w-0 flex-1 whitespace-nowrap rounded-full bg-vertex-500 px-4 py-3 font-semibold text-white transition-colors hover:bg-vertex-600 active:scale-[0.99] disabled:opacity-50"
                >
                  {confirmed ? "✓" : labels.addToCart}
                </button>
              </div>
            </div>,
            document.body,
          )
        : null}
    </div>
  );
}
