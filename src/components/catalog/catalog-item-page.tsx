import { ComponentGuide, GuideLinks } from "./component-guide";
import { ItemExamples } from "./item-examples";
import Link from "next/link";

import {
  getAdjacentItems,
  getCategories,
  getPublicItemById,
  getRelatedItems,
} from "@/catalog/lib/queries";
import { itemHref, kindRoutes, listHref } from "@/catalog/lib/routes";
import { displayTitle } from "@/catalog/lib/select";
import { isNewItem } from "@/catalog/lib/is-new";
import type { CatalogItem } from "@/catalog/types";

import { CatalogBreadcrumbs } from "./catalog-breadcrumbs";
import { badgeClass, linkClass, tagClass } from "./classes";

const termClass = "text-sm font-medium text-muted-foreground";
const mono = "font-mono text-sm";

function Pager({ item }: { item: CatalogItem }) {
  const { previous, next } = getAdjacentItems(item);
  if (!previous && !next) return null;
  const cardClass =
    "flex flex-col gap-1 rounded-lg border p-4 hover:bg-accent/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";
  return (
    <nav aria-label="Previous and next" className="grid gap-4 sm:grid-cols-2">
      {previous ? (
        <Link href={itemHref(previous)} rel="prev" className={cardClass}>
          <span className="text-xs text-muted-foreground">Previous</span>
          <span className="font-medium">{displayTitle(previous)}</span>
        </Link>
      ) : (
        <span aria-hidden="true" className="hidden sm:block" />
      )}
      {next ? (
        <Link href={itemHref(next)} rel="next" className={`${cardClass} sm:items-end sm:text-right`}>
          <span className="text-xs text-muted-foreground">Next</span>
          <span className="font-medium">{displayTitle(next)}</span>
        </Link>
      ) : null}
    </nav>
  );
}

export function CatalogItemPage({ item }: { item: CatalogItem }) {
  const { label } = kindRoutes[item.kind];
  const title = displayTitle(item);
  const category = getCategories().find((candidate) => candidate.id === item.category);
  const related = getRelatedItems(item);
  const { external, local, shadcn } = item.dependencies;
  const isNew = isNewItem(item.publishedAt, new Date());
  const registryDependencies = [
    ...local.map((id) => ({ id, item: getPublicItemById(id) })),
    ...shadcn.map((id) => ({ id, item: undefined })),
  ];

  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-8 px-4 py-8 md:px-8">
      <CatalogBreadcrumbs
        crumbs={[{ label: "Home", href: "/" }, { label, href: kindRoutes[item.kind].path }, { label: title }]}
      />

      <header className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
          {item.status === "experimental" ? <span className={badgeClass}>Experimental</span> : null}
          {isNew ? <span className={badgeClass}>New</span> : null}
        </div>
        <p className="max-w-prose text-muted-foreground">{item.description}</p>
      </header>

      {item.status !== "draft" && <GuideLinks id={item.id} />}
      <ItemExamples item={item} />
      <ComponentGuide id={item.id} />

      <section aria-labelledby="details" className="flex flex-col gap-3">
        <h2 id="details" className="text-lg font-semibold tracking-tight">
          Details
        </h2>
        <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-[10rem_minmax(0,1fr)]">
          <dt className={termClass}>Category</dt>
          <dd>
            <Link href={listHref(item.kind, item.category)} className={`text-sm ${linkClass}`}>
              {category?.title ?? item.category}
            </Link>
          </dd>
          <dt className={termClass}>Registry ID</dt>
          <dd className={`${mono} break-all`}>{item.id}</dd>
          {item.tags.length > 0 ? (
            <>
              <dt className={termClass}>Tags</dt>
              <dd>
                <ul className="flex flex-wrap gap-2">
                  {item.tags.map((tag) => (
                    <li key={tag} className={tagClass}>
                      {tag}
                    </li>
                  ))}
                </ul>
              </dd>
            </>
          ) : null}
          {item.publishedAt ? (
            <>
              <dt className={termClass}>Published</dt>
              <dd className="text-sm">
                <time dateTime={item.publishedAt}>{item.publishedAt}</time>
              </dd>
            </>
          ) : null}
        </dl>
      </section>

      <section aria-labelledby="dependencies" className="flex flex-col gap-3">
        <h2 id="dependencies" className="text-lg font-semibold tracking-tight">
          Dependencies
        </h2>
        <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-[10rem_minmax(0,1fr)]">
          <dt className={termClass}>npm packages</dt>
          <dd>
            {external.length > 0 ? (
              <ul className="flex flex-col gap-1">
                {external.map((name) => (
                  <li key={name} className={`${mono} break-all`}>
                    {name}
                  </li>
                ))}
              </ul>
            ) : (
              <span className="text-sm text-muted-foreground">None</span>
            )}
          </dd>
          <dt className={termClass}>Registry items</dt>
          <dd>
            {registryDependencies.length > 0 ? (
              <ul className="flex flex-col gap-1">
                {registryDependencies.map(({ id, item: target }) => (
                  <li key={id} className={`${mono} break-all`}>
                    {target ? (
                      <Link href={itemHref(target)} className={linkClass}>
                        {id}
                      </Link>
                    ) : (
                      id
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <span className="text-sm text-muted-foreground">None</span>
            )}
          </dd>
        </dl>
      </section>

      {related.length > 0 ? (
        <section aria-labelledby="related" className="flex flex-col gap-3">
          <h2 id="related" className="text-lg font-semibold tracking-tight">
            Related
          </h2>
          <ul className="flex flex-wrap gap-x-4 gap-y-2">
            {related.map((target) => (
              <li key={target.id}>
                <Link href={itemHref(target)} className={`inline-block py-1 text-sm ${linkClass}`}>
                  {displayTitle(target)}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <Pager item={item} />
    </main>
  );
}
