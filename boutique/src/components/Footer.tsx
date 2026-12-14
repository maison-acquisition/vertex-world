import Image from "next/image";
import Link from "next/link";

import { FooterChevron, FooterFill } from "./BrandBands";
import { FbandDock } from "./FbandDock";
import { SOCIAL_ICONS } from "./icons";
import { pick, type Category } from "@/lib/catalog/types";

import { formatPhone, getCompany } from "@/lib/site";
import { path, VITRINE_URL, type Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n";

/** Le numéro affiché sur la fiche Google Maps : le seul confirmé. */

/**
 * Le pied de page, d'après la maquette du client, dessiné en code : bandeau
 * rouge entaillé d'un V argent, puis un fond gris acier avec le logo, trois
 * colonnes de liens, un bloc contact et les réseaux.
 *
 * La maquette prévoyait une inscription à une lettre d'information : aucun
 * envoi n'existe derrière, la place est donc donnée au contact (adresse,
 * téléphone, e-mail) avec un bouton vers la page Contact.
 */
export async function Footer({
  locale,
  t,
  categories,
}: {
  locale: Locale;
  t: Dictionary;
  categories: Category[];
}) {
  // Coordonnées et réseaux : ceux de l'admin (Paramètres), sinon ceux du code.
  const company = await getCompany();
  const PHONE = company.phones.find((p) => p.endsWith("775408638")) ?? company.phones[0];
  const shop = [
    { href: path(locale, "catalogue"), label: t.nav.allCategories },
    ...categories.map((c) => ({ href: path(locale, `catalogue?famille=${c.id}`), label: pick(c.name, locale) })),
  ];

  const brand = [
    { href: `${VITRINE_URL}/${locale}/marque`, label: t.footer.story },
    { href: `${VITRINE_URL}/${locale}/univers`, label: t.footer.universe },
    { href: `${VITRINE_URL}/${locale}/qualite`, label: t.footer.quality },
    { href: `${VITRINE_URL}/${locale}/international`, label: t.footer.international },
    { href: `${VITRINE_URL}/${locale}/revendeurs`, label: t.footer.resellers },
  ];

  const help = [
    { href: path(locale, "compte"), label: t.nav.account },
    { href: path(locale, "compte"), label: t.nav.trackOrder },
    { href: path(locale, "panier"), label: t.nav.cart },
    { href: path(locale, "contact"), label: t.nav.contact },
    { href: path(locale, "conditions-generales"), label: t.footer.cgv },
  ];

  const list = (links: { href: string; label: string }[], external: boolean, className: string) => (
      <ul className={className}>
        {links.map((link) =>
          external ? (
            <li key={link.href}>
              <a href={link.href} className="t-meta text-steel-300 transition-colors hover:text-white">
                {link.label}
              </a>
            </li>
          ) : (
            <li key={`${link.href}-${link.label}`}>
              <Link href={link.href} className="t-meta text-steel-300 transition-colors hover:text-white">
                {link.label}
              </Link>
            </li>
          ),
        )}
      </ul>
  );

  // Téléphone : chaque colonne se replie sous son titre (le pied tient alors
  // dans l'écran sous le grand V) ; sur ordinateur, colonnes ouvertes.
  const column = (title: string, links: { href: string; label: string }[], external = false) => (
    <>
      <details className="group border-b border-steel-700 lg:hidden">
        <summary className="t-strong flex cursor-pointer list-none items-center justify-between py-2 text-white [&::-webkit-details-marker]:hidden">
          {title}
          <svg width="12" height="8" viewBox="0 0 12 8" aria-hidden="true" className="transition-transform group-open:rotate-180">
            <path d="M1 1l5 5 5-5" fill="none" stroke="currentColor" strokeWidth="1.8" />
          </svg>
        </summary>
        {list(links, external, "space-y-2 pb-3")}
      </details>
      <div className="hidden lg:block">
        <h2 className="t-strong text-white">{title}</h2>
        {list(links, external, "mt-4 space-y-2")}
      </div>
    </>
  );

  return (
    <footer className="site-footer relative flex flex-col bg-steel-800 text-steel-300">
      {/* Le bandeau de la maquette : liseré blanc (qui sépare de la
          dernière section), rouge entaillé de la tige argentée, liseré blanc.
          « Clôture » : il vient se loger sous le bandeau de l'en-tête et le
          V du bas complète celui du haut (voir globals.css). */}
      <FbandDock />
      <div aria-hidden="true" className="fband flex flex-col">
        {/* La bande blanche du haut du pied : elle le détache de la dernière
            section ; elle glisse sous l'en-tête et s'efface une fois amarré. */}
        <div className="fband-lisere" />
        <div className="fband-row flex">
          <div className="relative flex-1">
            <FooterFill id="ff-start" />
          </div>
          <FooterChevron className="relative z-[1] -mx-[3px] aspect-[190/67.9] h-full w-auto" />
          <div className="relative flex-1">
            <FooterFill id="ff-end" />
          </div>
        </div>
      </div>

      <div className="shell-wide grid gap-y-0 py-4 lg:grid-cols-[1.3fr_1fr_1fr_1fr_1.5fr] lg:gap-x-10 lg:gap-y-12 lg:py-16">
        {/* Le logo et la signature. */}
        <div className="footer-brand mb-3 flex items-center gap-4 lg:mb-0 lg:items-start lg:gap-5">
          <Image
            src="/brand/logo.png"
            alt={t.meta.siteName}
            width={512}
            height={487}
            sizes="96px"
            className="h-14 w-auto shrink-0 drop-shadow-[0_6px_10px_rgb(0_0_0/0.3)] lg:h-24"
          />
          <div className="max-w-[16rem]">
            <p className="t-meta font-semibold uppercase tracking-[0.14em] text-steel-100 rtl:tracking-normal">
              {t.footer.tagline}
            </p>
            <span aria-hidden="true" className="mt-3 block h-[3px] w-12 rounded-full bg-gold-400" />
          </div>
        </div>

        {column(t.footer.shop, shop)}
        {column(t.footer.brand, brand, true)}
        {column(t.footer.help, help)}

        {/* Le contact, à la place de la lettre d'information de la maquette. */}
        <div className="pt-3 lg:pt-0">
          <h2 className="t-strong text-white">{t.footer.contact}</h2>
          <address className="t-meta mt-2 space-y-1 leading-snug not-italic lg:mt-4 lg:space-y-1.5 lg:leading-normal">
            <p>
              {company.address.street}, {company.address.locality} {company.address.postalCode},{" "}
              {company.address.region}
            </p>
            <p>
              <a href={`tel:${PHONE}`} className="t-mono hover:text-white" dir="ltr">
                {formatPhone(PHONE)}
              </a>
            </p>
            <p>
              <a href={`mailto:${company.email}`} className="hover:text-white">
                {company.email.split("@")[0]}@<wbr />
                {company.email.split("@")[1]}
              </a>
            </p>
            <p className="text-steel-500">{t.footer.hours}</p>
          </address>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-4 lg:mt-0 lg:block">
          <Link
            href={path(locale, "contact")}
            className="t-strong inline-flex items-center rounded-lg bg-vertex-500 px-4 py-2.5 text-white transition-colors hover:bg-vertex-600 lg:mt-5 lg:px-6 lg:py-3"
          >
            {t.footer.writeUs}
          </Link>

          {/* Les réseaux : les logos, pas les noms. */}
          <ul className="flex flex-wrap items-center gap-4 lg:mt-6">
            {company.socials.map((social) => {
              const Icon = SOCIAL_ICONS[social.name];
              if (!Icon) return null;
              return (
                <li key={social.name}>
                  <a
                    href={social.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`${social.name} — ${t.meta.siteName}`}
                    title={social.name}
                    className="block text-white transition-colors hover:text-gold-400"
                  >
                    <Icon className="h-6 w-6" />
                  </a>
                </li>
              );
            })}
          </ul>
          </div>
        </div>
      </div>

      <div className="mt-auto border-t border-steel-700">
        <div className="shell-wide t-meta flex flex-wrap items-center justify-between gap-x-6 gap-y-1 py-3 text-steel-500 lg:gap-y-3 lg:py-5">
          <p>
            © {new Date().getFullYear()} {t.footer.legalName} — {t.meta.siteName}. {t.footer.rights}
          </p>
          <ul className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <li>
              <Link href={path(locale, "conditions-generales")} className="hover:text-steel-100">
                {t.footer.cgv}
              </Link>
            </li>
            <li aria-hidden="true">|</li>
            <li>
              <Link href={path(locale, "mentions-legales")} className="hover:text-steel-100">
                {t.footer.mentions}
              </Link>
            </li>
          </ul>
        </div>
      </div>
    </footer>
  );
}
