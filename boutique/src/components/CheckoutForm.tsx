"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

import { AccountView } from "./AccountView";
import { productImage } from "./ProductCard";
import { useCart } from "@/lib/cart";
import { formatDzd } from "@/lib/money";
import { orderBlock, type CompteStatut } from "@/lib/order-policy";
import { WILAYAS } from "@/lib/wilayas";
import { path, type Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n";

/**
 * Le tunnel de commande : coordonnées, livraison, récapitulatif.
 *
 * Aucun paiement — le règlement se fait au livreur. Le serveur ne reçoit que
 * les références et quantités ; l'admin VERTEX recalcule le total qui fait foi.
 *
 * **Un compte vérifié est obligatoire** (décision du client, contre les
 * fausses commandes) : tant que le visiteur n'est pas connecté avec un
 * e-mail vérifié, le formulaire cède la place à l'espace client, encastré.
 * Dès que le compte est vérifié, le tunnel s'ouvre, prérempli. La même
 * règle est appliquée côté serveur par `/api/commande`.
 */

type Livraison = { wilaya?: string; commune?: string; mode?: string } | null | undefined;

export function CheckoutForm({ locale, t }: { locale: Locale; t: Dictionary }) {
  const router = useRouter();
  const { lines, totalDzd, clear } = useCart();

  // `undefined` : on ne sait pas encore ; `null` : visiteur sans compte.
  const [compte, setCompte] = useState<CompteStatut | null | undefined>(undefined);
  const [form, setForm] = useState({
    name: "",
    phone: "",
    email: "",
    wilaya: "",
    commune: "",
    livraison: "domicile" as "domicile" | "stopdesk",
    adresse: "",
    note: "",
  });
  const [sending, setSending] = useState(false);
  // Frais de livraison estimés par l'admin dès que la wilaya est connue ;
  // `null` : pas encore calculés (la commande les recalcule de toute façon).
  const [shippingDzd, setShippingDzd] = useState<number | null>(null);
  const [error, setError] = useState("");
  // Code promo (Promotions, dans l'admin) : vérifié et chiffré avant l'envoi,
  // revérifié par l'admin à la commande.
  const [promoInput, setPromoInput] = useState("");
  const [promo, setPromo] = useState<{ code: string; discountDzd: number } | null>(null);
  const [promoError, setPromoError] = useState("");
  const discountDzd = promo?.discountDzd ?? 0;

  async function checkPromo(code: string) {
    setPromoError("");
    if (!code.trim()) return setPromo(null);
    const q = new URLSearchParams({ code: code.trim(), total: String(totalDzd) });
    const b = await fetch(`/api/promo?${q}`).then((r) => (r.ok ? r.json() : null)).catch(() => null);
    if (b && typeof b.remise_dzd === "number") setPromo({ code: b.code, discountDzd: b.remise_dzd });
    else {
      setPromo(null);
      setPromoError(t.checkout.promoInvalid);
    }
  }

  // Le panier change : la remise d'un code en pourcentage se recalcule.
  const appliedCode = promo?.code;
  useEffect(() => {
    if (!appliedCode) return;
    const q = new URLSearchParams({ code: appliedCode, total: String(totalDzd) });
    let cancelled = false;
    fetch(`/api/promo?${q}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((b) => !cancelled && setPromo(b && typeof b.remise_dzd === "number" ? { code: b.code, discountDzd: b.remise_dzd } : null))
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [appliedCode, totalDzd]);

  const set = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  // Reprend les coordonnées du compte (et la dernière livraison connue)
  // sans écraser ce que le client aurait déjà saisi ; l'e-mail, lui, est
  // toujours celui du compte : c'est l'adresse vérifiée.
  const prefill = useCallback((c: CompteStatut, last?: Livraison) => {
    setForm((f) => {
      const untouched = !f.wilaya && !f.commune;
      return {
        ...f,
        name: f.name || c.name || "",
        phone: f.phone || c.phone || "",
        email: c.email || "",
        wilaya: f.wilaya || last?.wilaya || "",
        commune: f.commune || last?.commune || "",
        livraison: untouched && last?.mode === "stopdesk" ? "stopdesk" : f.livraison,
      };
    });
  }, []);

  useEffect(() => {
    if (!form.wilaya) return;
    let cancelled = false;
    // Les règles de livraison s'appliquent au montant après remise (comme à la commande).
    const q = new URLSearchParams({ total: String(Math.max(0, totalDzd - discountDzd)), wilaya: form.wilaya, mode: form.livraison });
    fetch(`/api/livraison?${q}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((b) => {
        if (!cancelled) setShippingDzd(typeof b?.prix_dzd === "number" ? b.prix_dzd : null);
      })
      .catch(() => !cancelled && setShippingDzd(null));
    return () => {
      cancelled = true;
    };
  }, [form.wilaya, form.livraison, totalDzd, discountDzd]);

  // Synchronisation avec la session serveur au montage : les setState
  // arrivent après un aller-retour réseau, jamais pendant le rendu.
  useEffect(() => {
    let cancelled = false;
    fetch("/api/compte")
      .then((r) => (r.ok ? r.json() : null))
      .then((body) => {
        if (cancelled) return;
        const c = (body?.compte as CompteStatut | null | undefined) ?? null;
        setCompte(c);
        if (c) prefill(c, Array.isArray(body?.commandes) ? body.commandes[0]?.livraison : null);
      })
      .catch(() => {
        if (!cancelled) setCompte(null);
      });
    return () => {
      cancelled = true;
    };
  }, [prefill]);

  // L'espace client encastré signale chaque changement (connexion,
  // vérification, déconnexion) : le tunnel s'ouvre ou se referme.
  const onAccountChange = useCallback(
    (c: CompteStatut | null) => {
      setCompte(c);
      if (c) prefill(c);
    },
    [prefill],
  );

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (sending || lines.length === 0) return;
    setSending(true);
    setError("");
    try {
      const res = await fetch("/api/commande", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          promo: promo?.code ?? "",
          lines: lines.map(({ ref, sku, qty }) => ({ ref, sku, qty })),
        }),
      });
      const body = await res.json().catch(() => ({}));
      if (res.status === 401) {
        // Session expirée ou compte plus vérifié : on rouvre la porte.
        setCompte(null);
        setSending(false);
        return;
      }
      if (!res.ok || !body?.numero) {
        setError(body?.error || "La commande n'a pas pu partir. Réessayez ou appelez-nous.");
        setSending(false);
        return;
      }
      clear();
      router.push(
        path(locale, `commande/confirmation?n=${encodeURIComponent(body.numero)}&t=${body.total_cents}`),
      );
    } catch {
      setError("La commande n'a pas pu partir. Vérifiez votre connexion.");
      setSending(false);
    }
  }

  const field =
    "t-body w-full rounded-xl border border-ink-300 bg-white px-4 py-3 outline-none transition-colors focus:border-ink-900";
  const label = "t-label !text-ink-500";

  const modeCard = (active: boolean) =>
    `flex-1 cursor-pointer rounded-xl border p-4 transition-colors ${
      active ? "border-vertex-500 bg-vertex-50" : "border-ink-300 bg-white hover:border-ink-900"
    }`;

  /* ---------- On ne sait pas encore qui est là. ---------- */
  if (compte === undefined) {
    return <div className="h-40 animate-pulse rounded-[var(--radius-card)] bg-ink-100" />;
  }

  /* ---------- La porte : compte vérifié obligatoire. ---------- */
  const block = orderBlock(compte);
  if (block) {
    const hint =
      block === "email" ? t.checkout.gateVerify : block === "telephone" ? t.checkout.gatePhone : t.checkout.gateLead;
    return (
      <div className="grid gap-12 lg:grid-cols-[1.5fr_1fr] lg:gap-16">
        <div>
          <section className="rounded-[var(--radius-card)] border border-gold-300 bg-gold-100 p-8">
            <h2 className="t-strong">{t.checkout.gateTitle}</h2>
            <p className="t-body mt-3 text-ink-700">{hint}</p>
          </section>
          <div className="mt-10">
            <AccountView locale={locale} t={t} embedded onChange={onAccountChange} />
          </div>
        </div>
        <Summary lines={lines} totalDzd={totalDzd} locale={locale} t={t} />
      </div>
    );
  }

  /* ---------- Le tunnel. ---------- */
  return (
    <form onSubmit={submit} className="grid gap-12 lg:grid-cols-[1.5fr_1fr] lg:gap-16">
      <div className="space-y-10">
        <section>
          <h2 className="t-title">{t.checkout.contactTitle}</h2>
          <p className="t-meta mt-2 text-ink-500">{t.checkout.gateReady}</p>
          <div className="mt-6 grid gap-5 sm:grid-cols-2">
            <p>
              <label htmlFor="cmd-nom" className={label}>
                {t.checkout.name} <span className="text-vertex-500">*</span>
              </label>
              <input
                id="cmd-nom"
                required
                value={form.name}
                onChange={(e) => set("name", e.target.value)}
                className={`${field} mt-2`}
              />
            </p>
            <p>
              <label htmlFor="cmd-tel" className={label}>
                {t.checkout.phone} <span className="text-vertex-500">*</span>
              </label>
              <input
                id="cmd-tel"
                type="tel"
                required
                minLength={9}
                value={form.phone}
                onChange={(e) => set("phone", e.target.value)}
                className={`${field} mt-2`}
                dir="ltr"
              />
            </p>
            <p className="sm:col-span-2">
              <label htmlFor="cmd-mail" className={label}>
                {t.checkout.email} <span className="text-vertex-500">*</span>
              </label>
              <input
                id="cmd-mail"
                type="email"
                required
                readOnly
                value={form.email}
                className={`${field} mt-2 cursor-not-allowed bg-ink-100 text-ink-700`}
                dir="ltr"
              />
              <span className="t-meta mt-1.5 block text-ink-500">{t.checkout.emailLocked}</span>
            </p>
          </div>
        </section>

        <section>
          <h2 className="t-title">{t.checkout.deliveryTitle}</h2>
          <div className="mt-6 grid gap-5 sm:grid-cols-2">
            <p>
              <label htmlFor="cmd-wilaya" className={label}>
                {t.checkout.wilaya} <span className="text-vertex-500">*</span>
              </label>
              <select
                id="cmd-wilaya"
                required
                value={form.wilaya}
                onChange={(e) => set("wilaya", e.target.value)}
                className={`${field} mt-2 cursor-pointer`}
              >
                <option value="">{t.checkout.wilayaChoose}</option>
                {WILAYAS.map((w) => (
                  <option key={w} value={w}>
                    {w}
                  </option>
                ))}
              </select>
            </p>
            <p>
              <label htmlFor="cmd-commune" className={label}>
                {t.checkout.commune} <span className="text-vertex-500">*</span>
              </label>
              <input
                id="cmd-commune"
                required
                value={form.commune}
                onChange={(e) => set("commune", e.target.value)}
                className={`${field} mt-2`}
              />
            </p>
          </div>

          <fieldset className="mt-6">
            <legend className={label}>{t.checkout.modeTitle}</legend>
            <div className="mt-3 flex flex-col gap-3 sm:flex-row">
              <label className={modeCard(form.livraison === "domicile")}>
                <input
                  type="radio"
                  name="livraison"
                  value="domicile"
                  checked={form.livraison === "domicile"}
                  onChange={() => set("livraison", "domicile")}
                  className="sr-only"
                />
                <span className="t-strong block">{t.checkout.domicile}</span>
                <span className="t-meta mt-1 block text-ink-500">{t.checkout.domicileHint}</span>
              </label>
              <label className={modeCard(form.livraison === "stopdesk")}>
                <input
                  type="radio"
                  name="livraison"
                  value="stopdesk"
                  checked={form.livraison === "stopdesk"}
                  onChange={() => set("livraison", "stopdesk")}
                  className="sr-only"
                />
                <span className="t-strong block">{t.checkout.stopdesk}</span>
                <span className="t-meta mt-1 block text-ink-500">{t.checkout.stopdeskHint}</span>
              </label>
            </div>
          </fieldset>

          {/* L'adresse complète est obligatoire dans les deux modes, à
              domicile comme en point de retrait (décision du client). */}
          <p className="mt-6">
            <label htmlFor="cmd-adresse" className={label}>
              {t.checkout.adresse} <span className="text-vertex-500">*</span>
            </label>
            <input
              id="cmd-adresse"
              required
              minLength={5}
              value={form.adresse}
              onChange={(e) => set("adresse", e.target.value)}
              className={`${field} mt-2`}
            />
          </p>

          <p className="mt-6">
            <label htmlFor="cmd-note" className={label}>
              {t.checkout.note}
            </label>
            <textarea
              id="cmd-note"
              rows={3}
              value={form.note}
              onChange={(e) => set("note", e.target.value)}
              className={`${field} mt-2 resize-y`}
            />
          </p>
        </section>
      </div>

      <Summary lines={lines} totalDzd={totalDzd} discountDzd={discountDzd} shippingDzd={form.wilaya ? shippingDzd : null} locale={locale} t={t}>
        <div className="mt-5 border-t border-ink-200 pt-5">
          <label htmlFor="cmd-promo" className={label}>
            {t.checkout.promo}
          </label>
          {promo ? (
            <p className="mt-2 flex items-center justify-between gap-3 rounded-xl border border-ink-200 px-4 py-3">
              <span className="t-meta t-mono font-semibold">{promo.code}</span>
              <button type="button" className="t-meta link-underline" onClick={() => { setPromo(null); setPromoInput(""); }}>
                {t.checkout.promoRemove}
              </button>
            </p>
          ) : (
            <span className="mt-2 flex gap-2">
              <input
                id="cmd-promo"
                value={promoInput}
                onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    checkPromo(promoInput);
                  }
                }}
                autoComplete="off"
                className={`${field} min-w-0 flex-1 uppercase`}
              />
              <button
                type="button"
                onClick={() => checkPromo(promoInput)}
                className="t-strong shrink-0 rounded-xl border border-ink-900 px-4 transition-colors hover:bg-ink-900 hover:text-white"
              >
                {t.checkout.promoApply}
              </button>
            </span>
          )}
          {promoError ? <p className="t-meta mt-2 font-semibold text-vertex-700">{promoError}</p> : null}
        </div>

        {error ? (
          <p className="t-meta mt-4 rounded-xl border border-vertex-200 bg-vertex-50 p-3 font-semibold text-vertex-700">
            {error}
          </p>
        ) : null}

        <button
          type="submit"
          disabled={sending || lines.length === 0}
          className="t-strong mt-6 w-full rounded-full bg-vertex-500 px-7 py-4 text-white transition-colors hover:bg-vertex-600 disabled:opacity-60"
        >
          {sending ? t.checkout.submitting : t.checkout.submit}
        </button>
        <p className="t-meta mt-4 text-center text-ink-500">{t.checkout.lead}</p>
      </Summary>
    </form>
  );
}

