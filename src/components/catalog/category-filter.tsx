import { T } from "@/components/language";
import Link from "next/link";

import { listHref } from "@/catalog/lib/routes";
import type { CatalogCategory, ContentKind } from "@/catalog/types";

import { linkClass } from "./classes";

const pillClass = `inline-flex h-8 items-center rounded-md border px-3 text-sm hover:bg-accent aria-[current=true]:border-primary aria-[current=true]:bg-primary aria-[current=true]:text-primary-foreground ${linkClass}`;

export function CategoryFilter({
  kind,
  categories,
  active,
}: {
  kind: ContentKind;
  categories: CatalogCategory[];
  active: string | undefined;
}) {
  return (
    <nav aria-label="Filter by category">
      <ul className="flex flex-wrap gap-2">
        <li>
          <Link href={listHref(kind)} aria-current={active ? undefined : "true"} className={pillClass}>
            <T>All</T>
          </Link>
        </li>
        {categories.map((category) => (
          <li key={category.id}>
            <Link
              href={listHref(kind, category.id)}
              aria-current={active === category.id ? "true" : undefined}
              className={pillClass}
            >
              <T>{category.title}</T>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
