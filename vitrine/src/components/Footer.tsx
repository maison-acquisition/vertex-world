import Image from "next/image";
import Link from "next/link";

import { FooterChevron, FooterFill } from "./BrandBands";
import { FbandDock } from "./FbandDock";
import { SOCIAL_ICONS } from "./SocialIcons";
import { formatPhone, getCompany } from "@/lib/site";
import { path, SHOP_URL, type Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries/fr";

/**
 * Le pied de page, au design demandé par le client (le même que la
 * boutique), dessiné en code : bandeau rouge entaillé d'un V argent, puis un
 * fond gris acier avec le logo, la navigation, le contact, la boutique et
 * les réseaux.
 */
export async function Footer({ locale, t }: { locale: Locale; t: Dictionary }) {
  const company = await getCompany();
  const links = [
    { href: "marque", label: t.nav.marque },
    { href: "univers", label: t.nav.univers },
    { href: "qualite", label: t.nav.qualite },
    { href: "international", label: t.nav.international },
    { href: "revendeurs", label: t.nav.revendeurs },
    { href: "blog", label: t.nav.blog },
    { href: "contact", label: t.nav.contact },
  ];

  return (
    <footer className="site-footer relative flex flex-col bg-steel-800 text-steel-300">
      {/* Le bandeau de la maquette : liseré blanc (qui sépare de la
          dernière section), rouge entaillé de la tige argentée, liseré blanc.
          « Clôture » : il vient s'amarrer sous le bandeau de l'en-tête et le
          V du haut se complète dans la tige du bas (voir globals.css). */}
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

      {/* Téléphone : tout tient dans l'écran sous le grand V (on ne défile plus
          une fois le V formé) — deux colonnes serrées. */}
      <div className="shell grid grid-cols-2 gap-x-6 gap-y-5 py-5 sm:gap-x-10 sm:gap-y-12 sm:py-14 lg:grid-cols-[1.4fr_1fr_1.2fr_1.3fr] lg:py-16">
        {/* Le logo et la signature. */}
        <div className="footer-brand col-span-2 flex items-center gap-4 sm:gap-5 lg:col-span-1 lg:items-start">
          <Image
            src="/brand/logo.png"
            alt={t.meta.siteName}
            width={512}
            height={487}
            sizes="96px"
            className="h-14 w-auto shrink-0 drop-shadow-[0_6px_10px_rgb(0_0_0/0.3)] sm:h-24"
          />
          <div className="max-w-[16rem]">
            <p className="t-meta font-semibold uppercase tracking-[0.14em] text-steel-100 rtl:tracking-normal">
              {t.footer.tagline}
            </p>
            <span aria-hidden="true" className="mt-2 block h-[3px] w-12 rounded-full bg-gold-400 sm:mt-3" />
            <p className="t-meta mt-2 text-steel-500 sm:mt-3">{t.footer.company}</p>
          </div>
        </div>

        <nav aria-label={t.footer.navTitle}>
          <h2 className="t-strong text-white">{t.footer.navTitle}</h2>
          <ul className="mt-3 space-y-1 leading-snug sm:mt-4 sm:space-y-2 sm:leading-normal">
            {links.map((l) => (
              <li key={l.href}>
                <Link
                  href={path(locale, l.href)}
                  className="t-meta text-steel-300 transition-colors hover:text-white"
                >
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div>
          <h2 className="t-strong text-white">{t.footer.contactTitle}</h2>
          <address className="t-meta mt-3 flex flex-col gap-1 leading-snug not-italic sm:mt-4 sm:gap-1.5 sm:leading-normal">
            {t.contact.address.map((line) => (
              <span key={line}>{line}</span>
            ))}
            {company.phones.map((p) => (
              <a key={p} href={`tel:${p}`} dir="ltr" className="t-mono hover:text-white rtl:text-end">
                {formatPhone(p)}
              </a>
            ))}
            <a href={`mailto:${company.email}`} className="hover:text-white">
              {/* Retour à la ligne permis après « @ » seulement, jamais au milieu d'un mot. */}
              {company.email.split("@")[0]}@<wbr />
              {company.email.split("@")[1]}
            </a>
          </address>
          <ul className="t-meta mt-2 flex flex-col gap-0.5 leading-snug text-steel-500 sm:mt-3 sm:gap-1 sm:leading-normal">
            {t.contact.hours.map((h) => (
              <li key={h}>{h}</li>
            ))}
          </ul>
        </div>

        {/* La boutique et les réseaux. */}
        <div className="col-span-2 flex flex-wrap items-center justify-between gap-4 sm:block lg:col-span-1">
          <a
            href={SHOP_URL}
            target="_blank"
            rel="noopener"
            className="t-strong inline-flex items-center rounded-lg bg-vertex-500 px-4 py-2.5 text-white transition-colors hover:bg-vertex-600 sm:px-6 sm:py-3"
          >
            {t.nav.shop}
          </a>

          <h2 className="t-strong mt-8 hidden text-white sm:block">{t.contact.socialTitle}</h2>
          <ul aria-label={t.contact.socialTitle} className="flex flex-wrap items-center gap-4 sm:mt-4">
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

      <div className="mt-auto border-t border-steel-700">
        <div className="shell t-meta flex flex-col gap-1 py-3 text-steel-500 sm:flex-row sm:items-center sm:justify-between sm:gap-3 sm:py-5">
          <p>
            © {new Date().getFullYear()} {company.legalName} · {t.meta.siteName}. {t.footer.rights}
          </p>
          <p>{t.footer.madeIn}</p>
        </div>
      </div>
    </footer>
  );
}
