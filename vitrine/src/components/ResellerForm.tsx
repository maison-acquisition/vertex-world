"use client";

import { useState } from "react";

import type { Dictionary } from "@/i18n";
import { company } from "@/lib/site";

type FormStrings = Dictionary["revendeurs"]["form"];

const fieldClass =
  "t-body w-full rounded-xl border border-ink-300 bg-white px-4 py-3 outline-none transition-colors focus:border-ink-900";

/** Un champ du formulaire : libellé, astérisque si obligatoire, erreur. */
function Field({
  id,
  label,
  requiredLabel,
  error,
  span = false,
  children,
}: {
  id: string;
  label: string;
  requiredLabel?: string;
  error?: string;
  span?: boolean;
  children: React.ReactNode;
}) {
  return (
    <p className={span ? "sm:col-span-2" : ""}>
      <label htmlFor={id} className="t-label !text-ink-500">
        {label}
        {requiredLabel && (
          <span className="text-vertex-500" title={requiredLabel}>
            {" "}
            *
          </span>
        )}
      </label>
      <span className="mt-2 block">{children}</span>
      {error && <span className="t-meta mt-1.5 block text-vertex-500">{error}</span>}
    </p>
  );
}

/**
 * La demande revendeur. Elle part dans l'admin VERTEX (module Messages, avec
 * alerte e-mail) ; si l'admin ne répond pas, le formulaire compose un e-mail
 * complet vers l'adresse commerciale et l'ouvre dans la messagerie du visiteur.
 */
export function ResellerForm({ f, subject, email = company.email }: { f: FormStrings; subject: string; email?: string }) {
  const [values, setValues] = useState({
    company: "",
    contact: "",
    email: "",
    phone: "",
    wilaya: "",
    type: f.typeOptions[0] as string,
    message: "",
  });
  const [errors, setErrors] = useState<Partial<Record<keyof typeof values, string>>>({});
  const [sent, setSent] = useState(false);
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState("");
  // Piège à robots : champ invisible, laissé vide par les humains.
  const [website, setWebsite] = useState("");

  const set = (key: keyof typeof values) => (value: string) =>
    setValues((v) => ({ ...v, [key]: value }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const next: typeof errors = {};
    for (const key of ["company", "contact", "email", "phone"] as const) {
      if (!values[key].trim()) next[key] = f.required;
    }
    if (values.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())) {
      next.email = f.invalidEmail;
    }
    setErrors(next);
    if (Object.keys(next).length > 0 || sending) return;

    setSending(true);
    setSendError("");
    try {
      const res = await fetch("/api/message", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind: "revendeur", locale: document.documentElement.lang, website, fields: values }),
      });
      if (res.ok) {
        setSent(true);
        return;
      }
      if (res.status === 400 || res.status === 429) {
        setSendError((await res.json().catch(() => null))?.error ?? f.invalidEmail);
        return;
      }
    } catch {
      // réseau coupé : on tente la messagerie du visiteur
    } finally {
      setSending(false);
    }

    const body = [
      `${f.company} : ${values.company}`,
      `${f.contact} : ${values.contact}`,
      `${f.email} : ${values.email}`,
      `${f.phone} : ${values.phone}`,
      `${f.wilaya} : ${values.wilaya}`,
      `${f.type} : ${values.type}`,
      "",
      values.message,
    ].join("\n");
    window.location.href = `mailto:${email}?subject=${encodeURIComponent(
      `${subject} — ${values.company}`,
    )}&body=${encodeURIComponent(body)}`;
    setSent(true);
  }

  return (
    <form onSubmit={submit} noValidate className="grid gap-5 sm:grid-cols-2">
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
      <Field id="rf-company" label={f.company} requiredLabel={f.required} error={errors.company}>
        <input
          id="rf-company"
          name="company"
          autoComplete="organization"
          className={fieldClass}
          value={values.company}
          onChange={(e) => set("company")(e.target.value)}
        />
      </Field>

      <Field id="rf-contact" label={f.contact} requiredLabel={f.required} error={errors.contact}>
        <input
          id="rf-contact"
          name="name"
          autoComplete="name"
          className={fieldClass}
          value={values.contact}
          onChange={(e) => set("contact")(e.target.value)}
        />
      </Field>

      <Field id="rf-email" label={f.email} requiredLabel={f.required} error={errors.email}>
        <input
          id="rf-email"
          name="email"
          type="email"
          autoComplete="email"
          dir="ltr"
          className={fieldClass}
          value={values.email}
          onChange={(e) => set("email")(e.target.value)}
        />
      </Field>

      <Field id="rf-phone" label={f.phone} requiredLabel={f.required} error={errors.phone}>
        <input
          id="rf-phone"
          name="phone"
          type="tel"
          autoComplete="tel"
          dir="ltr"
          className={fieldClass}
          value={values.phone}
          onChange={(e) => set("phone")(e.target.value)}
        />
      </Field>

      <Field id="rf-wilaya" label={f.wilaya}>
        <input
          id="rf-wilaya"
          name="wilaya"
          className={fieldClass}
          value={values.wilaya}
          onChange={(e) => set("wilaya")(e.target.value)}
        />
      </Field>

      <Field id="rf-type" label={f.type}>
        <select
          id="rf-type"
          name="type"
          className={fieldClass}
          value={values.type}
          onChange={(e) => set("type")(e.target.value)}
        >
          {f.typeOptions.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
      </Field>

      <Field id="rf-message" label={f.message} span>
        <textarea
          id="rf-message"
          name="message"
          rows={5}
          placeholder={f.messagePlaceholder}
          className={`${fieldClass} resize-y`}
          value={values.message}
          onChange={(e) => set("message")(e.target.value)}
        />
      </Field>

      <div className="text-center sm:col-span-2">
        {sent ? (
          <p role="status" className="t-body font-medium text-ink-900">
            {f.success}
          </p>
        ) : (
          <>
            {sendError ? <p className="t-meta mb-3 font-semibold text-vertex-500">{sendError}</p> : null}
            <button
              type="submit"
              disabled={sending}
              className="t-strong inline-flex rounded-full bg-vertex-500 px-7 py-4 text-white transition-colors hover:bg-vertex-600 disabled:opacity-60"
            >
              {f.submit}
            </button>
          </>
        )}
      </div>
    </form>
  );
}
