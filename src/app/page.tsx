import { SiteSearch } from "@/components/catalog/site-search";
import Link from "next/link";

const linkClass =
  "rounded-xs text-sm font-medium underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";

export default function Home() {
  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col justify-center gap-4 p-8">
      <h1 className="text-3xl font-semibold tracking-tight">MT UI</h1>
      <p className="text-muted-foreground">
        Componentes open code para React, instalables con la CLI de shadcn.
      </p>
      <SiteSearch />
      <nav aria-label="Catálogo">
        <ul className="flex flex-wrap gap-x-6 gap-y-2">
          <li>
            <Link href="/components" lang="en" className={`inline-block py-1 ${linkClass}`}>
              Components
            </Link>
          </li>
          <li>
            <Link href="/blocks" lang="en" className={`inline-block py-1 ${linkClass}`}>
              Blocks
            </Link>
          </li>
        </ul>
      </nav>
      <Link href="/playground" className={`w-fit ${linkClass}`}>
        Ir al playground
      </Link>
    </main>
  );
}
