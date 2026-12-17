import { listMetadata } from "@/catalog/lib/metadata";
import { CatalogIndexPage } from "@/components/catalog/catalog-index-page";
import { getSiteUrl } from "@/lib/site-url";

export function generateMetadata() {
  return listMetadata("component", getSiteUrl());
}

export default function Page() {
  return <CatalogIndexPage kind="component" />;
}
