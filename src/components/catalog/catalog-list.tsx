"use client";

import { useSearchParams } from "next/navigation";

import type { CatalogCategory, ContentKind } from "@/catalog/types";

import { CatalogListView } from "./catalog-list-view";
import type { CatalogSummary } from "./catalog-summary";

export function CatalogList({
  kind,
  items,
  categories,
}: {
  kind: ContentKind;
  items: CatalogSummary[];
  categories: CatalogCategory[];
}) {
  const requested = useSearchParams().get("category") || undefined;
  return <CatalogListView kind={kind} items={items} categories={categories} requested={requested} />;
}
