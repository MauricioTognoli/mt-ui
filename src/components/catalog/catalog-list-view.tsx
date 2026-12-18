import { T } from "@/components/language";
import Link from "next/link";

import { kindRoutes, listHref } from "@/catalog/lib/routes";
import { filterByCategory } from "@/catalog/lib/select";
import type { CatalogCategory, ContentKind } from "@/catalog/types";

import { CatalogResults } from "./catalog-results";
import type { CatalogSummary } from "./catalog-summary";
import { CategoryFilter } from "./category-filter";
import { linkClass } from "./classes";

export function CatalogListView({
  kind,
  items,
  categories,
  requested,
}: {
  kind: ContentKind;
  items: CatalogSummary[];
  categories: CatalogCategory[];
  requested: string | undefined;
}) {
  const active = categories.find((category) => category.id === requested);
  const visible = requested ? filterByCategory(items, requested) : items;
  const noun = kindRoutes[kind].noun;
  const count = <>{visible.length} <T>{noun + (visible.length === 1 ? "" : "s")}</T></>;

  return (
    <div className="flex flex-col gap-6">
      <CategoryFilter kind={kind} categories={categories} active={requested} />
      <p role="status" className="text-sm text-muted-foreground">
        {requested && !active ? `There is no category "${requested}" with ${noun}s.` : count}
        {active ? <> <T>in</T> <T>{active.title}</T></> : null}
        {requested ? (
          <>
            {" · "}
            <Link href={listHref(kind)} className={linkClass}>
              <T>Clear filter</T>
            </Link>
          </>
        ) : null}
      </p>
      {visible.length > 0 ? <CatalogResults items={visible} /> : null}
    </div>
  );
}
