"use client";
import { T } from "@/components/language";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { kindRoutes } from "@/catalog/lib/routes";

import { linkClass } from "./classes";

const links = [kindRoutes.component, kindRoutes.block];

export function CatalogNavigation() {
  const pathname = usePathname();
  return (
    <nav aria-label="Catalog">
      <ul className="flex items-center gap-4">
        {links.map(({ path, label }) => {
          const exact = pathname === path;
          const inSection = pathname.startsWith(`${path}/`);
          return (
            <li key={path}>
              <Link
                href={path}
                aria-current={exact ? "page" : inSection ? "true" : undefined}
                className={`inline-block py-1 text-sm aria-[current]:underline ${linkClass}`}
              >
                <T>{label}</T>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
