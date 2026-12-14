import Link from "next/link";

/**
 * Le 404 vit sous `[locale]`, donc sans accès au paramètre de langue : il parle
 * les trois langues côte à côte plutôt que d'en deviner une.
 */
export default function NotFound() {
  return (
    <div className="bg-paper shell flex min-h-[60vh] flex-col items-center justify-center py-28 text-center">
      <p className="t-label t-mono">404</p>

      <h1 className="t-title mt-5 max-w-[20ch]">Cette page n&apos;existe pas.</h1>
      <p className="t-body mt-4 max-w-lg text-ink-600">
        Le lien est peut-être obsolète, ou l&apos;adresse mal saisie.
      </p>

      <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
        <Link
          href="/fr/catalogue"
          className="t-strong inline-flex rounded-full bg-vertex-500 px-7 py-4 text-white transition-colors hover:bg-vertex-600"
        >
          Voir le catalogue
        </Link>
        <Link
          href="/ar/catalogue"
          className="t-strong inline-flex rounded-full border border-ink-300 px-7 py-4 transition-colors hover:border-ink-900"
        >
          الكتالوج
        </Link>
        <Link
          href="/en/catalogue"
          className="t-strong inline-flex rounded-full border border-ink-300 px-7 py-4 transition-colors hover:border-ink-900"
        >
          The catalogue
        </Link>
      </div>
    </div>
  );
}
