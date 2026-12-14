import { Label } from "./ui";

/**
 * La mise en page des textes légaux, commune aux mentions et aux CGV.
 *
 * Les informations que seul VERTEX détient — registre du commerce, NIF, capital,
 * hébergeur — sont signalées en clair plutôt qu'inventées : un texte légal
 * inexact est pire qu'un texte incomplet.
 */
export type LegalSection = {
  title: string;
  paragraphs: string[];
  /** Points à faire compléter par le client avant mise en ligne. */
  toComplete?: string[];
};

export function LegalPage({
  label,
  title,
  updated,
  updatedLabel,
  toCompleteLabel,
  sections,
}: {
  label: string;
  title: string;
  updated: string;
  updatedLabel: string;
  toCompleteLabel: string;
  sections: LegalSection[];
}) {
  return (
    <>
      <div className="shell-wide pb-4 pt-14 md:pt-16">
        <Label>{label}</Label>
        <h1 className="t-display mt-5 max-w-[18ch]">{title}</h1>
        <p className="t-meta t-mono mt-5 text-ink-500">
          {updatedLabel} : {updated}
        </p>
      </div>

      <div className="shell-wide pb-24 pt-10">
        <div className="max-w-3xl space-y-12">
          {sections.map((section) => (
            <section key={section.title}>
              <h2 className="t-title">{section.title}</h2>
              {section.paragraphs.map((paragraph) => (
                <p key={paragraph} className="t-body mt-4 text-ink-700">
                  {paragraph}
                </p>
              ))}

              {section.toComplete?.length ? (
                <div className="mt-5 rounded-xl border border-gold-300 bg-gold-100 p-5">
                  <p className="t-label !text-ink-700">{toCompleteLabel}</p>
                  <ul className="mt-3 space-y-1.5">
                    {section.toComplete.map((item) => (
                      <li key={item} className="t-body flex gap-3 text-ink-800">
                        <span className="mt-2.5 inline-block h-[6px] w-[6px] shrink-0 rotate-45 bg-vertex-500" />
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </section>
          ))}
        </div>
      </div>
    </>
  );
}
