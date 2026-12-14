import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { getDictionary } from "@/i18n";
import { isLocale, path, type Locale } from "@/i18n/config";
import { ButtonLink, Label, PageHero, Section } from "@/components/ui";
import { BreadcrumbJsonLd } from "@/components/JsonLd";
import { PlaneCarousel } from "@/components/PlaneCarousel";
import { company } from "@/lib/site";

type Params = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const t = await getDictionary(locale);
  return {
    title: t.meta.international.title,
    description: t.meta.international.description,
    alternates: { canonical: `/${locale}/international` },
    openGraph: {
      title: t.meta.international.title,
      description: t.meta.international.description,
    },
  };
}

export default async function InternationalPage({ params }: Params) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const typed = locale as Locale;
  const t = await getDictionary(typed);

  return (
    <>
      <BreadcrumbJsonLd
        locale={typed}
        trail={[
          { name: t.nav.home, href: "" },
          { name: t.nav.international, href: "international" },
        ]}
      />

      <PageHero
        label={t.international.label}
        title={t.international.title}
        lead={t.international.lead}
      />

      <Section className="!pt-14 md:!pt-16">
        <div className="shell">
          <div data-reveal className="flex flex-wrap items-end justify-between gap-6">
            <Label>{t.international.branchesTitle}</Label>
            <p className="font-display t-meta font-semibold text-ink-500">
              {company.branches} · {company.countries}
            </p>
          </div>
        </div>

        {/* La section signature : plein cadre, pas une petite carte. */}
        <div data-reveal className="mt-8">
          <PlaneCarousel
            branches={t.international.branches}
            labels={{ prev: t.international.prev, next: t.international.next }}
          />
        </div>
      </Section>

      <Section tone="red" className="!py-20">
        <div className="shell grid items-center gap-8 lg:grid-cols-[1.4fr_auto]">
          <div data-reveal>
            <h2 className="t-title max-w-2xl text-balance text-white">
              {t.international.exportTitle}
            </h2>
            <p className="t-body font-medium mt-5 max-w-2xl text-pretty !text-white/85">
              {t.international.exportBody}
            </p>
          </div>
          <div data-reveal>
            <ButtonLink href={path(typed, "contact")} variant="light">
              {t.nav.contact}
            </ButtonLink>
          </div>
        </div>
      </Section>
    </>
  );
}
