"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { locales, localeMeta, type Locale } from "@/i18n/config";

/**
 * Change de langue sans quitter la page : on remplace le premier segment de
 * l'URL. Une fiche produit reste donc la même fiche d'une langue à l'autre.
 */
export function LocaleSwitch({
  locale,
  label,
  tone = "paper",
}: {
  locale: Locale;
  label: string;
  tone?: "paper" | "dark";
}) {
  const pathname = usePathname() || `/${locale}`;
  const rest = pathname.split("/").slice(2).join("/");

  return (
    <nav aria-label={label} className="flex items-center gap-1">
      {locales.map((l) => {
        const active = l === locale;
        const idle = tone === "dark" ? "text-white/60 hover:text-white" : "text-ink-500 hover:text-ink-900";
        const on = tone === "dark" ? "bg-white text-ink-900" : "bg-ink-900 text-white";
        return (
          <Link
            key={l}
            href={`/${l}${rest ? `/${rest}` : ""}`}
            hrefLang={localeMeta[l].htmlLang}
            aria-current={active ? "true" : undefined}
            className={`t-meta rounded-full px-2.5 py-1 font-semibold uppercase transition-colors ${
              active ? on : idle
            }`}
          >
            {l}
          </Link>
        );
      })}
    </nav>
  );
}
