import Image from "next/image";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { getDictionary } from "@/i18n";
import { getMedia } from "@/lib/admin";
import { isLocale, SHOP_URL, type Locale } from "@/i18n/config";
import { ButtonAnchor, Label, PageHero, Section } from "@/components/ui";
import { CompassCircle, DrawnFrame, DrawnSequence, Highlight } from "@/components/Drawn";
import { BreadcrumbJsonLd } from "@/components/JsonLd";

type Params = { params: Promise<{ locale: string }> };

const categoryImagesBase: Record<string, string> = {
  bagagerie: "/media/cat-bagagerie.webp",
  tabliers: "/media/cat-tabliers.webp",
  coloriage: "/media/cat-coloriage.webp",
  peinture: "/media/cat-peinture.webp",
  modelage: "/media/cat-modelage.webp",
  ecriture: "/media/gamme-v710.webp",
  correction: "/media/cat-dessin-correction.webp",
  tracage: "/media/cat-tracage.webp",
  cahiers: "/media/cat-notebook.webp",
  couvertures: "/media/cat-couverture.webp",
};

/* Les familles sans photo du client : une illustration posée sur le papier
   de marque, au même format que les photos (la grille garde son rythme). */
const categoryArt: Record<string, string> = {
  "taille-crayons": "/media/icons/taille-crayons.svg",
  papiers: "/media/icons/papiers.svg",
  collage: "/media/icons/collage.svg",
  registres: "/media/icons/registres.svg",
};

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const t = await getDictionary(locale);
  return {
    title: t.meta.univers.title,
    description: t.meta.univers.description,
    alternates: { canonical: `/${locale}/univers` },
    openGraph: { title: t.meta.univers.title, description: t.meta.univers.description },
  };
}

export default async function UniversPage({ params }: Params) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const typed = locale as Locale;
  const t = await getDictionary(typed);
  const M = await getMedia();
  const categoryImages = M.map(categoryImagesBase);

  return (
    <>
      <BreadcrumbJsonLd
        locale={typed}
        trail={[
          { name: t.nav.home, href: "" },
          { name: t.nav.univers, href: "univers" },
        ]}
      />

      <PageHero
        label={t.univers.label}
        title={t.univers.title}
        lead={(() => {
          // Le feutre surligne la première proposition du chapô, dans toutes
          // les langues : on coupe au premier signe de ponctuation.
          const lead = t.univers.lead;
          const cut = lead.search(/[,.،—]/);
          if (cut < 8) return lead;
          return (
            <>
              <Highlight>{lead.slice(0, cut)}</Highlight>
              {lead.slice(cut)}
            </>
          );
        })()}
      >
        <div className="mt-8">
          <ButtonAnchor href={SHOP_URL} target="_blank" rel="noopener">
            {t.univers.shopCta}
          </ButtonAnchor>
        </div>
      </PageHero>

      <Section className="overflow-x-clip">
        <div className="shell">
          <DrawnSequence>
          <ul data-reveal="stagger" className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {t.univers.categories.map((c) => {
              const img = categoryImages[c.slug];
              return (
                <li key={c.slug}>
                  <DrawnFrame>
                  <article className="card-lift group flex h-full flex-col overflow-hidden rounded-[var(--radius-card)] border border-ink-200 bg-paper">
                    {img ? (
                      <div className="relative aspect-[4/3] overflow-hidden bg-white">
                        <Image
                          src={img}
                          alt=""
                          fill
                          sizes="(max-width: 640px) 92vw, (max-width: 1024px) 46vw, 30vw"
                          className="object-cover transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.04]"
                        />
                      </div>
                    ) : (
                      <div
                        aria-hidden="true"
                        className="relative grid aspect-[4/3] place-items-center overflow-hidden bg-ink-100"
                      >
                        <div className="chevron-rule absolute inset-x-0 bottom-0 opacity-80" />
                        {categoryArt[c.slug] && (
                          // eslint-disable-next-line @next/next/no-img-element -- SVG statique, rien à optimiser
                          <img
                            src={categoryArt[c.slug]}
                            alt=""
                            width={256}
                            height={256}
                            loading="lazy"
                            className="h-32 w-32 -rotate-6 md:h-36 md:w-36 drop-shadow-[0_14px_18px_rgba(22,19,15,0.18)] transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:rotate-0 group-hover:scale-[1.06]"
                          />
                        )}
                      </div>
                    )}
                    <div className="flex flex-1 flex-col p-6">
                      <span
                        className={`inline-flex w-fit rounded-full px-3 py-1 t-meta font-semibold uppercase tracking-wider ${
                          c.online
                            ? "bg-vertex-50 text-vertex-600"
                            : "bg-ink-100 text-ink-600"
                        }`}
                      >
                        {c.online ? t.univers.shopBadge : t.univers.networkBadge}
                      </span>
                      <h2 className="t-strong mt-3.5">{c.name}</h2>
                      <p className="t-body mt-2 flex-1 !t-meta">{c.body}</p>
                      {c.online && (
                        <a
                          href={SHOP_URL}
                          target="_blank"
                          rel="noopener"
                          className="link-underline mt-4 w-fit t-meta font-semibold text-vertex-500"
                        >
                          {t.univers.shopCta}
                        </a>
                      )}
                    </div>
                  </article>
                  </DrawnFrame>
                </li>
              );
            })}
          </ul>
          </DrawnSequence>
        </div>
      </Section>

      <Section tone="cream">
        <div className="shell">
          <div data-reveal className="max-w-2xl">
            <Label>{t.home.rangesLabel}</Label>
            <h2 className="t-title mt-5 text-balance">{t.univers.rangesTitle}</h2>
          </div>
          <ul data-reveal="stagger" className="mt-11 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {t.univers.ranges.map((r, index) => (
              <li
                key={r.name}
                className="rounded-[var(--radius-card)] bg-paper p-7 shadow-[0_1px_0_rgba(22,19,15,0.06)]"
              >
                <div className="flex items-center gap-4">
                  {/* Le compas trace le cercle du numéro à l'apparition. */}
                  <CompassCircle>{String(index + 1).padStart(2, "0")}</CompassCircle>
                  <h3 className="font-display t-strong font-extrabold tracking-tight">
                    {r.name}
                  </h3>
                </div>
                <p className="t-body mt-3 !t-meta">{r.body}</p>
              </li>
            ))}
          </ul>
        </div>
      </Section>
    </>
  );
}
