import { notFound } from "next/navigation";

import { itemMetadata } from "@/catalog/lib/metadata";
import { getPublicItem, getPublicItems } from "@/catalog/lib/queries";
import type { ContentKind } from "@/catalog/types";
import { getSiteUrl } from "@/lib/site-url";

import { CatalogItemPage } from "./catalog-item-page";

export type ItemRouteProps = { params: Promise<{ slug: string }> };

export function staticParams(kind: ContentKind) {
  return getPublicItems(kind).map(({ slug }) => ({ slug }));
}

export async function itemRouteMetadata(kind: ContentKind, { params }: ItemRouteProps) {
  const item = getPublicItem(kind, (await params).slug);
  return item ? itemMetadata(item, getSiteUrl()) : {};
}

export async function ItemRoute({ kind, params }: { kind: ContentKind } & ItemRouteProps) {
  const item = getPublicItem(kind, (await params).slug);
  if (!item) notFound();
  return <CatalogItemPage item={item} />;
}
