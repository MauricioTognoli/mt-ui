import type { CatalogItem, ContentKind } from "../types";

export const kindRoutes: Record<ContentKind, { path: string; label: string; noun: string }> = {
  component: { path: "/components", label: "Components", noun: "component" },
  block: { path: "/blocks", label: "Blocks", noun: "block" },
};

export function itemHref(item: Pick<CatalogItem, "kind" | "slug">): string {
  return `${kindRoutes[item.kind].path}/${item.slug}`;
}

export function listHref(kind: ContentKind, categoryId?: string): string {
  const base = kindRoutes[kind].path;
  return categoryId ? `${base}?category=${encodeURIComponent(categoryId)}` : base;
}
