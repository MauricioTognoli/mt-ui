import { T } from "@/components/language";
import Link from "next/link";
import { Suspense } from "react";

import { getCategoriesWithItems, getCategories, getPublicItems } from "@/catalog/lib/queries";
import { kindRoutes } from "@/catalog/lib/routes";
import type { ContentKind } from "@/catalog/types";

import { CatalogBreadcrumbs } from "./catalog-breadcrumbs";
import { CatalogList } from "./catalog-list";
import { CatalogListView } from "./catalog-list-view";
import { toSummary } from "./catalog-summary";
import { linkClass } from "./classes";

const intro: Record<ContentKind, string> = {
  component: "Accessible, open code components you can install with the shadcn CLI.",
  block: "Composed sections built from MT UI components.",
};

export function CatalogIndexPage({ kind }: { kind: ContentKind }) {
  const { label, noun } = kindRoutes[kind];
  const categories = getCategories();
  const now = new Date();
  const items = getPublicItems(kind).map((item) => toSummary(item, categories, now));
  const filterCategories = getCategoriesWithItems(kind);
  const other = kindRoutes[kind === "component" ? "block" : "component"];

  return (
    <main className="mx-auto flex max-w-5xl flex-col gap-8 px-4 py-8 md:px-8">
      <CatalogBreadcrumbs crumbs={[{ label: "Home", href: "/" }, { label }]} />
      <header className="flex flex-col gap-2">
        <h1 className="display"><T>Browse</T> <em><T>{label.toLowerCase()}</T>.</em></h1>
        <p className="max-w-prose text-muted-foreground"><T>{intro[kind]}</T></p>
      </header>
      {items.length === 0 ? (
        <div className="flex flex-col items-start gap-3 rounded-lg border border-dashed p-6">
          <p className="font-medium"><T>{`No ${noun}s have been published yet.`}</T></p>
          <Link href={other.path} className={`text-sm ${linkClass}`}>
            <T>{`Browse ${other.label.toLowerCase()}`}</T>
          </Link>
        </div>
      ) : (
        <Suspense
          fallback={<CatalogListView kind={kind} items={items} categories={filterCategories} requested={undefined} />}
        >
          <CatalogList kind={kind} items={items} categories={filterCategories} />
        </Suspense>
      )}
      <div className="row border-t pt-8"><h2><T>Start with the basics.</T></h2><Link href="/playground/foundations"><T>Foundations →</T></Link></div>
    </main>
  );
}
