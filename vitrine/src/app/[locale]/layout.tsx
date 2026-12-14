import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import {
  Bricolage_Grotesque,
  IBM_Plex_Mono,
  IBM_Plex_Sans_Arabic,
  Work_Sans,
} from "next/font/google";

import "../globals.css";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { SmoothScroll } from "@/components/SmoothScroll";
import { RevealProvider } from "@/components/Reveal";
import { PageTransition } from "@/components/PageTransition";
import { getDictionary } from "@/i18n";
import { getCompany } from "@/lib/site";
import { isLocale, locales, localeMeta, SITE_URL, type Locale } from "@/i18n/config";
import { OrganizationJsonLd } from "@/components/JsonLd";

const bricolage = Bricolage_Grotesque({
  subsets: ["latin"],
  weight: ["400", "600", "700", "800"],
  variable: "--font-bricolage",
  display: "swap",
});

const work = Work_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-work",
  display: "swap",
});

// Ni la chasse fixe (quelques chiffres) ni l'arabe (une langue sur trois)
// ne sont préchargées : sur une page française ou anglaise elles coûtaient
// ~170 Ko avant le premier affichage. Elles se chargent quand le texte
// qui les utilise apparaît.
const plexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-plex-mono",
  display: "swap",
  preload: false,
});

const plexArabic = IBM_Plex_Sans_Arabic({
  subsets: ["arabic"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-plex-ar",
  display: "swap",
  preload: false,
});

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export const viewport: Viewport = {
  themeColor: "#C40D11",
  width: "device-width",
  initialScale: 1,
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const t = await getDictionary(locale);
  const meta = localeMeta[locale];

  return {
    metadataBase: new URL(SITE_URL),
    title: {
      default: t.meta.home.title,
      template: `%s | ${t.meta.siteName}`,
    },
    description: t.meta.home.description,
    applicationName: t.meta.siteName,
    alternates: {
      canonical: `/${locale}`,
      languages: Object.fromEntries([
        ...locales.map((l) => [localeMeta[l].htmlLang, `/${l}`]),
        ["x-default", "/fr"],
      ]),
    },
    openGraph: {
      type: "website",
      siteName: t.meta.siteName,
      title: t.meta.home.title,
      description: t.meta.home.description,
      url: `/${locale}`,
      locale: meta.ogLocale,
      images: [{ url: "/og.png", width: 1200, height: 630, alt: t.meta.siteName }],
    },
    twitter: {
      card: "summary_large_image",
      title: t.meta.home.title,
      description: t.meta.home.description,
    },
    robots: { index: true, follow: true },
  };
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();

  const typed = locale as Locale;
  const t = await getDictionary(typed);
  const company = await getCompany();
  const { dir, htmlLang } = localeMeta[typed];

  return (
    <html
      lang={htmlLang}
      dir={dir}
      className={`${bricolage.variable} ${work.variable} ${plexArabic.variable} ${plexMono.variable}`}
      suppressHydrationWarning
    >
      <body className="min-h-dvh antialiased">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:absolute focus:start-4 focus:top-4 focus:z-[100] focus:rounded-lg focus:bg-vertex-500 t-meta focus:px-5 focus:py-3 focus:font-semibold focus:text-white"
        >
          {t.nav.skipToContent}
        </a>

        <SmoothScroll />
        <RevealProvider />
        <PageTransition />
        <OrganizationJsonLd locale={typed} />

        <Header locale={typed} t={t} phone={company.phones[0]} />
        <main id="main">{children}</main>
        <Footer locale={typed} t={t} />
      </body>
    </html>
  );
}
