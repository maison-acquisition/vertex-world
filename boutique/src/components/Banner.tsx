import Image from "next/image";
import Link from "next/link";

import type { Dictionary } from "@/i18n";

/**
 * La bannière d'accueil : trois photos de fournitures qui défilent en fondu,
 * un voile, et le slogan.
 *
 * Le défilement est en CSS pur (18 s de cycle, 6 s par photo) : aucun script,
 * et `prefers-reduced-motion` fige la première photo. Le voile est appuyé —
 * les photos sont chargées, sans lui le slogan devient illisible — et porte
 * une pointe de rouge de marque dans l'angle bas-gauche.
 *
 * Photos : Unsplash, licence libre pour usage commercial. À remplacer par de
 * vraies photos VERTEX dès que le client en fournit.
 */
export const BANNER_SLIDES = [
  "/media/banniere-fournitures.webp",
  "/media/banniere-plumier.webp",
  "/media/banniere-crayons.webp",
];

/** `slides` : les photos choisies dans l'admin (par défaut, celles du code). */
export function Banner({ t, slides = BANNER_SLIDES }: { t: Dictionary; slides?: string[] }) {
  return (
    <section className="relative isolate flex min-h-[min(100svh,50rem)] items-end overflow-hidden bg-ink-900">
      {slides.map((src, index) => (
        <Image
          key={src}
          src={src}
          alt=""
          fill
          priority={index === 0}
          sizes="100vw"
          className="banner-slide -z-10 object-cover"
          style={{ animationDelay: `${index * 6}s` }}
        />
      ))}

      {/* Deux voiles : l'un pour le contraste, l'autre pour la couleur. */}
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-[linear-gradient(to_top,rgba(22,19,15,0.94)_0%,rgba(22,19,15,0.74)_45%,rgba(22,19,15,0.58)_100%)]"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-[radial-gradient(85%_65%_at_2%_112%,rgba(196,13,17,0.17),transparent_62%)]"
      />

      <div className="shell-wide w-full pb-40 pt-40 md:pb-56">
        <div className="max-w-3xl md:ms-14 lg:ms-24">
          {/* Le slogan porte les deux couleurs de la marque, et prend un cran
              de plus que le display standard — la variable est surchargée
              localement, le système à quatre tailles reste la règle. */}
          <h1
            className="t-display text-white"
            style={{ "--t-display": "clamp(3rem, 1.6rem + 5.8vw, 6.5rem)" } as React.CSSProperties}
          >
            <span className="text-vertex-400">Vertex,</span> the world of{" "}
            <span className="text-gold-400">stationery.</span>
          </h1>

          <p
            className="t-title mt-7 max-w-2xl font-normal text-white/90"
            style={{ "--t-title": "clamp(1.45rem, 1.05rem + 1.7vw, 2.2rem)" } as React.CSSProperties}
          >
            {t.banner.lead}
          </p>
        </div>
      </div>

      {/* Le fil « Découvrir » descend vers les catégories. */}
      <Link
        href="#categories"
        className="banner-scroll absolute bottom-12 left-1/2 -translate-x-1/2"
      >
        <i aria-hidden="true" />
        {t.banner.discover}
      </Link>
    </section>
  );
}
