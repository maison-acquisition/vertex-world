import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { getDictionary } from "@/i18n";
import { getCompany } from "@/lib/site";
import { isLocale, type Locale } from "@/i18n/config";
import { PageHero, Section } from "@/components/ui";
import { BreadcrumbJsonLd } from "@/components/JsonLd";
import { ResellerForm } from "@/components/ResellerForm";

type Params = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const t = await getDictionary(locale);
  return {
    title: t.meta.revendeurs.title,
    description: t.meta.revendeurs.description,
    alternates: { canonical: `/${locale}/revendeurs` },
    openGraph: { title: t.meta.revendeurs.title, description: t.meta.revendeurs.description },
  };
}

export default async function ResellersPage({ params }: Params) {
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
          { name: t.nav.revendeurs, href: "revendeurs" },
        ]}
      />

      <PageHero label={t.revendeurs.label} title={t.revendeurs.title} lead={t.revendeurs.lead} />

      {/* Ce que le réseau apporte */}
      <Section>
        <div className="shell">
          <ul data-reveal="stagger" className="grid gap-6 sm:grid-cols-2">
            {t.revendeurs.benefits.map((benefit, i) => (
              <li
                key={benefit.title}
                className="rounded-[var(--radius-card)] border border-ink-200 bg-ink-100/60 p-7"
              >
                <span aria-hidden="true" className="font-display t-meta font-bold text-vertex-500">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <h2 className="t-strong mt-3">{benefit.title}</h2>
                <p className="t-body mt-3 text-pretty">{benefit.body}</p>
              </li>
            ))}
          </ul>
        </div>
      </Section>

      {/* La demande de conditions */}
      <Section tone="cream">
        <div className="shell max-w-3xl">
          <div data-reveal className="text-center">
            <h2 className="t-title">{t.revendeurs.formTitle}</h2>
            <p className="t-body mx-auto mt-4 max-w-xl text-pretty">{t.revendeurs.formLead}</p>
          </div>
          <div data-reveal className="mt-10">
            <ResellerForm f={t.revendeurs.form} subject={t.revendeurs.formTitle} email={(await getCompany()).email} />
          </div>
        </div>
      </Section>
    </>
  );
}
