import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { getDictionary } from "@/i18n";
import { isLocale, localeMeta, type Locale } from "@/i18n/config";
import { PageHero, Section } from "@/components/ui";
import { BreadcrumbJsonLd } from "@/components/JsonLd";
import { getPosts, pick } from "@/lib/admin";

type Params = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const t = await getDictionary(locale);
  return {
    title: t.meta.actualites.title,
    description: t.meta.actualites.description,
    alternates: { canonical: `/${locale}/blog` },
    openGraph: { title: t.meta.actualites.title, description: t.meta.actualites.description },
  };
}

export default async function NewsPage({ params }: Params) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const typed = locale as Locale;
  const t = await getDictionary(typed);
  const posts = await getPosts();
  const date = new Intl.DateTimeFormat(localeMeta[typed].htmlLang, { day: "numeric", month: "long", year: "numeric" });

  return (
    <>
      <BreadcrumbJsonLd
        locale={typed}
        trail={[
          { name: t.nav.home, href: "" },
          { name: t.nav.blog, href: "blog" },
        ]}
      />
      <PageHero label={t.actualites.label} title={t.actualites.title} lead={t.actualites.lead} />

      <Section>
        <div className="shell">
          {posts.length === 0 ? (
            <p className="t-body mx-auto max-w-2xl text-center text-steel-500">{t.actualites.empty}</p>
          ) : (
            <ol className="mx-auto flex max-w-2xl flex-col gap-8">
              {posts.map((post) => {
                const text = pick(post.body, typed);
                return (
                  <li key={post.id} data-reveal>
                    <article className="overflow-hidden rounded-3xl border border-ink-200 bg-white">
                      <header className="flex items-center justify-between gap-4 px-6 pt-6">
                        <time dateTime={post.date} className="t-meta text-steel-500">
                          {date.format(new Date(post.date))}
                        </time>
                        {post.pinned && (
                          <span className="t-meta rounded-full bg-vertex-500 px-3 py-1 font-semibold text-white">
                            {t.actualites.pinned}
                          </span>
                        )}
                      </header>
                      {text && <p className="t-body whitespace-pre-line px-6 pb-2 pt-4 text-pretty">{text}</p>}
                      {post.media.length > 0 && (
                        <div className={`mt-4 grid gap-1 ${post.media.length > 1 ? "grid-cols-2" : ""}`}>
                          {post.media.map((m, i) =>
                            m.type === "video" ? (
                              <video key={m.url} src={m.url} controls playsInline preload="metadata" className="aspect-square w-full bg-ink-100 object-cover" />
                            ) : (
                              // Photos d'origine de l'admin, déjà réduites à 2000 px en WebP.
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                key={m.url}
                                src={m.url}
                                alt=""
                                width={m.width}
                                height={m.height}
                                loading={i < 2 ? "eager" : "lazy"}
                                className={`w-full bg-ink-100 ${post.media.length > 1 ? "aspect-square object-cover" : "h-auto"}`}
                              />
                            ),
                          )}
                        </div>
                      )}
                      {!post.media.length && <div className="pb-4" />}
                    </article>
                  </li>
                );
              })}
            </ol>
          )}
        </div>
      </Section>
    </>
  );
}
