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
import { getCategories } from "@/lib/catalog";
import { CartProvider } from "@/lib/cart";
import { getDictionary } from "@/i18n";
import { isLocale, locales, localeMeta, SITE_URL, type Locale } from "@/i18n/config";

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

const plexArabic = IBM_Plex_Sans_Arabic({
  subsets: ["arabic"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-plex-ar",
  display: "swap",
});

const plexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-plex-mono",
  display: "swap",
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
    title: { default: t.meta.home.title, template: `%s — ${t.meta.siteName}` },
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
    },
    twitter: { card: "summary_large_image" },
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
  const { dir, htmlLang } = localeMeta[typed];
  const categories = await getCategories();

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
          className="sr-only focus:not-sr-only focus:absolute focus:start-4 focus:top-4 focus:z-[100] focus:rounded-lg focus:bg-vertex-500 focus:px-5 focus:py-3 focus:text-sm focus:font-semibold focus:text-white"
        >
          {t.nav.skipToContent}
        </a>

        <CartProvider>
          <Header locale={typed} t={t} categories={categories} />
          <main id="main">{children}</main>
          <Footer locale={typed} t={t} categories={categories} />
        </CartProvider>
      </body>
    </html>
  );
}
