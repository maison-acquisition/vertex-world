import Image from "next/image";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { getDictionary } from "@/i18n";
import { getMedia } from "@/lib/admin";
import { isLocale, path, type Locale } from "@/i18n/config";
import { ButtonLink, Label, PageHero, Section } from "@/components/ui";
import { BreadcrumbJsonLd } from "@/components/JsonLd";
import { company } from "@/lib/site";

type Params = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const t = await getDictionary(locale);
  return {
    title: t.meta.marque.title,
    description: t.meta.marque.description,
    alternates: { canonical: `/${locale}/marque` },
    openGraph: { title: t.meta.marque.title, description: t.meta.marque.description },
  };
}

export default async function BrandPage({ params }: Params) {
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
          { name: t.nav.marque, href: "marque" },
        ]}
      />

      <PageHero label={t.marque.label} title={t.marque.title} lead={t.marque.lead} />

      {/* Frise chronologique */}
      <Section>
        <div className="shell">
          <div data-reveal>
            <Label>{t.marque.timelineLabel}</Label>
          </div>

          <ol data-reveal="stagger" className="mt-10 grid gap-y-2">
            {t.marque.timeline.map((step, i) => (
              <li
                key={step.year}
                className="grid gap-4 border-t border-ink-200 py-8 md:grid-cols-[auto_1fr] md:gap-12"
              >
                <div className="flex items-baseline gap-4 md:w-72">
                  <span
                    aria-hidden="true"
                    className="font-display t-meta font-bold text-ink-400"
                  >
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <span className="font-display t-title font-extrabold tracking-tight text-vertex-500">
                    {step.year}
                  </span>
                </div>
                <div className="max-w-2xl">
                  <h2 className="t-strong">{step.title}</h2>
                  <p className="t-body mt-2.5 text-pretty">{step.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </Section>

      {/* Le fondateur et le groupe : posés sur une feuille de cahier à
          carreaux, le logo en tête de page (demande du client, 20/10/2026). */}
      <Section tone="cream">
        <div className="shell">
         <div data-reveal className="paper-sheet relative pb-10 pe-6 ps-14 pt-20 sm:pe-10 md:pb-14 md:pe-14 md:ps-24 md:pt-24">
          <Image
            src="/brand/logo.png"
            alt=""
            width={512}
            height={487}
            className="absolute left-1/2 top-6 h-10 w-auto -translate-x-1/2 md:top-8 md:h-12"
          />
          <div className="relative grid items-center gap-12 lg:grid-cols-2 lg:gap-16">
          <div className="relative aspect-[4/3] overflow-hidden rounded-[14px] shadow-[0_10px_30px_-18px_rgba(22,19,15,0.55)]">
            <Image
              src={M("/media/marque-plumier.webp")}
              alt=""
              fill
              sizes="(max-width: 1024px) 92vw, 46vw"
              className="object-cover"
            />
          </div>
          <dl data-reveal="stagger" className="grid gap-6 sm:grid-cols-2">
            {[
              { k: t.home.stats[0].label, v: String(company.founded) },
              { k: t.marque.timeline[2].title, v: String(company.industrialSince) },
              { k: t.home.stats[1].label, v: String(company.countries) },
              { k: t.home.stats[2].label, v: String(company.branches) },
            ].map((item) => (
              <div key={item.k} className="border-t border-ink-300 pt-4">
                <dt className="t-meta font-semibold text-ink-600">{item.k}</dt>
                <dd className="mt-1 font-display t-title font-extrabold tracking-tight">
                  {item.v}
                </dd>
              </div>
            ))}
            <div className="border-t border-ink-300 pt-4 sm:col-span-2">
              <dt className="t-meta font-semibold text-ink-600">
                {company.industrialArm}
              </dt>
              <dd className="t-body mt-1.5">{t.marque.timeline[2].body}</dd>
            </div>
          </dl>
          </div>
         </div>
        </div>
      </Section>

      {/* Valeurs */}
      <Section>
        <div className="shell">
          <div data-reveal className="max-w-2xl">
            <Label>{t.marque.valuesLabel}</Label>
          </div>
          <ul data-reveal="stagger" className="mt-10 grid gap-6 md:grid-cols-2">
            {t.marque.values.map((v) => (
              <li
                key={v.title}
                className="rounded-[var(--radius-card)] border border-ink-200 bg-ink-100/60 p-7"
              >
                <h2 className="t-strong">{v.title}</h2>
                <p className="t-body mt-3 text-pretty">{v.body}</p>
              </li>
            ))}
          </ul>
        </div>
      </Section>

      <Section tone="ink" className="!py-16">
        <div className="shell flex flex-col items-start gap-6 md:flex-row md:items-center md:justify-between">
          <h2 className="t-title max-w-xl text-balance text-white">{t.home.universTitle}</h2>
          <ButtonLink href={path(typed, "univers")} variant="light">
            {t.home.universCta}
          </ButtonLink>
        </div>
      </Section>
    </>
  );
}
