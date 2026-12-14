import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { ContactForm } from "@/components/ContactForm";
import { Label, Section } from "@/components/ui";
import { formatPhone, getCompany } from "@/lib/site";
import { getDictionary } from "@/i18n";
import { isLocale, locales, type Locale } from "@/i18n/config";

export async function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const t = await getDictionary(locale);
  return {
    title: t.contact.title,
    description: t.contact.lead,
    alternates: { canonical: `/${locale}/contact` },
  };
}

export default async function ContactPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const company = await getCompany();
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const typed = locale as Locale;
  const t = await getDictionary(typed);

  const { lat, lng } = company.geo;
  // Carte OpenStreetMap : elle s'affiche sans clé d'API et sans traceur. Le
  // lien à côté ouvre la fiche Google Maps de l'usine.
  const bbox = [lng - 0.012, lat - 0.008, lng + 0.012, lat + 0.008].join("%2C");
  const osm = `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${lat}%2C${lng}`;
  const gmaps = company.mapsUrl;

  return (
    <>
      <div className="shell-wide pb-4 pt-14 md:pt-16">
        <Label>{t.nav.contact}</Label>
        <h1 className="t-display mt-5">{t.contact.title}</h1>
        <p className="t-body mt-5 max-w-2xl text-ink-600">{t.contact.lead}</p>
      </div>

      <Section tone="paper" className="!pt-12">
        <div className="shell-wide grid gap-14 lg:grid-cols-[1.15fr_1fr] lg:gap-20">
          <div>
            <h2 className="t-title">{t.contact.formTitle}</h2>
            <div className="mt-8">
              <ContactForm t={t} email={company.email} />
            </div>
          </div>

          <div className="space-y-8">
            <div>
              <h2 className="t-label !text-ink-500">{t.contact.addressTitle}</h2>
              <address className="t-body mt-2 not-italic">
                {company.legalName} — {company.brand}
                <br />
                {company.address.street}
                <br />
                {company.address.locality}, {company.address.postalCode}{" "}
                {company.address.region}
                <br />
                {company.address.countryName}
              </address>
            </div>

            <div>
              <h2 className="t-label !text-ink-500">{t.contact.phoneTitle}</h2>
              <ul className="mt-2 space-y-1">
                {company.phones.map((phone) => (
                  <li key={phone}>
                    <a href={`tel:${phone}`} className="link-underline t-body t-mono">
                      {formatPhone(phone)}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h2 className="t-label !text-ink-500">{t.contact.emailTitle}</h2>
              <p className="mt-2">
                <a href={`mailto:${company.email}`} className="link-underline t-body">
                  {company.email}
                </a>
              </p>
            </div>

            <div>
              <h2 className="t-label !text-ink-500">{t.contact.hoursTitle}</h2>
              <p className="t-body mt-2">{t.footer.hours}</p>
              <p className="t-meta mt-1 text-ink-500">
                {company.hours.closed.join(" · ")} — {t.catalogue.all.toLowerCase()}
              </p>
            </div>
          </div>
        </div>
      </Section>

      <Section tone="cream">
        <div className="shell-wide">
          <div className="flex flex-wrap items-baseline justify-between gap-4">
            <h2 className="t-title">{t.contact.mapTitle}</h2>
            <a
              href={gmaps}
              target="_blank"
              rel="noopener noreferrer"
              className="link-underline t-meta font-semibold uppercase tracking-[0.12em]"
            >
              Google Maps
            </a>
          </div>

          <div className="mt-8 overflow-hidden rounded-[var(--radius-card)] border border-ink-200">
            <iframe
              src={osm}
              title={t.contact.mapAlt}
              loading="lazy"
              className="h-[26rem] w-full border-0"
            />
          </div>
        </div>
      </Section>
    </>
  );
}
