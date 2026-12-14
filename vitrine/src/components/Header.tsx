"use client";

/*
 * Les effets ci-dessous synchronisent l'état avec des systèmes extérieurs
 * (défilement, navigation) : la lecture initiale ne peut se faire qu'après le
 * montage, sans quoi rendu serveur et rendu client divergeraient.
 */
/* eslint-disable react-hooks/set-state-in-effect */

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

import { BandFill, HeaderChevron, SchoolDoodles } from "./BrandBands";
import { FLAGS } from "./Flags";
import { company, formatPhone } from "@/lib/site";
import { locales, localeMeta, path, SHOP_URL, type Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries/fr";

type Props = { locale: Locale; t: Dictionary };

/**
 * L'en-tête, au design demandé par le client (le même que la boutique),
 * entièrement dessiné en code :
 *
 *  - un haut blanc à griffonnages : le bouton vers la boutique d'un côté, les
 *    drapeaux de langue de l'autre (ni onglet noir ni téléphone, demande du
 *    client du 03/12) ;
 *  - un bandeau rouge sous un filet argent qui plonge en V sous le logo
 *    écusson, avec les six pages du site, trois de chaque côté.
 *
 * Au défilement sur écran large, seul le haut s'en va (sticky à `top: -strip-h`) ;
 * sur téléphone tout reste collé, menu et drapeaux compris. Le
 * bandeau reste collé et le logo s'y réduit. Sous 1024 px, les pages passent
 * derrière les trois barres et le haut ne garde que menu et drapeaux.
 */
export function Header({ locale, t, phone: phoneFromAdmin }: Props & { phone?: string }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [compact, setCompact] = useState(false);
  const [mounted, setMounted] = useState(false);
  const strip = useRef<HTMLDivElement>(null);

  const links = [
    { href: "marque", label: t.nav.marque },
    { href: "univers", label: t.nav.univers },
    { href: "qualite", label: t.nav.qualite },
    { href: "international", label: t.nav.international },
    { href: "revendeurs", label: t.nav.revendeurs },
    { href: "contact", label: t.nav.contact },
  ];
  const half = Math.ceil(links.length / 2);
  // Le blog n'entre que dans le tiroir du téléphone : le bandeau de
  // l'ordinateur reste tel que validé (3 + 3, demande du client du 11/12).
  const drawerLinks = [...links, { href: "blog", label: t.nav.blog }];

  useEffect(() => setMounted(true), []);
  useEffect(() => setOpen(false), [pathname]);

  // Le logo se réduit quand le haut de l'en-tête est sorti de l'écran.
  useEffect(() => {
    const onScroll = () => {
      const h = strip.current?.offsetHeight ?? 0;
      setCompact(window.scrollY > h - 4);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [pathname]);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  /** Même page, autre langue. */
  const swapLocale = (next: Locale) => {
    const rest = pathname.replace(/^\/[a-z]{2}/, "");
    return `/${next}${rest}`;
  };

  const isActive = (href: string) => pathname.startsWith(path(locale, href));

  const flags = (
    <nav aria-label={t.nav.language} className="flex items-center gap-1">
      {locales.map((l) => {
        const Flag = FLAGS[l];
        const active = l === locale;
        return (
          <Link
            key={l}
            href={swapLocale(l)}
            hrefLang={localeMeta[l].htmlLang}
            aria-label={localeMeta[l].label}
            aria-current={active ? "true" : undefined}
            className={`grid h-8 w-8 place-items-center rounded-full transition-all ${
              active ? "bg-white ring-1 ring-steel-300 shadow-sm" : "opacity-60 hover:opacity-100"
            }`}
          >
            <Flag className="h-4 w-6 rounded-[3px]" />
          </Link>
        );
      })}
    </nav>
  );

  const bandSide = (items: typeof links, fill: string) => (
    <ul className="band-side relative hidden min-w-0 flex-1 items-center justify-evenly gap-2 px-3 lg:flex">
      <BandFill id={fill} />
      {items.map((link) => (
        <li key={link.href} className="relative">
          <Link
            href={path(locale, link.href)}
            aria-current={isActive(link.href) ? "page" : undefined}
            className={`band-link block whitespace-nowrap rounded px-1 py-1 decoration-gold-400 decoration-2 underline-offset-[6px] hover:underline ${
              isActive(link.href) ? "underline" : ""
            }`}
          >
            {link.label}
          </Link>
        </li>
      ))}
    </ul>
  );

  const phone = phoneFromAdmin ?? company.phones[0];

  return (
    <header className="site-header" data-compact={compact ? "true" : "false"}>
      <div className="relative overflow-hidden bg-white">
        {/* Le fond à griffonnages couvre tout l'en-tête : il se voit en haut et
            dans l'entonnoir du bandeau, autour du logo. */}
        <SchoolDoodles className="absolute inset-0 h-full w-full" />

        <div ref={strip} className="header-strip relative">

          <div className="relative flex h-full items-center justify-between">
            <div className="flex items-center gap-2 ps-[calc(var(--shell)-0.5rem)] lg:ps-[var(--shell)]">
              {/* Écran large : le bouton boutique. Sinon : le menu. */}
              <a
                href={SHOP_URL}
                target="_blank"
                rel="noopener"
                className="t-meta hidden rounded-full bg-vertex-500 px-5 py-2.5 font-semibold text-white shadow-[0_2px_6px_rgb(196_13_17/0.25)] transition-colors hover:bg-vertex-600 lg:inline-block"
              >
                {t.nav.shop}
              </a>
              <button
                type="button"
                onClick={() => setOpen(true)}
                aria-expanded={open}
                aria-label={t.nav.menu}
                className="grid h-11 w-11 place-items-center rounded-full text-steel-800 hover:bg-steel-100 lg:hidden"
              >
                <svg width="22" height="16" viewBox="0 0 22 16" aria-hidden="true">
                  <path d="M0 1h22M0 8h22M0 15h22" stroke="currentColor" strokeWidth="2" />
                </svg>
              </button>
            </div>

            {/* Les langues : les drapeaux seuls, sur le fond à griffonnages. */}
            <div className="pe-[calc(var(--shell)-0.5rem)] lg:pe-[var(--shell)]">{flags}</div>
          </div>
        </div>

        {/* Le bandeau : gris, blanc, rouge, et l'entonnoir au centre. */}
        <nav aria-label={t.nav.menu} className="band relative flex">
          {bandSide(links.slice(0, half), "bf-start")}
          <div className="band-side relative flex-1 lg:hidden">
            <BandFill id="bf-m1" />
          </div>
          <HeaderChevron className="relative z-[1] -mx-px aspect-[190/52] h-full w-auto" />
          <div className="band-side relative flex-1 lg:hidden">
            <BandFill id="bf-m2" />
          </div>
          {bandSide(links.slice(half), "bf-end")}
        </nav>

        {/* Le logo écusson, logé dans l'entonnoir. */}
        <Link
          href={path(locale)}
          aria-label={t.meta.siteName}
          className="header-logo-link absolute inset-x-0 z-[2] mx-auto w-fit"
        >
          <Image
            src="/brand/logo.png"
            alt=""
            width={512}
            height={487}
            sizes="(min-width: 1024px) 120px, 72px"
            className="header-logo"
            priority
          />
        </Link>
      </div>

      {/* Le tiroir de navigation, dans le corps du document pour échapper au
          contexte d'empilement de l'en-tête. */}
      {mounted && open
        ? createPortal(
            <div className="fixed inset-0 z-[100]">
              <button
                type="button"
                aria-label={t.nav.close}
                onClick={() => setOpen(false)}
                className="absolute inset-0 bg-ink-900/50"
              />
              <nav
                id="mobile-nav"
                aria-label={t.nav.menu}
                className="absolute start-0 top-0 flex h-full w-[min(22rem,88vw)] flex-col overflow-y-auto bg-paper p-7 shadow-2xl"
              >
                <div className="flex items-center justify-between">
                  <Image src="/brand/logo.png" alt="" width={512} height={487} className="h-9 w-auto" />
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    aria-label={t.nav.close}
                    className="grid h-11 w-11 place-items-center rounded-full text-ink-900 hover:bg-ink-100"
                  >
                    <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
                      <path d="M2 2l14 14M16 2L2 16" stroke="currentColor" strokeWidth="2" />
                    </svg>
                  </button>
                </div>

                <ul className="mt-8 space-y-1">
                  {drawerLinks.map((l) => (
                    <li key={l.href}>
                      <Link
                        href={path(locale, l.href)}
                        aria-current={isActive(l.href) ? "page" : undefined}
                        className={`t-strong block rounded-xl px-3 py-3 transition-colors hover:bg-ink-100 ${
                          isActive(l.href) ? "text-vertex-500" : ""
                        }`}
                      >
                        {l.label}
                      </Link>
                    </li>
                  ))}
                </ul>

                <a
                  href={SHOP_URL}
                  target="_blank"
                  rel="noopener"
                  className="t-strong mt-8 rounded-full bg-vertex-500 px-6 py-3.5 text-center text-white transition-colors hover:bg-vertex-600"
                >
                  {t.nav.shop}
                </a>

                <a
                  href={`tel:${phone}`}
                  dir="ltr"
                  className="t-meta t-mono mt-6 text-center text-ink-600"
                >
                  {formatPhone(phone)}
                </a>
              </nav>
            </div>,
            document.body,
          )
        : null}
    </header>
  );
}
