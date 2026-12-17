import type { Metadata } from "next";
import { Suspense } from "react";
import { getDirectory } from "@/catalog/lib/directory";
import { DirectoryNav } from "@/components/catalog/directory-nav";

import { CatalogNavigation } from "@/components/catalog/catalog-navigation";
import { ThemeSwitcher } from "@/components/theme-switcher";

export const metadata: Metadata = {
  title: { template: "%s | MT UI", default: "MT UI" },
};

export default function CatalogLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <div lang="en" className="library">
      <div className="border-b">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-x-6 gap-y-3 px-4 py-3 md:px-8">
          <div className="flex items-center gap-6">
            <CatalogNavigation />
          </div>

          <ThemeSwitcher locale="en" />
        </div>
      </div>
      <div className="mx-auto max-w-6xl lg:grid lg:grid-cols-[13rem_minmax(0,1fr)]">
        <Suspense fallback={<aside />}>
          <DirectoryNav sections={getDirectory().map(({ path, label, groups }) => ({ path, label, groups }))} />
        </Suspense>
        <div className="min-w-0">{children}</div>
      </div>
    </div>
  );
}
