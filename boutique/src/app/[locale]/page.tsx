import { notFound } from "next/navigation";

import { Banner, BANNER_SLIDES } from "@/components/Banner";
import { mediaOf } from "@/lib/admin-content";
import { Rail } from "@/components/Rail";
import { RailCategoryCard, RailProductCard } from "@/components/RailCards";
import { getBestSellers, getCatalog } from "@/lib/catalog";
import { getDictionary } from "@/i18n";
import { isLocale, path, type Locale } from "@/i18n/config";

export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const typed = locale as Locale;
  const t = await getDictionary(typed);

  const { products, categories } = await getCatalog();
  const bestSellers = await getBestSellers(10);

  /** La vignette d'une famille : le produit qu'on a le mieux photographié. */
  const coverOf = (id: string) =>
    products
      .filter((p) => p.category === id && p.images.length > 0)
      .sort((a, b) => b.images.length - a.images.length)[0]?.images[0];

  return (
    <>
      <Banner t={t} slides={await Promise.all(BANNER_SLIDES.map(mediaOf))} />

      {/* Le filet chevron ouvre la page sur fond blanc, juste sous la photo. */}
      <div className="bg-paper pt-0">
        <div className="chevron-rule" />
      </div>

      <div id="categories" className="bg-paper py-20 md:py-28 scroll-mt-24">
        <Rail
          title={t.home.categoriesHeading}
          href={path(typed, "catalogue")}
          linkLabel={t.nav.allCategories}
        >
          {categories.map((category) => (
            <RailCategoryCard
              key={category.id}
              category={category}
              cover={coverOf(category.id)}
              locale={typed}
              t={t}
            />
          ))}
        </Rail>
      </div>

      <div className="bg-ink-100 py-20 md:py-28">
        <Rail title={t.home.bestTitle} href={path(typed, "catalogue")} linkLabel={t.home.seeAll}>
          {bestSellers.map((product) => (
            <RailProductCard key={product.ref} product={product} locale={typed} t={t} />
          ))}
        </Rail>
      </div>

      <div className="chevron-rule" />

    </>
  );
}
