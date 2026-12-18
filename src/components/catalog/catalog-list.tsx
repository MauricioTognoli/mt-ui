"use client";
import { useLanguage } from "@/components/language";

import { useState } from 'react';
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
  const { t } = useLanguage();
  const requested = useSearchParams().get("category") || undefined;
  const [query,setQuery]=useState("");
  const matches=items.filter(item=>[item.title,item.categoryTitle,t(item.categoryTitle),...item.tags].join(" ").toLowerCase().includes(query.trim().toLowerCase()));
  return <>
    <input className="rounded-lg border bg-card p-4" type="search" aria-label={t("Filter catalog")} placeholder={t("Search by name, category or tag…")} value={query} onChange={event=>setQuery(event.target.value)}/>
    <CatalogListView kind={kind} items={matches} categories={categories} requested={requested} />
  </>;
}
