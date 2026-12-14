"use client";

import { useState } from "react";

import type { Dictionary } from "@/i18n";

/**
 * Le formulaire de contact.
 *
 * Il n'y a pas encore de service d'envoi côté serveur : à la validation, le
 * message est composé dans le logiciel de messagerie de la personne, vers
 * l'adresse de VERTEX. C'est honnête et ça marche partout — dès qu'un
 * fournisseur d'e-mail sera branché (Brevo par exemple), il suffira de
 * remplacer `submit` par un appel à une route serveur.
 */

type FormState = {
  name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
};

const fieldClass =
  "t-body w-full rounded-xl border border-ink-300 bg-white px-4 py-3 outline-none transition-colors focus:border-ink-900";

/**
 * Le champ est défini **hors** du composant parent : défini à l'intérieur, il
 * serait recréé à chaque frappe et l'input perdrait le focus.
 */
function Field({
  id,
  label,
  value,
  onChange,
  type = "text",
  required = false,
  area = false,
  requiredLabel,
}: {
  id: keyof FormState;
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  required?: boolean;
  area?: boolean;
  requiredLabel: string;
}) {
  return (
    <p className={area ? "sm:col-span-2" : ""}>
      <label htmlFor={id} className="t-label !text-ink-500">
        {label}
        {required ? (
          <span className="text-vertex-500" title={requiredLabel}>
            {" *"}
          </span>
        ) : null}
      </label>
      {area ? (
        <textarea
          id={id}
          required={required}
          rows={6}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className={`${fieldClass} mt-2 resize-y`}
        />
      ) : (
        <input
          id={id}
          type={type}
          required={required}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className={`${fieldClass} mt-2`}
        />
      )}
    </p>
  );
}

export function ContactForm({ t, email }: { t: Dictionary; email: string }) {
  const [form, setForm] = useState<FormState>({
    name: "",
    email: "",
    phone: "",
    subject: "",
    message: "",
  });

  const [sent, setSent] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  // Piège à robots : champ invisible, laissé vide par les humains.
  const [website, setWebsite] = useState("");

  const set = (key: keyof FormState) => (value: string) =>
    setForm((previous) => ({ ...previous, [key]: value }));

  /** Le message part dans l'admin (module Messages) ; sans admin joignable, la messagerie du visiteur s'ouvre. */
  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (sending) return;
    setSending(true);
    setError("");
    try {
      const res = await fetch("/api/message", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind: "contact", locale: document.documentElement.lang, website, fields: form }),
      });
      if (res.ok) {
        setSent(true);
        return;
      }
      if (res.status === 400 || res.status === 429) {
        setError((await res.json().catch(() => null))?.error ?? t.contact.sendError);
        return;
      }
    } catch {
      // réseau coupé : on tente la messagerie du visiteur
    } finally {
      setSending(false);
    }
    const body = [
      `${t.contact.name} : ${form.name}`,
      `${t.contact.email} : ${form.email}`,
      `${t.contact.phone} : ${form.phone}`,
      "",
      form.message,
    ].join("\n");
    window.location.href = `mailto:${email}?subject=${encodeURIComponent(
      form.subject || t.contact.formTitle,
    )}&body=${encodeURIComponent(body)}`;
  }

  if (sent) {
    return (
      <p role="status" className="t-body rounded-[var(--radius-card)] border border-ink-200 bg-white p-6 font-medium text-ink-900">
        {t.contact.sent}
      </p>
    );
  }

  return (
    <form onSubmit={submit} className="grid gap-5 sm:grid-cols-2">
      <input
        type="text"
        name="website"
        value={website}
        onChange={(e) => setWebsite(e.target.value)}
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        className="absolute -left-[9999px] h-px w-px opacity-0"
      />
      <Field
        id="name"
        label={t.contact.name}
        value={form.name}
        onChange={set("name")}
        required
        requiredLabel={t.contact.required}
      />
      <Field
        id="email"
        label={t.contact.email}
        type="email"
        value={form.email}
        onChange={set("email")}
        required
        requiredLabel={t.contact.required}
      />
      <Field
        id="phone"
        label={t.contact.phone}
        type="tel"
        value={form.phone}
        onChange={set("phone")}
        requiredLabel={t.contact.required}
      />
      <Field
        id="subject"
        label={t.contact.subject}
        value={form.subject}
        onChange={set("subject")}
        requiredLabel={t.contact.required}
      />
      <Field
        id="message"
        label={t.contact.message}
        value={form.message}
        onChange={set("message")}
        required
        area
        requiredLabel={t.contact.required}
      />

      <div className="sm:col-span-2">
        {error ? <p className="t-meta mb-3 font-semibold text-vertex-700">{error}</p> : null}
        <button
          type="submit"
          disabled={sending}
          className="t-strong inline-flex rounded-full bg-vertex-500 px-7 py-4 text-white transition-colors hover:bg-vertex-600 disabled:opacity-60"
        >
          {t.contact.send}
        </button>
        <p className="t-meta mt-3 text-ink-500">{t.contact.sendNote}</p>
      </div>
    </form>
  );
}
