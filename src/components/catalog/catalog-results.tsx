import { T } from "@/components/language";
import { Sample } from '../studio';
import Link from "next/link";

import { badgeClass, tagClass } from "./classes";
import type { CatalogSummary } from "./catalog-summary";

export function CatalogResults({ items }: { items: CatalogSummary[] }) {
  return (
    <ul className="grid gap-4 sm:grid-cols-2">
      {items.map((item) => (
        <li
          key={item.id}
          className="relative flex flex-col gap-3 rounded-lg border bg-card p-4 text-card-foreground hover:bg-accent/40"
        >
          {["mt-button","mt-dialog"].includes(item.id) && <Sample dialog={item.id==="mt-dialog"}/>}<div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg font-semibold tracking-tight">
              <Link
                href={item.href}
                className="rounded-xs before:absolute before:inset-0 before:content-[''] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                {item.title}
              </Link>
            </h2>
            {item.experimental ? <span className={badgeClass}>Experimental</span> : null}
            {item.isNew ? <span className={badgeClass}><T>New</T></span> : null}
          </div>
          <p className="text-sm text-muted-foreground"><T>{item.description}</T></p>
          <div className="mt-auto flex flex-col gap-2">
            <p className="text-xs font-medium text-muted-foreground"><T>{item.categoryTitle}</T></p>
            {item.tags.length > 0 ? (
              <ul aria-label="Tags" className="flex flex-wrap gap-2">
                {item.tags.map((tag) => (
                  <li key={tag} className={tagClass}>
                    {tag}
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        </li>
      ))}
    </ul>
  );
}
