import { getPublicItems } from "@/catalog/lib/queries";
import { listMetadata } from "@/catalog/lib/metadata";
import { CatalogIndexPage } from "@/components/catalog/catalog-index-page";
import { getSiteUrl } from "@/lib/site-url";

export function generateMetadata() {
  const meta = listMetadata("component", getSiteUrl());
  return getPublicItems("component").length ? meta : { ...meta, robots: { index: false, follow: true } };
}

export default function Page() {
  return <CatalogIndexPage kind="component" />;
}
