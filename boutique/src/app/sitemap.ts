import type { MetadataRoute } from "next";

import { getProducts } from "@/lib/catalog";
import { locales, SITE_URL } from "@/i18n/config";

/**
 * Le plan du site couvre les trois langues : chaque page y figure une fois par
 * locale, avec ses équivalents déclarés en `alternates`. C'est ce qui évite que
 * Google traite les versions arabe et française comme du contenu dupliqué.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const products = await getProducts();
  const segments = [
    "",
    "catalogue",
    "contact",
    "mentions-legales",
    "conditions-generales",
    ...products.map((p) => `p/${p.slug}`),
  ];

  return segments.flatMap((segment) =>
    locales.map((locale) => ({
      url: `${SITE_URL}/${locale}${segment ? `/${segment}` : ""}`,
      lastModified: new Date(),
      changeFrequency: segment.startsWith("p/") ? ("monthly" as const) : ("weekly" as const),
      priority: segment === "" ? 1 : segment === "catalogue" ? 0.9 : 0.7,
      alternates: {
        languages: Object.fromEntries(
          locales.map((l) => [l, `${SITE_URL}/${l}${segment ? `/${segment}` : ""}`]),
        ),
      },
    })),
  );
}
