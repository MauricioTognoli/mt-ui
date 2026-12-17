import type { Metadata } from "next";

import type { CatalogItem, ContentKind } from "../types";
import { itemHref, kindRoutes } from "./routes.ts";
import { displayTitle } from "./select.ts";

const SITE_NAME = "MT UI";

const listDescriptions: Record<ContentKind, string> = {
  component: "Browse the accessible, open code components available in MT UI.",
  block: "Browse the composed blocks available in MT UI.",
};

function openGraph(title: string, description: string, url: string | undefined): Metadata["openGraph"] {
  return { title: `${title} | ${SITE_NAME}`, description, type: "website", siteName: SITE_NAME, ...(url ? { url } : {}) };
}

export function itemMetadata(item: CatalogItem, siteUrl: string | undefined): Metadata {
  const title = item.seo?.title ?? displayTitle(item);
  const description = item.seo?.description ?? item.description;
  const url = siteUrl ? `${siteUrl}${itemHref(item)}` : undefined;
  return {
    title,
    description,
    ...(url ? { alternates: { canonical: url } } : {}),
    twitter: { card: "summary", title: `${title} | ${SITE_NAME}`, description },
    openGraph: openGraph(title, description, url),
  };
}

export function listMetadata(kind: ContentKind, siteUrl: string | undefined): Metadata {
  const { label, path } = kindRoutes[kind];
  const description = listDescriptions[kind];
  const url = siteUrl ? `${siteUrl}${path}` : undefined;
  return {
    title: label,
    description,
    ...(url ? { alternates: { canonical: url } } : {}),
    twitter: { card: "summary", title: `${label} | ${SITE_NAME}`, description },
    openGraph: openGraph(label, description, url),
  };
}
