import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { getDirectory } from "@/catalog/lib/directory";
import { DirectoryNav } from "@/components/catalog/directory-nav";
import { SiteSearch } from "@/components/catalog/site-search";

import { CatalogNavigation } from "@/components/catalog/catalog-navigation";
import { linkClass } from "@/components/catalog/classes";
import { ThemeSwitcher } from "@/components/theme-switcher";

export const metadata: Metadata = {
  title: { template: "%s | MT UI", default: "MT UI" },
};

export default function CatalogLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <div lang="en">
      <header className="border-b">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-x-6 gap-y-3 px-4 py-3 md:px-8">
          <div className="flex items-center gap-6">
            <Link href="/" className={`inline-block py-1 text-base tracking-tight ${linkClass}`}>
              MT UI
            </Link>
            <CatalogNavigation />
          </div>
          <SiteSearch english />
          <ThemeSwitcher locale="en" />
        </div>
      </header>
      <div className="mx-auto max-w-6xl lg:grid lg:grid-cols-[13rem_minmax(0,1fr)]">
        <Suspense fallback={<aside />}>
          <DirectoryNav sections={getDirectory().map(({ path, label, groups }) => ({ path, label, groups }))} />
        </Suspense>
        <div className="min-w-0">{children}</div>
      </div>
    </div>
  );
}
