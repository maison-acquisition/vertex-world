"use client";

/*
 * Cette règle interdit d'appeler `setState` dans le corps d'un effet. Les
 * effets ci-dessous synchronisent l'état React avec des systèmes extérieurs —
 * la position de défilement, la taille de la fenêtre, le changement de page —
 * ce que la documentation React autorise explicitement. La lecture initiale
 * doit se faire après le montage, sinon le rendu serveur et le rendu client
 * divergeraient (`window` n'existe pas côté serveur).
 */
/* eslint-disable react-hooks/set-state-in-effect */

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";

import { ChevronIcon, CloseIcon } from "./icons";
import type { Dictionary } from "@/i18n";

/**
 * Les filtres et le tri.
 *
 * Rien n'est affiché d'emblée : un bouton « Filtrer » ouvre le panneau, et à
 * l'intérieur chaque famille de critères s'ouvre à la flèche. Seule la
 * première est dépliée au départ — sinon la page redevient un mur de cases.
 *
 * L'état vit dans l'URL, pas dans le composant : une sélection se partage, se
 * met en favori, et la page reste rendue côté serveur.
 */

export type FilterOption = { id: string; label: string; count: number };

export type FilterGroups = {
  category?: FilterOption[];
  level: FilterOption[];
  color: FilterOption[];
  motif: FilterOption[];
};

/**
 * Un groupe de filtres, replié par défaut. Défini **hors** du composant
 * parent : à l'intérieur, il serait recréé à chaque rendu et le panneau
 * se remonterait entièrement au moindre clic.
 */
