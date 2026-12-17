import type { CatalogCategory, CatalogItem, ContentKind } from "../types";

interface Categorized {
  category: string;
  categories: string[];
}

const collator = new Intl.Collator("en");

export function displayTitle(item: Pick<CatalogItem, "title">): string {
  return item.title.replace(/^MT\s+/, "");
}

export function isVisible(item: Pick<CatalogItem, "status">, includeDrafts: boolean): boolean {
  return includeDrafts || item.status !== "draft";
}

export function sortItems<T extends Pick<CatalogItem, "id" | "title" | "category">>(
  items: readonly T[],
  categories: readonly CatalogCategory[],
): T[] {
  const order = new Map(categories.map((category) => [category.id, category.order]));
  const rank = (item: T) => order.get(item.category) ?? Number.MAX_SAFE_INTEGER;
  return [...items].sort(
    (a, b) => rank(a) - rank(b) || collator.compare(displayTitle(a), displayTitle(b)) || collator.compare(a.id, b.id),
  );
}

export function itemCategoryIds(item: Categorized): string[] {
  return [item.category, ...item.categories.filter((id) => id !== item.category)];
}

export function categoriesWithItems(
  items: readonly Categorized[],
  categories: readonly CatalogCategory[],
): CatalogCategory[] {
  const used = new Set(items.flatMap(itemCategoryIds));
  return categories.filter((category) => used.has(category.id)).sort((a, b) => a.order - b.order);
}

export function filterByCategory<T extends Categorized>(items: readonly T[], categoryId: string): T[] {
  return items.filter((item) => itemCategoryIds(item).includes(categoryId));
}

export function findItem<T extends Pick<CatalogItem, "kind" | "slug">>(
  items: readonly T[],
  kind: ContentKind,
  slug: string,
): T | undefined {
  return items.find((item) => item.kind === kind && item.slug === slug);
}

export function resolveRelated<T extends Pick<CatalogItem, "id">>(
  item: { related: readonly string[] },
  items: readonly T[],
): T[] {
  return item.related
    .map((id) => items.find((candidate) => candidate.id === id))
    .filter((candidate): candidate is T => candidate !== undefined);
}

export function adjacentItems<T extends Pick<CatalogItem, "id" | "kind">>(
  item: Pick<CatalogItem, "id" | "kind">,
  sorted: readonly T[],
): { previous?: T; next?: T } {
  const siblings = sorted.filter((candidate) => candidate.kind === item.kind);
  const index = siblings.findIndex((candidate) => candidate.id === item.id);
  if (index === -1) return {};
  return { previous: siblings[index - 1], next: siblings[index + 1] };
}

export function featuredItems<T extends Pick<CatalogItem, "featured">>(items: readonly T[]): T[] {
  return items.filter((item) => item.featured);
}
