import Image from "next/image";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { getDictionary } from "@/i18n";
import { getMedia } from "@/lib/admin";
import { isLocale, path, type Locale } from "@/i18n/config";
import { ButtonLink, Label, PageHero, Section } from "@/components/ui";
import { BreadcrumbJsonLd } from "@/components/JsonLd";

type Params = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const t = await getDictionary(locale);
  return {
    title: t.meta.qualite.title,
    description: t.meta.qualite.description,
    alternates: { canonical: `/${locale}/qualite` },
    openGraph: { title: t.meta.qualite.title, description: t.meta.qualite.description },
  };
}

export default async function QualityPage({ params }: Params) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const typed = locale as Locale;
  const t = await getDictionary(typed);
  const M = await getMedia();

  return (
    <>
      <BreadcrumbJsonLd
        locale={typed}
        trail={[
          { name: t.nav.home, href: "" },
          { name: t.nav.qualite, href: "qualite" },
        ]}
      />

      <PageHero label={t.qualite.label} title={t.qualite.title} lead={t.qualite.lead} />

      <Section>
        <div className="shell">
          <ul data-reveal="stagger" className="grid gap-x-10 gap-y-12 md:grid-cols-2">
            {t.qualite.pillars.map((p, i) => (
              <li key={p.title}>
                <span
                  aria-hidden="true"
                  className="grid h-11 w-11 place-items-center rounded-full bg-vertex-500 font-display t-meta font-bold text-white"
                >
                  {String(i + 1).padStart(2, "0")}
                </span>
                <h2 className="t-strong mt-5">{p.title}</h2>
                <p className="t-body mt-3 max-w-lg text-pretty">{p.body}</p>
              </li>
            ))}
          </ul>
        </div>
      </Section>

      {/* Ergonomie du dos */}
      <Section tone="ink">
        <div className="shell grid items-center gap-12 lg:grid-cols-2 lg:gap-20">
          <div data-reveal>
            <Label className="!text-gold-400">{t.qualite.label}</Label>
            <h2 className="t-title mt-5 text-balance text-white">{t.qualite.ergoTitle}</h2>
            <p className="t-body font-medium mt-6 text-pretty !text-ink-300">{t.qualite.ergoBody}</p>
            <ButtonLink href={path(typed, "univers")} variant="light" className="mt-8">
              {t.home.universCta}
            </ButtonLink>
          </div>
          <div
            data-reveal
            className="relative aspect-[4/3] overflow-hidden rounded-[24px] bg-white"
          >
            <Image
              src={M("/media/qualite-sangle.webp")}
              alt=""
              fill
              sizes="(max-width: 1024px) 92vw, 44vw"
              className="object-cover"
            />
          </div>
        </div>
      </Section>
    </>
  );
}
