import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

export function Section({
  children,
  className = "",
  tone = "paper",
  id,
}: {
  children: ReactNode;
  className?: string;
  tone?: "paper" | "cream" | "ink" | "red";
  id?: string;
}) {
  const tones = {
    paper: "bg-paper text-ink-900",
    cream: "bg-ink-100 text-ink-900",
    ink: "bg-ink-900 text-ink-100",
    red: "bg-vertex-500 text-white",
  };
  return (
    <section
      id={id}
      className={`${tones[tone]} py-20 md:py-28 ${className}`}
    >
      {children}
    </section>
  );
}

/** Le petit losange or qui ouvre chaque sur-titre — repris du bouclier. */
export function Label({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <p className={`t-label ${className}`}>
      <span className="me-2.5 inline-block h-[7px] w-[7px] -translate-y-[2px] rotate-45 bg-gold-400 align-middle" />
      {children}
    </p>
  );
}

const buttonBase =
  "t-strong inline-flex items-center justify-center gap-2 rounded-full px-7 py-4 transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]";

const buttonVariants = {
  solid: "bg-vertex-500 text-white hover:bg-vertex-600 hover:-translate-y-0.5",
  outline: "border border-ink-300 text-ink-900 hover:border-ink-900 hover:-translate-y-0.5",
  ink: "bg-ink-900 text-white hover:bg-ink-800 hover:-translate-y-0.5",
  light: "bg-white text-ink-900 hover:bg-gold-100 hover:-translate-y-0.5",
  glass:
    "border border-white/35 bg-white/10 text-white backdrop-blur hover:bg-white/20 hover:-translate-y-0.5",
};

type Variant = keyof typeof buttonVariants;

export function ButtonLink({
  children,
  variant = "solid",
  className = "",
  ...rest
}: { children: ReactNode; variant?: Variant; className?: string } & ComponentProps<typeof Link>) {
  return (
    <Link className={`${buttonBase} ${buttonVariants[variant]} ${className}`} {...rest}>
      {children}
    </Link>
  );
}

export function ButtonAnchor({
  children,
  variant = "solid",
  className = "",
  ...rest
}: { children: ReactNode; variant?: Variant; className?: string } & ComponentProps<"a">) {
  return (
    <a className={`${buttonBase} ${buttonVariants[variant]} ${className}`} {...rest}>
      {children}
    </a>
  );
}

/** Une information courte posée sous un titre : « Référence », « Niveau »… */
export function Fact({ term, children }: { term: string; children: ReactNode }) {
  return (
    <div className="border-t border-ink-200 py-4">
      <dt className="t-label !text-ink-500">{term}</dt>
      <dd className="t-body mt-1.5 text-ink-900">{children}</dd>
    </div>
  );
}

export function Badge({
  children,
  tone = "gold",
}: {
  children: ReactNode;
  tone?: "gold" | "ink" | "red";
}) {
  const tones = {
    gold: "bg-gold-100 text-ink-800 border-gold-300",
    ink: "bg-ink-100 text-ink-700 border-ink-300",
    red: "bg-vertex-50 text-vertex-700 border-vertex-200",
  };
  return (
    <span
      className={`t-meta inline-flex items-center rounded-full border px-3.5 py-1.5 font-semibold ${tones[tone]}`}
    >
      {children}
    </span>
  );
}
