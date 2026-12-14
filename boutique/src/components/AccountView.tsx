"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { formatDzd } from "@/lib/money";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n";

/**
 * L'espace client.
 *
 * Un seul écran à trois états : visiteur (connexion / inscription), client
 * connecté non vérifié (bandeau de vérification par code), client vérifié
 * (profil + historique de commandes). Tout passe par les routes /api/compte/*
 * de ce site, qui relaient vers l'admin VERTEX en re-jouant la session.
 *
 * En mode `embedded` (dans le tunnel de commande), l'historique disparaît et
 * chaque changement d'état du compte est signalé par `onChange` : le tunnel
 * s'ouvre tout seul dès que le compte est vérifié.
 */

type Compte = {
  id: number;
  email: string;
  name: string;
  phone: string;
  email_verifie: boolean;
  telephone_verifie: boolean;
};

type Commande = {
  number: string;
  created_at: string;
  total_cents: number;
  etat: "en_cours" | "livree" | "annulee";
  paiement: string;
  livraison: { wilaya: string; commune: string; mode: string } | null;
  items: { label: string; qty: number; unit_cents: number }[];
};

async function api(path: string, body?: unknown) {
  const res = await fetch(path, {
    method: body === undefined ? "GET" : "POST",
    headers: { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const json = await res.json().catch(() => ({}));
  return { ok: res.ok, body: json as Record<string, unknown> };
}

const field =
  "t-body w-full rounded-xl border border-ink-300 bg-white px-4 py-3 outline-none transition-colors focus:border-ink-900";
const label = "t-label !text-ink-500";
const primary =
  "t-strong inline-flex rounded-full bg-vertex-500 px-7 py-4 text-white transition-colors hover:bg-vertex-600 disabled:opacity-60";

export type CompteInfo = Compte;

export function AccountView({
  locale,
  t,
  embedded = false,
  onChange,
}: {
  locale: Locale;
  t: Dictionary;
  embedded?: boolean;
  onChange?: (compte: Compte | null) => void;
}) {
  const [loading, setLoading] = useState(true);
  const [compte, setCompte] = useState<Compte | null>(null);
  const [commandes, setCommandes] = useState<Commande[]>([]);
  const [tab, setTab] = useState<"login" | "register">("login");
  const [form, setForm] = useState({ email: "", password: "", name: "", phone: "" });
  const [code, setCode] = useState("");
  const [codeSent, setCodeSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  // Le rappel du parent, lu au moment de l'appel : il ne relance jamais
  // la synchronisation initiale.
  const onChangeRef = useRef(onChange);
  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  const refresh = useCallback(async () => {
    const res = await api("/api/compte");
    const body = res.body as { compte?: Compte | null; commandes?: Commande[] };
    setCompte(body?.compte ?? null);
    setCommandes(Array.isArray(body?.commandes) ? body.commandes : []);
    setLoading(false);
    onChangeRef.current?.(body?.compte ?? null);
  }, []);

  // Synchronisation avec la session serveur au montage : les setState de
  // refresh() arrivent apres un aller-retour reseau, jamais pendant le rendu.
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    refresh();
  }, [refresh]);
  /* eslint-enable react-hooks/set-state-in-effect */

  async function submitAuth(event: React.FormEvent) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    const res = await api(
      tab === "login" ? "/api/compte/connexion" : "/api/compte/inscription",
      tab === "login"
        ? { email: form.email, password: form.password }
        : form,
    );
    if (!res.ok) {
      setError(String(res.body?.error || "Impossible pour le moment."));
      setBusy(false);
      return;
    }
    await refresh();
    setBusy(false);
  }

  async function sendCode() {
    if (busy) return;
    setBusy(true);
    setError("");
    const res = await api("/api/compte/verification", {});
    if (!res.ok) setError(String(res.body?.error || "Envoi impossible."));
    else {
      setCodeSent(true);
      setNotice(t.account.verifyLead);
    }
    setBusy(false);
  }

  async function confirmCode(event: React.FormEvent) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    const res = await api("/api/compte/verification", { code });
    if (!res.ok) setError(String(res.body?.error || "Code refusé."));
    else {
      setNotice("");
      setCode("");
      await refresh();
    }
    setBusy(false);
  }

  async function logout() {
    await api("/api/compte/deconnexion", {});
    setCompte(null);
    setCommandes([]);
    setCodeSent(false);
    onChangeRef.current?.(null);
  }

  if (loading) {
    return <div className="h-40 animate-pulse rounded-[var(--radius-card)] bg-ink-100" />;
  }

  /* ---------- Visiteur : connexion / inscription ---------- */
  if (!compte) {
    return (
      <div className="max-w-md">
        <div className="flex gap-2">
          {(["login", "register"] as const).map((id) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                setTab(id);
                setError("");
              }}
              aria-pressed={tab === id}
              className={`t-strong rounded-full px-6 py-3 transition-colors ${
                tab === id ? "bg-ink-900 text-white" : "border border-ink-300 hover:border-ink-900"
              }`}
            >
              {id === "login" ? t.account.loginTitle : t.account.registerTitle}
            </button>
          ))}
        </div>

        <form onSubmit={submitAuth} className="mt-8 space-y-5">
          {tab === "register" ? (
            <>
              <p>
                <label htmlFor="acc-nom" className={label}>
                  {t.account.name} <span className="text-vertex-500">*</span>
                </label>
                <input
                  id="acc-nom"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className={`${field} mt-2`}
                />
              </p>
              <p>
                <label htmlFor="acc-tel" className={label}>
                  {t.account.phone} <span className="text-vertex-500">*</span>
                </label>
                <input
                  id="acc-tel"
                  type="tel"
                  required
                  minLength={9}
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  className={`${field} mt-2`}
                  dir="ltr"
                />
              </p>
            </>
          ) : null}

          <p>
            <label htmlFor="acc-mail" className={label}>
              {t.account.email} <span className="text-vertex-500">*</span>
            </label>
            <input
              id="acc-mail"
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className={`${field} mt-2`}
              dir="ltr"
            />
          </p>
          <p>
            <label htmlFor="acc-mdp" className={label}>
              {t.account.password} <span className="text-vertex-500">*</span>
            </label>
            <input
              id="acc-mdp"
              type="password"
              required
              minLength={8}
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              className={`${field} mt-2`}
            />
            {tab === "register" ? (
              <span className="t-meta mt-1.5 block text-ink-500">{t.account.passwordHint}</span>
            ) : null}
          </p>

          {error ? (
            <p className="t-meta rounded-xl border border-vertex-200 bg-vertex-50 p-3 font-semibold text-vertex-700">
              {error}
            </p>
          ) : null}

          <button type="submit" disabled={busy} className={primary}>
            {tab === "login" ? t.account.login : t.account.register}
          </button>
        </form>

        <p className="t-meta mt-6 text-ink-600">
          {tab === "login" ? t.account.noAccount : t.account.hasAccount}{" "}
          <button
            type="button"
            onClick={() => setTab(tab === "login" ? "register" : "login")}
            className="font-semibold underline underline-offset-4"
          >
            {tab === "login" ? t.account.registerTitle : t.account.loginTitle}
          </button>
        </p>
      </div>
    );
  }

  /* ---------- Client connecté ---------- */
  return (
    <div className={embedded ? "max-w-xl" : "grid gap-12 lg:grid-cols-[1fr_1.5fr] lg:gap-16"}>
      <div className="space-y-8">
        <section className="rounded-[var(--radius-card)] border border-ink-200 bg-white p-8">
          <h2 className="t-strong">{t.account.profileTitle}</h2>
          <dl className="t-body mt-4 space-y-2 text-ink-700">
            <div>
              <dt className="sr-only">{t.account.name}</dt>
              <dd className="t-strong">{compte.name}</dd>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <dd dir="ltr">{compte.email}</dd>
              <span
                className={`t-meta rounded-full border px-2.5 py-0.5 font-semibold ${
                  compte.email_verifie
                    ? "border-ink-300 bg-ink-100 text-ink-700"
                    : "border-gold-300 bg-gold-100 text-ink-800"
                }`}
              >
                {compte.email_verifie ? t.account.verified : t.account.notVerified}
              </span>
            </div>
            {compte.phone ? (
              <div>
                <dd className="t-mono" dir="ltr">
                  {compte.phone}
                </dd>
              </div>
            ) : null}
          </dl>

          {!compte.telephone_verifie ? (
            <p className="t-meta mt-4 text-ink-500">{t.account.phoneNotVerified}</p>
          ) : null}

          <button
            type="button"
            onClick={logout}
            className="t-meta mt-6 font-semibold text-ink-600 underline underline-offset-4 hover:text-vertex-600"
          >
            {t.account.logout}
          </button>
        </section>

        {!compte.email_verifie ? (
          <section className="rounded-[var(--radius-card)] border border-gold-300 bg-gold-100 p-8">
            <h2 className="t-strong">{t.account.verifyTitle}</h2>

            {!codeSent ? (
              <button type="button" onClick={sendCode} disabled={busy} className={`${primary} mt-5`}>
                {t.account.verifySend}
              </button>
            ) : (
              <form onSubmit={confirmCode} className="mt-5 space-y-4">
                {notice ? <p className="t-meta text-ink-700">{notice}</p> : null}
                <p>
                  <label htmlFor="acc-code" className={label}>
                    {t.account.verifyCode}
                  </label>
                  <input
                    id="acc-code"
                    required
                    inputMode="numeric"
                    pattern="[0-9]{6}"
                    maxLength={6}
                    value={code}
                    onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
                    className={`${field} t-mono mt-2 tracking-[0.4em]`}
                    dir="ltr"
                  />
                </p>
                <div className="flex flex-wrap items-center gap-4">
                  <button type="submit" disabled={busy || code.length !== 6} className={primary}>
                    {t.account.verifyConfirm}
                  </button>
                  <button
                    type="button"
                    onClick={sendCode}
                    disabled={busy}
                    className="t-meta font-semibold underline underline-offset-4"
                  >
                    {t.account.verifyResend}
                  </button>
                </div>
              </form>
            )}

            {error ? (
              <p className="t-meta mt-4 rounded-xl border border-vertex-200 bg-white p-3 font-semibold text-vertex-700">
                {error}
              </p>
            ) : null}
          </section>
        ) : null}
      </div>

      {/* ---------- Historique de commandes ---------- */}
      {embedded ? null : (
      <section>
        <h2 className="t-title">{t.account.ordersTitle}</h2>

        {commandes.length === 0 ? (
          <p className="t-body mt-6 text-ink-600">{t.account.ordersEmpty}</p>
        ) : (
          <ul className="mt-6 space-y-5">
            {commandes.map((commande) => (
              <li
                key={commande.number}
                className="rounded-[var(--radius-card)] border border-ink-200 bg-white p-6"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-3">
                  <p className="t-strong t-mono">
                    {t.account.orderNumber} {commande.number}
                  </p>
                  <span
                    className={`t-meta rounded-full border px-3 py-1 font-semibold ${
                      commande.etat === "livree"
                        ? "border-ink-300 bg-ink-100 text-ink-700"
                        : commande.etat === "annulee"
                          ? "border-vertex-200 bg-vertex-50 text-vertex-700"
                          : "border-gold-300 bg-gold-100 text-ink-800"
                    }`}
                  >
                    {t.account.orderStates[commande.etat]}
                  </span>
                </div>

                <p className="t-meta t-mono mt-1 text-ink-500">
                  {new Date(commande.created_at).toLocaleDateString(
                    locale === "ar" ? "ar-DZ" : "fr-DZ",
                  )}
                  {commande.livraison
                    ? ` · ${commande.livraison.wilaya} — ${commande.livraison.commune}`
                    : ""}
                </p>

                <ul className="t-meta mt-4 space-y-1 text-ink-700">
                  {commande.items.map((item, index) => (
                    <li key={index}>
                      {item.qty} × {item.label}
                    </li>
                  ))}
                </ul>

                <div className="mt-4 flex flex-wrap items-baseline justify-between gap-3 border-t border-ink-200 pt-4">
                  <span className="t-meta font-semibold text-ink-600">
                    {commande.paiement === "paye" ? t.account.paid : t.account.codPending}
                  </span>
                  <span className="t-strong t-mono">
                    {formatDzd(commande.total_cents / 100, locale)}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
      )}
    </div>
  );
}
