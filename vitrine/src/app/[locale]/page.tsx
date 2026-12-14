import Image from "next/image";
import { notFound } from "next/navigation";

import { getDictionary } from "@/i18n";
import { getMedia } from "@/lib/admin";
import { isLocale, path, SHOP_URL, type Locale } from "@/i18n/config";
import { ButtonAnchor, ButtonLink, Label, Section } from "@/components/ui";
import { Rail } from "@/components/Rail";
import { BannerVideo } from "@/components/BannerVideo";

const categoryImagesBase: Record<string, string> = {
  bagagerie: "/media/cat-bagagerie.webp",
  tabliers: "/media/cat-tabliers.webp",
  coloriage: "/media/cat-coloriage.webp",
  peinture: "/media/cat-peinture.webp",
  modelage: "/media/cat-modelage.webp",
  correction: "/media/cat-dessin-correction.webp",
  tracage: "/media/cat-tracage.webp",
  cahiers: "/media/cat-notebook.webp",
  couvertures: "/media/cat-couverture.webp",
};

// Constantes de module : des objets stables, la vidéo ne se recharge pas.
const LANDSCAPEBase = { webm: "/media/banniere-lg.webm", mp4: "/media/banniere-lg.mp4" };
const PORTRAITBase = { webm: "/media/banniere-portrait.webm", mp4: "/media/banniere-portrait.mp4" };

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const typed = locale as Locale;
  const t = await getDictionary(typed);
  const M = await getMedia();
  const categoryImages = M.map(categoryImagesBase);
  const LANDSCAPE = M.map(LANDSCAPEBase);
  const PORTRAIT = M.map(PORTRAITBase);

  const featured = t.univers.categories
    .filter((c) => categoryImages[c.slug])
    .slice(0, 6);

  return (
    <>
      {/* ---------------- Bannière vidéo ---------------- */}
      {/* Cinq secondes du concours de dessin sponsorisé par VERTEX. La vidéo
          est décorative : muette, en boucle, `aria-hidden`, avec un poster qui
          prend le relais si la lecture automatique est refusée. */}
      <section className="banner flex items-end">
        <BannerVideo
          poster={M("/media/banniere-poster.webp")}
          landscape={LANDSCAPE}
          portrait={PORTRAIT}
        />

        <div className="shell relative flex w-full items-center justify-center pb-20 pt-16 md:pb-24 md:pt-20">
          <div className="mx-auto max-w-3xl text-center">
            <p className="t-label !text-gold-400">
              <span className="me-2.5 inline-block h-[7px] w-[7px] -translate-y-[2px] rotate-45 bg-gold-400 align-middle" />
              {t.home.heroLabel}
            </p>

            <h1 className="t-display mt-6 text-balance text-white">
              <span className="text-vertex-400">Vertex,</span> the world of{" "}
              <span className="text-gold-400">stationery.</span>
            </h1>

            <p className="t-body mx-auto mt-6 max-w-xl text-pretty font-medium text-white/85">
              {t.home.heroLead}
            </p>

            <div className="mt-10 flex flex-wrap justify-center gap-3">
              <ButtonAnchor href={SHOP_URL} target="_blank" rel="noopener">
                {t.home.heroCtaShop}
              </ButtonAnchor>
              <ButtonLink
                href={path(typed, "marque")}
                variant="outline"
                className="!border-white/35 !text-white hover:!border-white"
              >
                {t.home.heroCtaBrand}
              </ButtonLink>
            </div>
          </div>
        </div>

        <div className="chevron-rule absolute inset-x-0 bottom-0" />
      </section>



      {/* ---------------- La marque ---------------- */}
      <Section>
        <div className="shell grid items-center gap-12 lg:grid-cols-2 lg:gap-20">
          <div data-reveal className="relative order-2 lg:order-1">
            <div className="relative aspect-[4/3] overflow-hidden rounded-[24px]">
              <Image
                src={M("/media/atelier.webp")}
                alt={t.home.brandImageAlt}
                fill
                sizes="(max-width: 1024px) 92vw, 44vw"
                className="object-cover"
              />
            </div>
          </div>
          <div data-reveal className="order-1 lg:order-2">
            <Label>{t.home.brandLabel}</Label>
            <h2 className="t-title mt-5 text-balance">
              {t.home.brandTitle}
              {/* Le crayon souligne le titre, comme a la main. */}
              <svg
                viewBox="0 0 260 22"
                aria-hidden="true"
                className="pencil-line mt-2 block h-5 w-56 max-w-full"
              >
                <path
                  d="M4 14 C 60 6, 140 20, 252 9"
                  fill="none"
                  stroke="var(--color-gold-500)"
                  strokeWidth="4"
                  strokeLinecap="round"
                />
                <g className="pencil-nib">
                  <path d="M0 0l12 4-8 8z" fill="var(--color-vertex-500)" />
                </g>
              </svg>
            </h2>
            {/* Le texte est volontairement coupe : la suite vit sur sa page. */}
            <p className="t-body mt-6 text-pretty">
              {t.home.brandBody.split(". ").slice(0, 2).join(". ")}.&nbsp;…
            </p>
            <div className="mt-8 flex justify-center lg:justify-start">
              <ButtonLink href={path(typed, "marque")} variant="outline">
                {t.home.brandCta}
              </ButtonLink>
            </div>
          </div>
        </div>
      </Section>

      {/* ---------------- Qualité ---------------- */}
      <Section tone="cream">
        <div className="shell grid items-center gap-12 lg:grid-cols-2 lg:gap-20">
          <div data-reveal>
            <Label>{t.home.qualityLabel}</Label>
            <h2 className="t-title mt-5 text-balance">{t.home.qualityTitle}</h2>
            <p className="t-body font-medium mt-6 text-pretty">{t.home.qualityLead}</p>
            <div className="mt-8 flex justify-center lg:justify-start">
              <ButtonLink href={path(typed, "qualite")} variant="outline">
                {t.home.qualityCta}
              </ButtonLink>
            </div>
          </div>
          <div data-reveal className="relative aspect-[4/3] overflow-hidden rounded-[24px]">
            <Image
              src={M("/media/enfant-cartable-jaune.webp")}
              alt=""
              fill
              sizes="(max-width: 1024px) 92vw, 44vw"
              className="object-cover"
            />
          </div>
        </div>
      </Section>

      {/* ---------------- Univers produits ---------------- */}
      <Section>
        <div className="shell">
          <h2 data-reveal className="t-display text-balance text-center">
            {t.home.universTitle}
          </h2>
        </div>

        <div data-reveal className="shell mt-12">
          <Rail
            title=""
            href={path(typed, "univers")}
            linkLabel={t.home.universCta}
          >
            {featured.map((c) => (
              <li key={c.slug} style={{ scrollSnapAlign: "start" }}>
                <article className="group h-full overflow-hidden rounded-[var(--radius-card)] bg-ink-100">
                  <div className="relative aspect-[4/3] overflow-hidden bg-white">
                    <Image
                      src={categoryImages[c.slug]}
                      alt=""
                      fill
                      sizes="(max-width: 640px) 70vw, (max-width: 1024px) 40vw, 24vw"
                      className="object-cover transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.04]"
                    />
                    {c.online && (
                      <span className="absolute end-3 top-3 rounded-full bg-vertex-500 px-3 py-1 t-meta font-semibold uppercase tracking-wider text-white">
                        {t.univers.shopBadge}
                      </span>
                    )}
                  </div>
                  <div className="p-6">
                    <h3 className="t-strong">{c.name}</h3>
                    <p className="mt-2 t-meta leading-relaxed text-ink-600">{c.body}</p>
                  </div>
                </article>
              </li>
            ))}
          </Rail>
        </div>

        <div data-reveal className="mt-10 flex justify-center">
          <ButtonLink href={path(typed, "univers")}>{t.home.universCta}</ButtonLink>
        </div>
      </Section>

      {/* ---------------- Nos gammes ---------------- */}
      <Section>
        <div className="shell">
          <div data-reveal className="max-w-2xl">
            <Label>{t.home.rangesLabel}</Label>
            <h2 className="t-title mt-5 text-balance">{t.home.rangesTitle}</h2>
            <p className="t-body font-medium mt-5 text-pretty">{t.home.rangesLead}</p>
          </div>

          <div className="mt-12 grid gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
            <div data-reveal className="relative aspect-[4/3] overflow-hidden rounded-[24px] bg-white">
              <Image
                src={M("/media/gamme-runner.webp")}
                alt=""
                fill
                sizes="(max-width: 1024px) 92vw, 40vw"
                className="object-contain p-4"
              />
            </div>

            <ul data-reveal="stagger" className="grid gap-x-8 gap-y-7 sm:grid-cols-2">
              {t.univers.ranges.map((r) => (
                <li key={r.name} className="border-t border-ink-200 pt-4">
                  <h3 className="font-display t-strong font-bold tracking-tight">
                    {r.name}
                  </h3>
                  <p className="t-body mt-1.5 !t-meta">{r.body}</p>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </Section>

      {/* ---------------- Engagement ---------------- */}
      <Section>
        <div className="shell">
          <div data-reveal className="max-w-2xl">
            <Label>{t.home.commitLabel}</Label>
            <h2 className="t-title mt-5 text-balance">{t.home.commitTitle}</h2>
            <p className="t-body font-medium mt-5 text-pretty">{t.home.commitLead}</p>
          </div>
          <div data-reveal="stagger" className="mt-11 grid gap-5 sm:grid-cols-3">
            {[
              M("/media/concours-dessin.webp"),
              M("/media/enfants-table.webp"),
              M("/media/bagagerie-fillette.webp"),
            ].map((src) => (
              <div
                key={src}
                className="relative aspect-[4/5] overflow-hidden rounded-[20px] bg-ink-100"
              >
                <Image
                  src={src}
                  alt=""
                  fill
                  sizes="(max-width: 640px) 92vw, 31vw"
                  className="object-cover"
                />
              </div>
            ))}
          </div>
        </div>
      </Section>

      {/* ---------------- Revendeurs ---------------- */}
      <Section tone="red" className="!py-20 md:!py-24 !pb-20 md:!pb-24">
        <div className="shell grid items-center gap-8 lg:grid-cols-[1.4fr_auto]">
          <div data-reveal>
            <Label className="!text-gold-300">{t.home.resellerLabel}</Label>
            <h2 className="t-title mt-5 max-w-2xl text-balance text-white">
              {t.home.resellerTitle}
            </h2>
            <p className="t-body font-medium mt-5 max-w-2xl text-pretty !text-white/85">
              {t.home.resellerLead}
            </p>
          </div>
          <div data-reveal>
            <ButtonLink href={path(typed, "revendeurs")} variant="light">
              {t.home.resellerCta}
            </ButtonLink>
          </div>
        </div>
      </Section>
    </>
  );
}