function Group({
  label,
  options,
  param,
  selected,
  expanded,
  onToggleSection,
  onToggleOption,
}: {
  label: string;
  options: FilterOption[];
  param: string;
  selected: string;
  expanded: boolean;
  onToggleSection: () => void;
  onToggleOption: (param: string, value: string) => void;
}) {
  if (options.length === 0) return null;

  return (
    <div className="border-b border-ink-200">
      <button
        type="button"
        onClick={onToggleSection}
        aria-expanded={expanded}
        className="flex w-full items-center justify-between py-4 text-start"
      >
        <span className="t-strong">{label}</span>
        <ChevronIcon
          className={`h-5 w-5 text-ink-500 transition-transform ${expanded ? "rotate-180" : ""}`}
        />
      </button>
      {expanded ? (
        <div className="flex flex-wrap gap-2 pb-5">
          {options.map((option) => {
            const active = selected === option.id;
            return (
              <button
                key={option.id}
                type="button"
                onClick={() => onToggleOption(param, option.id)}
                aria-pressed={active}
                className={`t-meta rounded-full border px-3.5 py-2 font-medium transition-colors ${
                  active
                    ? "border-ink-900 bg-ink-900 text-white"
                    : "border-ink-300 text-ink-700 hover:border-ink-900"
                }`}
              >
                {option.label}
                <span className="t-mono ms-1.5 opacity-60">{option.count}</span>
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}

export function Filters({
  t,
  groups,
  bounds,
  total,
}: {
  t: Dictionary;
  groups: FilterGroups;
  /** Prix le plus bas et le plus haut du périmètre affiché, en dinars. */
  bounds: { min: number; max: number };
  total: number;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();

  const [open, setOpen] = useState(false);
  const [section, setSection] = useState<string | null>(
    groups.category ? "category" : "level",
  );

  const current = {
    famille: params.get("famille") ?? "",
    niveau: params.get("niveau") ?? "",
    couleur: params.get("couleur") ?? "",
    motif: params.get("motif") ?? "",
    tri: params.get("tri") ?? "",
  };
  const minParam = Number(params.get("prixMin") ?? bounds.min);
  const maxParam = Number(params.get("prixMax") ?? bounds.max);

  const [price, setPrice] = useState({ min: minParam, max: maxParam });
  useEffect(() => setPrice({ min: minParam, max: maxParam }), [minParam, maxParam]);

  const activeCount =
    (current.famille ? 1 : 0) +
    (current.niveau ? 1 : 0) +
    (current.couleur ? 1 : 0) +
    (current.motif ? 1 : 0) +
    (minParam > bounds.min || maxParam < bounds.max ? 1 : 0);

  function push(next: Record<string, string | null>) {
    const search = new URLSearchParams(params.toString());
    for (const [key, value] of Object.entries(next)) {
      if (value) search.set(key, value);
      else search.delete(key);
    }
    const qs = search.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }

  function toggle(key: string, value: string) {
    push({ [key]: params.get(key) === value ? null : value });
  }

  function applyPrice() {
    push({
      prixMin: price.min > bounds.min ? String(price.min) : null,
      prixMax: price.max < bounds.max ? String(price.max) : null,
    });
  }

  function clearAll() {
    router.push(pathname, { scroll: false });
    setPrice({ min: bounds.min, max: bounds.max });
  }

  const sortOptions = [
    { id: "prix-asc", label: t.filters.sortBy.priceAsc },
    { id: "prix-desc", label: t.filters.sortBy.priceDesc },
    { id: "nom", label: t.filters.sortBy.nameAsc },
  ];

  return (
    <div className="flex flex-wrap items-center gap-3">
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="t-strong inline-flex items-center gap-2 rounded-full border border-ink-300 px-5 py-3 hover:border-ink-900"
      >
        {t.filters.open}
        {activeCount > 0 ? (
          <span className="t-mono grid h-6 min-w-6 place-items-center rounded-full bg-ink-900 px-1.5 text-[0.72rem] font-semibold text-white">
            {activeCount}
          </span>
        ) : null}
      </button>

      <label className="t-strong inline-flex items-center gap-2 rounded-full border border-ink-300 py-3 ps-5 pe-3 hover:border-ink-900">
        <span>{t.filters.sort}</span>
        <select
          value={current.tri}
          onChange={(e) => push({ tri: e.target.value || null })}
          className="t-meta cursor-pointer bg-transparent pe-1 outline-none"
        >
          <option value="">—</option>
          {sortOptions.map((option) => (
            <option key={option.id} value={option.id}>
              {option.label}
            </option>
          ))}
        </select>
      </label>

      <p className="t-meta t-mono text-ink-500">
        {total} {total > 1 ? t.catalogue.results : t.catalogue.result}
      </p>

      {activeCount > 0 ? (
        <button type="button" onClick={clearAll} className="link-underline t-meta font-semibold">
          {t.filters.clear}
        </button>
      ) : null}

      {open
        ? createPortal(
            <div className="fixed inset-0 z-[100]">
          <button
            type="button"
            aria-label={t.filters.close}
            onClick={() => setOpen(false)}
            className="absolute inset-0 bg-ink-900/50"
          />
          <div className="absolute end-0 top-0 flex h-full w-[min(26rem,92vw)] flex-col bg-paper shadow-2xl">
            <div className="flex items-center justify-between border-b border-ink-200 px-7 py-5">
              <span className="t-strong">{t.filters.open}</span>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label={t.filters.close}
                className="grid h-10 w-10 place-items-center rounded-full hover:bg-ink-100"
              >
                <CloseIcon />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-7">
              {groups.category ? (
                <Group
                  label={t.filters.category}
                  options={groups.category}
                  param="famille"
                  selected={current.famille}
                  expanded={section === "category"}
                  onToggleSection={() => setSection(section === "category" ? null : "category")}
                  onToggleOption={toggle}
                />
              ) : null}
              <Group
                label={t.filters.level}
                options={groups.level}
                param="niveau"
                selected={current.niveau}
                expanded={section === "level"}
                onToggleSection={() => setSection(section === "level" ? null : "level")}
                onToggleOption={toggle}
              />
              <Group
                label={t.filters.color}
                options={groups.color}
                param="couleur"
                selected={current.couleur}
                expanded={section === "color"}
                onToggleSection={() => setSection(section === "color" ? null : "color")}
                onToggleOption={toggle}
              />
              <Group
                label={t.filters.motif}
                options={groups.motif}
                param="motif"
                selected={current.motif}
                expanded={section === "motif"}
                onToggleSection={() => setSection(section === "motif" ? null : "motif")}
                onToggleOption={toggle}
              />

              {/* Le prix : deux curseurs, un pour chaque borne. */}
              <div className="border-b border-ink-200">
                <button
                  type="button"
                  onClick={() => setSection(section === "price" ? null : "price")}
                  aria-expanded={section === "price"}
                  className="flex w-full items-center justify-between py-4 text-start"
                >
                  <span className="t-strong">{t.filters.price}</span>
                  <ChevronIcon
                    className={`h-5 w-5 text-ink-500 transition-transform ${
                      section === "price" ? "rotate-180" : ""
                    }`}
                  />
                </button>
                {section === "price" ? (
                  <div className="pb-6">
                    <p className="t-meta t-mono text-ink-600">
                      {price.min} — {price.max} DA
                    </p>
                    <label className="t-meta mt-4 block text-ink-500">
                      {t.filters.min}
                      <input
                        type="range"
                        min={bounds.min}
                        max={bounds.max}
                        step={10}
                        value={price.min}
                        onChange={(e) =>
                          setPrice((p) => ({ ...p, min: Math.min(Number(e.target.value), p.max) }))
                        }
                        className="mt-1.5 w-full accent-[var(--color-vertex-500)]"
                      />
                    </label>
                    <label className="t-meta mt-3 block text-ink-500">
                      {t.filters.max}
                      <input
                        type="range"
                        min={bounds.min}
                        max={bounds.max}
                        step={10}
                        value={price.max}
                        onChange={(e) =>
                          setPrice((p) => ({ ...p, max: Math.max(Number(e.target.value), p.min) }))
                        }
                        className="mt-1.5 w-full accent-[var(--color-vertex-500)]"
                      />
                    </label>
                  </div>
                ) : null}
              </div>
            </div>

            <div className="flex gap-3 border-t border-ink-200 px-7 py-5">
              <button
                type="button"
                onClick={() => {
                  applyPrice();
                  setOpen(false);
                }}
                className="t-strong flex-1 rounded-full bg-vertex-500 px-6 py-3.5 text-white hover:bg-vertex-600"
              >
                {t.filters.apply}
              </button>
              <button
                type="button"
                onClick={clearAll}
                className="t-strong rounded-full border border-ink-300 px-5 py-3.5 hover:border-ink-900"
              >
                {t.filters.clear}
              </button>
                </div>
              </div>
            </div>,
            document.body,
          )
        : null}
    </div>
  );
}
