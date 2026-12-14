import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

/** Bloc de page, avec le rythme vertical du site. */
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
    <section id={id} className={`${tones[tone]} py-20 md:py-28 ${className}`}>
      {children}
    </section>
  );
}

export function Label({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <p className={`t-label ${className}`}>
      <span className="me-2.5 inline-block h-[7px] w-[7px] -translate-y-[2px] rotate-45 bg-gold-400 align-middle" />
      {children}
    </p>
  );
}

type ButtonProps = {
  children: ReactNode;
  variant?: "solid" | "outline" | "ghost" | "light";
  className?: string;
};

const buttonBase =
  "inline-flex items-center justify-center gap-2 rounded-full px-6 py-3.5 t-meta font-semibold transition-[transform,background-color,border-color,color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.97] active:duration-100";

const buttonVariants = {
  solid: "bg-vertex-500 text-white hover:bg-vertex-600 hover:-translate-y-0.5",
  outline:
    "border border-ink-300 text-ink-900 hover:border-ink-900 hover:-translate-y-0.5",
  ghost: "text-ink-900 hover:text-vertex-500",
  light: "bg-white text-ink-900 hover:bg-gold-100 hover:-translate-y-0.5",
};

export function ButtonLink({
  children,
  variant = "solid",
  className = "",
  ...rest
}: ButtonProps & ComponentProps<typeof Link>) {
  return (
    <Link className={`${buttonBase} ${buttonVariants[variant]} ${className}`} {...rest}>
      {children}
      <Arrow />
    </Link>
  );
}

export function ButtonAnchor({
  children,
  variant = "solid",
  className = "",
  ...rest
}: ButtonProps & ComponentProps<"a">) {
  return (
    <a className={`${buttonBase} ${buttonVariants[variant]} ${className}`} {...rest}>
      {children}
      <Arrow />
    </a>
  );
}

function Arrow() {
  return (
    <svg
      width="15"
      height="10"
      viewBox="0 0 15 10"
      aria-hidden="true"
      className="rtl:-scale-x-100"
    >
      <path
        d="M0 5h13M9 1l4 4-4 4"
        stroke="currentColor"
        strokeWidth="1.6"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** En-tête des pages internes. */
export function PageHero({
  label,
  title,
  lead,
  children,
}: {
  label: string;
  title: string;
  lead?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <header className="relative overflow-hidden bg-ink-100 pb-16 pt-14 md:pb-24 md:pt-20">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -end-24 -top-24 h-72 w-72 rounded-full bg-gold-200/50 blur-3xl"
      />
      <div className="shell relative">
        <div data-reveal>
          <Label>{label}</Label>
          <h1 className="t-display mt-5 max-w-4xl text-balance">{title}</h1>
          {lead && <p className="t-body font-medium mt-6 max-w-2xl text-pretty">{lead}</p>}
          {children}
        </div>
      </div>
    </header>
  );
}
