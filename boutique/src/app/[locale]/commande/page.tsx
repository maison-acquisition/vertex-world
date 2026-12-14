import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { CheckoutForm } from "@/components/CheckoutForm";
import { Label } from "@/components/ui";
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
  return { title: t.checkout.title, robots: { index: false } };
}

export default async function CommandePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const typed = locale as Locale;
  const t = await getDictionary(typed);

  return (
    <div className="shell-wide pb-24 pt-14 md:pt-16">
      <Label>{t.nav.cart}</Label>
      <h1 className="t-display mt-5">{t.checkout.title}</h1>
      <p className="t-body mt-5 max-w-2xl text-ink-600">{t.checkout.lead}</p>
      <div className="mt-12">
        <CheckoutForm locale={typed} t={t} />
      </div>
    </div>
  );
}
