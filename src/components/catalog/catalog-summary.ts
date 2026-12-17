import { itemHref } from "@/catalog/lib/routes";
import { displayTitle } from "@/catalog/lib/select";
import { isNewItem } from "@/catalog/lib/is-new";
import type { CatalogCategory, CatalogItem } from "@/catalog/types";

export interface CatalogSummary {
  id: string;
  href: string;
  title: string;
  description: string;
  category: string;
  categories: string[];
  categoryTitle: string;
  tags: string[];
  experimental: boolean;
  isNew: boolean;
}

export function toSummary(item: CatalogItem, categories: CatalogCategory[], referenceDate: Date): CatalogSummary {
  return {
    id: item.id,
    href: itemHref(item),
    title: displayTitle(item),
    description: item.description,
    category: item.category,
    categories: item.categories,
    categoryTitle: categories.find((category) => category.id === item.category)?.title ?? item.category,
    tags: item.tags,
    experimental: item.status === "experimental",
    isNew: isNewItem(item.publishedAt, referenceDate),
  };
}
