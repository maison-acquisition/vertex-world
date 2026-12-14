"use client";

/*
 * Cette règle interdit d'appeler `setState` dans le corps d'un effet. Les
 * effets ci-dessous synchronisent l'état React avec des systèmes extérieurs —
 * la position de défilement, le changement de page — ce que la documentation
 * React autorise explicitement. La lecture initiale doit se faire après le
 * montage, sinon le rendu serveur et le rendu client divergeraient (`window`
 * n'existe pas côté serveur).
 */
/* eslint-disable react-hooks/set-state-in-effect */

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

import { BandFill, HeaderChevron, SchoolDoodles } from "./BrandBands";
import { CartIcon, CloseIcon, MenuIcon, SearchIcon, UserIcon } from "./icons";
import { LocaleSwitch } from "./LocaleSwitch";
import { useCart } from "@/lib/cart";
import { pick, type Category } from "@/lib/catalog/types";
import { path, VITRINE_URL, type Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n";

/**
 * L'en-tête, d'après la maquette du client, entièrement dessiné en code.
 *
 *  - un haut blanc à griffonnages : recherche, compte, panier, et à l'autre
 *    bout un onglet gris (contact, suivi de commande, site de la marque,
 *    langues) ;
 *  - un bandeau rouge sous un filet argent qui plonge en V sous le logo
 *    écusson, avec les catégories de part et d'autre.
 *
 * Au défilement sur écran large, seul le haut s'en va (sticky à `top: -strip-h`,
 * sans script) ; le bandeau reste collé et le logo s'y réduit. Sur téléphone,
 * tout l'en-tête reste collé (menu, compte, panier, langues toujours à portée).
 *
 * Sous 1024 px : menu, compte et panier en première ligne, recherche et
 * langues en seconde (les langues ne vont jamais dans le menu), bandeau sans
 * liens — les catégories passent dans le menu.
 */
export function Header({
  locale,
  t,
  categories,
}: {
  locale: Locale;
  t: Dictionary;
  categories: Category[];
}) {
  const pathname = usePathname() || "";
  const router = useRouter();
  const [compact, setCompact] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [query, setQuery] = useState("");
  // Le filtre de catégorie est dans l'adresse (?famille=…) : on le suit pour souligner le bon lien.
  const [search, setSearch] = useState("");
  useEffect(() => setSearch(window.location.search), [pathname]);
  const { count } = useCart();
  const strip = useRef<HTMLDivElement>(null);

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
  }, []);

  // Toute navigation referme ce qui était ouvert.
  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    document.body.style.overflow = menuOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [menuOpen]);

  function submitSearch(event: React.FormEvent) {
    event.preventDefault();
    const value = query.trim();
    router.push(path(locale, `catalogue${value ? `?q=${encodeURIComponent(value)}` : ""}`));
  }

  // Six entrées, trois de chaque côté du logo — comme sur la maquette.
  const bandLinks = [
    { href: "catalogue", label: t.nav.allCategories },
    // Un seul lien, le catalogue : chaque catégorie l'ouvre filtrée (demande du client, 13/12).
    ...categories.map((c) => ({ href: `catalogue?famille=${c.id}`, label: pick(c.name, locale) })),
  ];
  const half = Math.ceil(bandLinks.length / 2);
  const startLinks = bandLinks.slice(0, half);
  const endLinks = bandLinks.slice(half);

  const pages = [...bandLinks, { href: "contact", label: t.nav.contact }];

  const searchForm = (id: string, placeholder = t.nav.searchPlaceholder) => (
    <form role="search" onSubmit={submitSearch} className="w-full">
      <label htmlFor={id} className="sr-only">
        {t.nav.search}
      </label>
      <div className="flex items-center rounded-full bg-white py-1 pe-1 ps-4 shadow-[0_1px_2px_rgb(0_0_0/0.06)] ring-1 ring-steel-300 transition-shadow focus-within:ring-2 focus-within:ring-vertex-500">
        <input
          id={id}
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={placeholder}
          className="t-meta min-w-0 flex-1 bg-transparent text-ink-900 outline-none placeholder:text-steel-500"
        />
        {/* La loupe est le vrai bouton d'envoi. */}
        <button
          type="submit"
          aria-label={t.nav.search}
          className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-vertex-500 text-white transition-colors hover:bg-vertex-600"
        >
          <SearchIcon className="h-[18px] w-[18px]" />
        </button>
      </div>
    </form>
  );

  const badge =
    count > 0 ? (
      <span className="t-mono absolute -end-1.5 -top-1.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-vertex-500 px-1 text-[0.62rem] font-semibold text-white ring-2 ring-white">
        {count}
      </span>
    ) : null;

  const accountCart = (withLabels: boolean) => (
    <>
      <Link
        href={path(locale, "compte")}
        aria-label={withLabels ? undefined : t.nav.account}
        className="flex flex-col items-center gap-0.5 rounded-xl px-2 py-1 text-steel-800 transition-colors hover:text-vertex-500"
      >
        <UserIcon className="h-6 w-6" />
        {withLabels ? <span className="t-meta font-semibold leading-none">{t.nav.account}</span> : null}
      </Link>
      <Link
        href={path(locale, "panier")}
        aria-label={withLabels ? undefined : t.nav.cart}
        className="flex flex-col items-center gap-0.5 rounded-xl px-2 py-1 text-steel-800 transition-colors hover:text-vertex-500"
      >
        <span className="relative">
          <CartIcon className="h-6 w-6" />
          {badge}
        </span>
        {withLabels ? <span className="t-meta font-semibold leading-none">{t.nav.cart}</span> : null}
      </Link>
    </>
  );

  const bandSide = (links: typeof bandLinks, fill: string) => (
    <ul className="band-side relative hidden min-w-0 flex-1 items-center justify-evenly gap-2 px-3 lg:flex">
      <BandFill id={fill} />
      {links.map((link) => {
        const href = path(locale, link.href);
        const active = pathname + search === href;
        return (
          <li key={link.href} className="relative">
            <Link
              href={href}
              aria-current={active ? "page" : undefined}
              onClick={() => setSearch(href.includes("?") ? href.slice(href.indexOf("?")) : "")}
              className={`band-link block whitespace-nowrap rounded px-1 py-1 underline-offset-[6px] decoration-gold-400 decoration-2 hover:underline ${
                active ? "underline" : ""
              }`}
            >
              {link.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );

  return (
    <header className="site-header" data-compact={compact ? "true" : "false"}>
      <div className="relative overflow-hidden bg-white">
        {/* Le fond à griffonnages couvre tout l'en-tête : il se voit en haut et
            dans l'entonnoir du bandeau, autour du logo. */}
        <SchoolDoodles className="absolute inset-0 h-full w-full" />

        <div ref={strip} className="header-strip relative">

          {/* Écran large : une seule ligne. */}
          <div className="relative hidden h-full items-center justify-between lg:flex">
            <div className="flex items-center gap-2 ps-[var(--shell)]">
              <div className="w-60 xl:w-80">{searchForm("recherche")}</div>
              {accountCart(true)}
            </div>

            {/* L'onglet gris, collé au bord et au plafond. */}
            <div className="flex h-10 items-center gap-1 self-start rounded-es-2xl bg-steel-800 pe-[var(--shell)] ps-5 text-steel-100">
              <Link href={path(locale, "contact")} className="t-meta px-2 hover:text-white">
                {t.nav.contact}
              </Link>
              <span aria-hidden="true" className="text-steel-500">
                |
              </span>
              <Link href={path(locale, "compte")} className="t-meta px-2 hover:text-white">
                {t.nav.trackOrder}
              </Link>
              <span aria-hidden="true" className="hidden text-steel-500 xl:inline">
                |
              </span>
              <a href={`${VITRINE_URL}/${locale}`} className="t-meta hidden px-2 hover:text-white xl:inline">
                {t.nav.vitrine}
              </a>
              <span aria-hidden="true" className="me-1 ms-1 h-4 w-px bg-steel-500" />
              <LocaleSwitch locale={locale} label={t.nav.language} tone="dark" />
            </div>
          </div>

          {/* Téléphone et tablette : deux lignes. */}
          <div className="relative flex h-full flex-col lg:hidden">
            <div className="shell-wide flex h-14 shrink-0 items-center justify-between">
              <button
                type="button"
                onClick={() => setMenuOpen(true)}
                aria-label={t.nav.menu}
                aria-expanded={menuOpen}
                className="grid h-11 w-11 place-items-center rounded-full text-steel-800 hover:bg-steel-100"
              >
                <MenuIcon className="h-7 w-7" />
              </button>
              <div className="flex items-center gap-1">{accountCart(false)}</div>
            </div>
            {/* La recherche d'un côté, les langues de l'autre : le milieu reste
                libre pour le logo, à la même taille que sur le site vitrine. */}
            <div className="shell-wide grid grid-cols-[minmax(0,1fr)_4.25rem_minmax(0,1fr)] items-start gap-1 pt-1">
              <div className="min-w-0">{searchForm("recherche-mobile", t.nav.search)}</div>
              <div aria-hidden="true" />
              <div className="flex justify-end">
                <div className="rounded-full bg-steel-800 px-1 py-1">
                  <LocaleSwitch locale={locale} label={t.nav.language} tone="dark" />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Le bandeau rouge et son chevron argent. */}
        <nav aria-label={t.nav.catalogue} className="band relative flex">
          {bandSide(startLinks, "bf-start")}
          <div className="band-side relative flex-1 lg:hidden">
            <BandFill id="bf-m1" />
          </div>
          <HeaderChevron className="relative z-[1] -mx-px aspect-[190/52] h-full w-auto" />
          <div className="band-side relative flex-1 lg:hidden">
            <BandFill id="bf-m2" />
          </div>
          {bandSide(endLinks, "bf-end")}
        </nav>

        {/* Le logo écusson, posé sur le bas du chevron. */}
        <Link
          href={path(locale, "")}
          aria-label={t.meta.siteName}
          className="header-logo-link absolute inset-x-0 z-[2] mx-auto w-fit"
        >
          <Image
            src="/brand/logo.png"
            alt={t.meta.siteName}
            width={512}
            height={487}
            sizes="(min-width: 1024px) 120px, 72px"
            className="header-logo"
            priority
          />
        </Link>
      </div>

      {/* Le menu : toutes les pages du site. Rendu dans le corps du document
          pour échapper au contexte d'empilement de l'en-tête. */}
      {menuOpen
        ? createPortal(
            <div className="fixed inset-0 z-[100]">
              <button
                type="button"
                aria-label={t.nav.close}
                onClick={() => setMenuOpen(false)}
                className="absolute inset-0 bg-ink-900/50"
              />
              <nav
                aria-label={t.nav.menu}
                className="absolute start-0 top-0 h-full w-[min(23rem,88vw)] overflow-y-auto bg-paper p-7 shadow-2xl"
              >
                <div className="flex items-center justify-between">
                  <span className="t-label">{t.nav.menu}</span>
                  <button
                    type="button"
                    onClick={() => setMenuOpen(false)}
                    aria-label={t.nav.close}
                    className="grid h-10 w-10 place-items-center rounded-full text-ink-800 hover:bg-ink-100"
                  >
                    <CloseIcon />
                  </button>
                </div>

                <ul className="mt-8 space-y-1">
                  {pages.map((page) => (
                    <li key={page.href}>
                      <Link
                        href={path(locale, page.href)}
                        onClick={() => setMenuOpen(false)}
                        className="t-strong block rounded-xl px-3 py-3 hover:bg-ink-100"
                      >
                        {page.label}
                      </Link>
                    </li>
                  ))}
                  <li>
                    <Link
                      href={path(locale, "compte")}
                      className="t-strong block rounded-xl px-3 py-3 hover:bg-ink-100"
                    >
                      {t.nav.trackOrder}
                    </Link>
                  </li>
                  <li>
                    <a
                      href={`${VITRINE_URL}/${locale}`}
                      className="t-strong block rounded-xl px-3 py-3 hover:bg-ink-100"
                    >
                      {t.nav.vitrine}
                    </a>
                  </li>
                </ul>
              </nav>
            </div>,
            document.body,
          )
        : null}
    </header>
  );
}
