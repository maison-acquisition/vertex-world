import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { getDictionary } from "@/i18n";
import { isLocale, SHOP_URL, type Locale } from "@/i18n/config";
import { ButtonAnchor, Label, PageHero, Section } from "@/components/ui";
import { BreadcrumbJsonLd } from "@/components/JsonLd";
import { formatPhone, getCompany } from "@/lib/site";

type Params = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const t = await getDictionary(locale);
  return {
    title: t.meta.contact.title,
    description: t.meta.contact.description,
    alternates: { canonical: `/${locale}/contact` },
    openGraph: { title: t.meta.contact.title, description: t.meta.contact.description },
  };
}

export default async function ContactPage({ params }: Params) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const typed = locale as Locale;
  const t = await getDictionary(typed);
  const company = await getCompany();

  const { lat, lng } = company.geo;
  // Carte OpenStreetMap : s'affiche sans clé d'API et sans traceur ; le
  // lien à côté ouvre la fiche Google Maps de l'usine.
  const bbox = [lng - 0.012, lat - 0.008, lng + 0.012, lat + 0.008].join("%2C");
  const osm = `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${lat}%2C${lng}`;
  const gmaps = company.mapsUrl;

  const cards = [
    {
      title: t.contact.addressTitle,
      lines: t.contact.address.map((line) => <span key={line}>{line}</span>),
    },
    {
      title: t.contact.phoneTitle,
      lines: company.phones.map((phone) => (
        <a key={phone} href={`tel:${phone}`} dir="ltr" className="link-underline">
          {formatPhone(phone)}
        </a>
      )),
    },
    {
      title: t.contact.emailTitle,
      lines: [
        <a key="email" href={`mailto:${company.email}`} dir="ltr" className="link-underline">
          {company.email}
        </a>,
      ],
    },
    {
      title: t.contact.hoursTitle,
      lines: t.contact.hours.map((line) => <span key={line}>{line}</span>),
    },
  ];

  return (
    <>
      <BreadcrumbJsonLd
        locale={typed}
        trail={[
          { name: t.nav.home, href: "" },
          { name: t.nav.contact, href: "contact" },
        ]}
      />

      <PageHero label={t.contact.label} title={t.contact.title} lead={t.contact.lead} />

      {/* Les coordonnées */}
      <Section>
        <div className="shell">
          <ul data-reveal="stagger" className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {cards.map((card) => (
              <li
                key={card.title}
                className="rounded-[var(--radius-card)] border border-ink-200 bg-ink-100/60 p-7"
              >
                <h2 className="t-label !text-ink-500">{card.title}</h2>
                <p className="t-body mt-4 flex flex-col gap-1.5">{card.lines}</p>
              </li>
            ))}
          </ul>

          {/* Les réseaux sociaux */}
          <div data-reveal className="mt-12 text-center">
            <Label>{t.contact.socialTitle}</Label>
            <ul className="mt-5 flex flex-wrap justify-center gap-x-7 gap-y-3">
              {company.socials.map((social) => (
                <li key={social.name}>
                  <a
                    href={social.url}
                    target="_blank"
                    rel="noopener"
                    className="link-underline t-meta font-semibold"
                  >
                    {social.name}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </Section>

      {/* La carte */}
      <Section tone="cream">
        <div className="shell">
          <div data-reveal className="text-center">
            <h2 className="t-title">{t.contact.mapTitle}</h2>
          </div>
          <div
            data-reveal
            className="mt-10 overflow-hidden rounded-[var(--radius-card)] border border-ink-200"
          >
            <iframe
              src={osm}
              title={t.contact.mapTitle}
              loading="lazy"
              className="h-[24rem] w-full border-0 md:h-[28rem]"
            />
          </div>
          <p data-reveal className="mt-6 text-center">
            <a
              href={gmaps}
              target="_blank"
              rel="noopener noreferrer"
              className="link-underline t-meta font-semibold uppercase tracking-[0.12em]"
            >
              Google Maps
            </a>
          </p>
        </div>
      </Section>

      {/* Commander en ligne */}
      <Section tone="ink" className="!py-16">
        <div className="shell flex flex-col items-center gap-6 text-center">
          <h2 className="t-strong max-w-xl text-white">{t.contact.shopTitle}</h2>
          <p className="t-body max-w-2xl text-pretty text-ink-300">{t.contact.shopBody}</p>
          <ButtonAnchor href={SHOP_URL} target="_blank" rel="noopener" variant="light">
            {t.home.heroCtaShop}
          </ButtonAnchor>
        </div>
      </Section>
    </>
  );
}
