"use client";
import { T } from "@/components/language";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useRef, useState } from "react";
import type { getDirectory } from "@/catalog/lib/directory";
import { linkClass } from "./classes";

type Sections = Pick<ReturnType<typeof getDirectory>[number], "path" | "label" | "groups">[];

export function DirectoryNav({ sections }: { sections: Sections }) {
  const pathname = usePathname();
  const category = useSearchParams().get("category");
  const current = category ? pathname + "?category=" + encodeURIComponent(category) : pathname;
  const [expanded, setExpanded] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);

  function link(href: string, title: string) {
    return (
      <Link href={href} aria-current={href === current ? "page" : undefined}
        onNavigate={() => setExpanded(false)}
        className={linkClass + " block py-1.5 aria-[current]:underline"}>
        <T>{title}</T>
      </Link>
    );
  }

  return (
    <aside className="px-4 pt-4 text-sm lg:sticky lg:top-0 lg:max-h-screen lg:self-start lg:overflow-y-auto lg:py-8"
      onKeyDown={(event) => {
        if (expanded && event.key === "Escape") {
          setExpanded(false);
          trigger.current?.focus();
        }
      }}>
      <button ref={trigger} type="button" aria-controls="directory" aria-expanded={expanded}
        className="rounded border px-3 py-2 lg:hidden focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring" onClick={() => setExpanded(!expanded)}>
        <T>Browse library</T>
      </button>
      <nav id="directory" aria-label="Library index" className={expanded ? "grid gap-5" : "hidden gap-5 lg:grid"}>
        {sections.map(({ path, label, groups }) => (
          <div key={path}>
            {link(path, "All " + label.toLowerCase())}
            {groups.map(({ title, href, links }) => (
              <div key={href} className="mt-2">
                {link(href, title)}
                <ul className="border-l pl-3">
                  {links.map((item) => <li key={item.href}>{link(item.href, item.title)}</li>)}
                </ul>
              </div>
            ))}
          </div>
        ))}
        <div>
          {link("/playground", "Playground")}
          {link("/playground/foundations", "Foundations")}
        </div>
      </nav>
    </aside>
  );
}
