import { company as staticCompany, getCompany } from "@/lib/site";
import { getDictionary } from "@/i18n";
import { locales, localeMeta, SHOP_URL, SITE_URL, type Locale } from "@/i18n/config";

function Script({ data }: { data: Record<string, unknown> }) {
  return (
    <script
      type="application/ld+json"
      // Données maîtrisées côté serveur, aucune saisie utilisateur.
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
    />
  );
}

/** Identité de l'organisation + établissement physique + site. */
export async function OrganizationJsonLd({ locale }: { locale: Locale }) {
  const t = await getDictionary(locale);
  const company = await getCompany();

  const organization = {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": `${SITE_URL}/#organization`,
    name: company.brand,
    legalName: company.legalName,
    alternateName: [company.group, "Vertex World", "AL-Aseel"],
    url: SITE_URL,
    logo: `${SITE_URL}/brand/logo.png`,
    description: t.meta.home.description,
    foundingDate: String(company.founded),
    founder: { "@type": "Person", name: company.founder },
    email: company.email,
    telephone: company.phones[0],
    sameAs: [...company.socials.map((s) => s.url), SHOP_URL],
    address: {
      "@type": "PostalAddress",
      streetAddress: company.address.street,
      addressLocality: company.address.locality,
      postalCode: company.address.postalCode,
      addressRegion: company.address.region,
      addressCountry: company.address.country,
    },
    contactPoint: [
      {
        "@type": "ContactPoint",
        telephone: company.phones[0],
        contactType: "customer service",
        areaServed: "DZ",
        availableLanguage: ["fr", "ar", "en"],
      },
    ],
    areaServed: [
      { "@type": "Country", name: "Algeria" },
      { "@type": "Country", name: "Tunisia" },
      { "@type": "Country", name: "Morocco" },
      { "@type": "Country", name: "Jordan" },
      { "@type": "Country", name: "Iraq" },
      { "@type": "Country", name: "United Arab Emirates" },
    ],
    subOrganization: { "@type": "Organization", name: company.industrialArm },
  };

  const place = {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    "@id": `${SITE_URL}/#place`,
    name: `${company.legalName} (${company.brand})`,
    parentOrganization: { "@id": `${SITE_URL}/#organization` },
    image: `${SITE_URL}/brand/logo.png`,
    url: SITE_URL,
    telephone: company.phones[0],
    email: company.email,
    priceRange: "DZD",
    address: organization.address,
    hasMap: company.mapsUrl,
    geo: {
      "@type": "GeoCoordinates",
      latitude: company.geo.lat,
      longitude: company.geo.lng,
    },
    openingHoursSpecification: [
      {
        "@type": "OpeningHoursSpecification",
        dayOfWeek: ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday"],
        opens: "08:30",
        closes: "16:30",
      },
    ],
  };

  const website = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${SITE_URL}/#website`,
    url: SITE_URL,
    name: company.brand,
    inLanguage: locales.map((l) => localeMeta[l].htmlLang),
    publisher: { "@id": `${SITE_URL}/#organization` },
  };

  return (
    <>
      <Script data={organization} />
      <Script data={place} />
      <Script data={website} />
    </>
  );
}

/** Fil d'Ariane structuré, à poser sur chaque page interne. */
export function BreadcrumbJsonLd({
  locale,
  trail,
}: {
  locale: Locale;
  trail: { name: string; href: string }[];
}) {
  const data = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: trail.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.name,
      item: `${SITE_URL}/${locale}${item.href ? `/${item.href}` : ""}`,
    })),
  };
  return <Script data={data} />;
}
