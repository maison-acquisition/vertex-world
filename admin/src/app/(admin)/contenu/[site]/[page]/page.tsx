import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { fieldsOf } from "@/lib/content";
import { humanize, sectionOf } from "@/lib/labels";
import { isSite, SITES } from "@/lib/pages";
import { pubState } from "@/lib/publish";
import { Icon } from "@/components/Icon";
import { MediaField, TextField } from "../../FieldEditor";
import { PublishBar } from "../../PublishBar";

export default async function Page({ params }: { params: Promise<{ site: string; page: string }> }) {
  await requireUser("contenu");
  const { site, page } = await params;
  if (!isSite(site) || !SITES[site].pages[page]) notFound();
  const PAGES = SITES[site].pages;
  const pub = await pubState(site);
  const fields = await fieldsOf(site, page);
  const medias = fields.filter((f) => f.kind === "image" || f.kind === "video");
  const texts = fields.filter((f) => f.kind !== "image" && f.kind !== "video");
  const sections = new Map<string, typeof texts>();
  for (const f of texts) {
    const s = sectionOf(f.key);
    sections.set(s, [...(sections.get(s) ?? []), f]);
  }

  return (
    <>
      <div className="entete">
        <div>
          <Link href={`/contenu/${site}`} className="mini discret-txt ligne" style={{ gap: 4, marginBottom: 8 }}>
            <Icon name="retour" size={14} /> {SITES[site].label}
          </Link>
          <h1>{PAGES[page].label}</h1>
          <p className="sous">{PAGES[page].aide}</p>
        </div>
      </div>
      <PublishBar site={site} drafts={pub.drafts} publishAt={pub.publishAt} />
      <div className="avis" style={{ marginBottom: 20 }}>
        <Icon name="alerte" />
        <span>
          Écrivez d&apos;abord le français. Tant que l&apos;arabe ou l&apos;anglais d&apos;un texte est vide, ou date d&apos;une
          ancienne version du français, le site affiche le français dans cette langue.
        </span>
      </div>
      <div className="pile">
        {medias.length > 0 && (
          <section className="bloc">
            <div className="bloc-titre"><h2>Photos et vidéos</h2></div>
            <div className="liste">
              {medias.map((f) => (
                <MediaField key={f.key} site={site} k={f.key} kind={f.kind} initial={f.draft ?? f.value} hasDraft={!!f.draft} label={humanize(f.key).replace(/^./, (c) => c.toUpperCase())} />
              ))}
            </div>
          </section>
        )}
        {[...sections].map(([name, list]) => (
          <section className="bloc" key={name}>
            <div className="bloc-titre"><h2>{name}</h2></div>
            <div className="liste">
              {list.map((f) => (
                <TextField key={f.key} k={f.key} kind={f.kind} initial={f.draft ?? f.value} hasDraft={!!f.draft} label={humanize(f.key)} />
              ))}
            </div>
          </section>
        ))}
      </div>
    </>
  );
}
