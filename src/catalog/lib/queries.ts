import { catalog } from "../generated/catalog";
import type { CatalogCategory, CatalogItem, ContentKind } from "../types";
import {
  adjacentItems,
  categoriesWithItems,
  featuredItems,
  filterByCategory,
  findItem,
  isVisible,
  resolveRelated,
  sortItems,
} from "./select";

const includeDrafts = process.env.NODE_ENV !== "production";

const publicItems = sortItems(
  catalog.items.filter((item) => isVisible(item, includeDrafts)),
  catalog.categories,
);

export function getCategories(): CatalogCategory[] {
  return catalog.categories;
}

export function getPublicItems(kind: ContentKind): CatalogItem[] {
  return publicItems.filter((item) => item.kind === kind);
}

export function getPublicItem(kind: ContentKind, slug: string): CatalogItem | undefined {
  return findItem(publicItems, kind, slug);
}

export function getCategoriesWithItems(kind: ContentKind): CatalogCategory[] {
  return categoriesWithItems(getPublicItems(kind), catalog.categories);
}

export function getItemsByCategory(kind: ContentKind, categoryId: string): CatalogItem[] {
  return filterByCategory(getPublicItems(kind), categoryId);
}

export function getRelatedItems(item: CatalogItem): CatalogItem[] {
  return resolveRelated(item, publicItems);
}

export function getAdjacentItems(item: CatalogItem): { previous?: CatalogItem; next?: CatalogItem } {
  return adjacentItems(item, publicItems);
}

export function getFeaturedItems(kind: ContentKind): CatalogItem[] {
  return featuredItems(getPublicItems(kind));
}

export function getPublicItemById(id: string): CatalogItem | undefined {
  return publicItems.find((item) => item.id === id);
}
