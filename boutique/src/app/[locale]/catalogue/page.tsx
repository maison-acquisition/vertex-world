import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { CatalogueView, type Query } from "@/components/CatalogueView";
import { getCatalog } from "@/lib/catalog";
import { getDictionary } from "@/i18n";
import { isLocale, type Locale } from "@/i18n/config";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const t = await getDictionary(locale);
  return {
    title: t.meta.catalogue.title,
    description: t.meta.catalogue.description,
    alternates: { canonical: `/${locale}/catalogue` },
  };
}

export default async function CataloguePage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Query>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const typed = locale as Locale;
  const t = await getDictionary(typed);
  const query = await searchParams;
  const { products, categories } = await getCatalog();

  return (
    <CatalogueView
      locale={typed}
      t={t}
      title={t.catalogue.title}
      scope={products}
      categories={categories}
      query={query}
    />
  );
}
