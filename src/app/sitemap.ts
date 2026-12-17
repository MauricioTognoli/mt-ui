import type { MetadataRoute } from "next";
import { getPublicItems } from "@/catalog/lib/queries";
import { itemHref, listHref } from "@/catalog/lib/routes";
import { canIndex, getSiteUrl } from "@/lib/site-url";

export default function sitemap(): MetadataRoute.Sitemap {
  if (!canIndex()) return [];
  const origin = getSiteUrl();
  const paths = ["/"];
  for (const kind of ["component", "block"] as const) {
    const items = getPublicItems(kind).filter((item) => item.status !== "draft");
    if (items.length) paths.push(listHref(kind), ...items.map(itemHref));
  }
  return paths.map((pathname) => ({ url: origin + pathname }));
}