/* ---------- Récapitulatif (partagé par la porte et le tunnel). ---------- */
function Summary({
  lines,
  totalDzd,
  discountDzd = 0,
  shippingDzd = null,
  locale,
  t,
  children,
}: {
  lines: ReturnType<typeof useCart>["lines"];
  totalDzd: number;
  discountDzd?: number;
  shippingDzd?: number | null;
  locale: Locale;
  t: Dictionary;
  children?: React.ReactNode;
}) {
  return (
    <aside className="h-fit rounded-[var(--radius-card)] border border-ink-200 bg-white p-8 lg:sticky lg:top-28">
      <h2 className="t-strong">{t.checkout.summary}</h2>

      <ul className="mt-5 space-y-4">
        {lines.map((line) => (
          <li key={line.sku} className="flex items-center gap-4">
            <span className="product-frame relative h-14 w-12 shrink-0">
              {line.image ? (
                <Image src={productImage(line.image)} alt="" fill sizes="48px" className="object-cover" />
              ) : null}
            </span>
            <span className="t-meta flex-1">
              {line.name}
              <span className="text-ink-500"> × {line.qty}</span>
            </span>
            <span className="t-meta t-mono font-semibold">
              {formatDzd(line.priceDzd * line.qty, locale)}
            </span>
          </li>
        ))}
      </ul>

      <div className="mt-6 flex items-baseline justify-between border-t border-ink-200 pt-5">
        <span className="t-strong">{t.cart.subtotal}</span>
        <span className="t-title t-mono">{formatDzd(totalDzd, locale)}</span>
      </div>
      {discountDzd > 0 ? (
        <div className="mt-3 flex items-baseline justify-between">
          <span className="t-meta">{t.checkout.discount}</span>
          <span className="t-meta t-mono font-semibold text-vertex-700">−{formatDzd(discountDzd, locale)}</span>
        </div>
      ) : null}
      {shippingDzd !== null ? (
        <>
          <div className="mt-3 flex items-baseline justify-between">
            <span className="t-meta">{t.checkout.shipping}</span>
            <span className="t-meta t-mono font-semibold">
              {shippingDzd === 0 ? t.checkout.shippingFree : formatDzd(shippingDzd, locale)}
            </span>
          </div>
          <div className="mt-3 flex items-baseline justify-between border-t border-ink-200 pt-3">
            <span className="t-strong">{t.checkout.total}</span>
            <span className="t-title t-mono">{formatDzd(totalDzd - discountDzd + shippingDzd, locale)}</span>
          </div>
          <p className="t-meta mt-3 text-ink-500">{t.checkout.codNoteShipping}</p>
        </>
      ) : (
        <p className="t-meta mt-3 text-ink-500">{t.checkout.codNote}</p>
      )}
      {children}
    </aside>
  );
}
