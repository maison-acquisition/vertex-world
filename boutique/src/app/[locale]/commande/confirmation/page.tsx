import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { formatDzd } from "@/lib/money";
import { getDictionary } from "@/i18n";
import { isLocale, path, type Locale } from "@/i18n/config";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const t = await getDictionary(locale);
  return { title: t.checkout.successTitle, robots: { index: false } };
}

export default async function ConfirmationPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ n?: string; t?: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const typed = locale as Locale;
  const t = await getDictionary(typed);
  const query = await searchParams;

  const numero = String(query.n || "");
  const totalCents = Number(query.t || 0);
  if (!numero) notFound();

  return (
    <div className="shell flex min-h-[60vh] flex-col items-center justify-center py-24 text-center">
      <span className="grid h-16 w-16 place-items-center rounded-full bg-vertex-500 text-3xl text-white">
        ✓
      </span>
      <h1 className="t-display mt-8">{t.checkout.successTitle}</h1>
      <p className="t-body mt-5 max-w-lg text-ink-600">{t.checkout.successLead}</p>

      <dl className="mt-10 w-full max-w-sm rounded-[var(--radius-card)] border border-ink-200 bg-white p-8 text-start">
        <div className="flex items-baseline justify-between">
          <dt className="t-label !text-ink-500">{t.checkout.successNumber}</dt>
          <dd className="t-strong t-mono">{numero}</dd>
        </div>
        {totalCents > 0 ? (
          <div className="mt-4 flex items-baseline justify-between border-t border-ink-200 pt-4">
            <dt className="t-label !text-ink-500">{t.checkout.successTotal}</dt>
            <dd className="t-title t-mono">{formatDzd(totalCents / 100, typed)}</dd>
          </div>
        ) : null}
      </dl>

      <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
        <Link
          href={path(typed, "compte")}
          className="t-strong inline-flex rounded-full bg-ink-900 px-7 py-4 text-white"
        >
          {t.checkout.myOrders}
        </Link>
        <Link
          href={path(typed, "")}
          className="t-strong inline-flex rounded-full border border-ink-300 px-7 py-4 hover:border-ink-900"
        >
          {t.checkout.backHome}
        </Link>
      </div>
    </div>
  );
}
