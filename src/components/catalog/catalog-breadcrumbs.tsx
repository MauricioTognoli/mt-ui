import { T } from "@/components/language";
import Link from "next/link";

import { linkClass } from "./classes";

export interface Crumb {
  label: string;
  href?: string;
}

export function CatalogBreadcrumbs({ crumbs }: { crumbs: Crumb[] }) {
  return (
    <nav aria-label="Breadcrumb">
      <ol className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
        {crumbs.map((crumb, index) => (
          <li key={crumb.label} className="flex items-center gap-2">
            {index > 0 ? <span aria-hidden="true">/</span> : null}
            {crumb.href ? (
              <Link href={crumb.href} className={`py-1 ${linkClass}`}>
                <T>{crumb.label}</T>
              </Link>
            ) : (
              <span aria-current="page" className="py-1 font-medium text-foreground">
                <T>{crumb.label}</T>
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
