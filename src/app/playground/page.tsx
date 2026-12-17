import { SiteSearch } from "@/components/catalog/site-search";
import Link from "next/link";

import { ThemeSwitcher } from "@/components/theme-switcher";
import { Button } from "@/registry/mt-ui/mt-button";

import { ClickDemo } from "./click-demo";
import { DialogDemo } from "./dialog-demo";

export default function PlaygroundPage() {
  return (
    <main className="mx-auto flex max-w-2xl flex-col gap-8 p-8">
      <header className="flex flex-col gap-3">
        <h1 className="text-3xl font-semibold tracking-tight">Playground</h1>
        <ThemeSwitcher />
        <SiteSearch />
        <Link
          href="/playground/foundations"
          className="w-fit rounded-xs text-sm font-medium underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          Foundations →
        </Link>
      </header>

      <section className="grid gap-2">
        <h2 className="font-medium">Configurador de componentes</h2>
        <p>Elegí un componente y abrí Playground en su ficha para editar las propiedades y copiar el JSX.</p>
        <div className="flex gap-4">
          <Link className="underline focus-visible:outline-2 focus-visible:outline-ring" href="/components/button#examples">Configurar Button</Link>
          <Link className="underline focus-visible:outline-2 focus-visible:outline-ring" href="/components/dialog#examples">Configurar Dialog</Link>
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-sm font-medium text-muted-foreground">Instalación</h2>
        <pre className="overflow-x-auto rounded-md border bg-muted p-3">
          <code className="font-mono text-sm">pnpm dlx shadcn@latest add http://localhost:3000/r/mt-button.json</code>
        </pre>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-sm font-medium text-muted-foreground">Variantes</h2>
        <div className="flex flex-wrap items-center gap-3">
          <Button>Default</Button>
          <Button variant="outline">Outline</Button>
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-sm font-medium text-muted-foreground">Tamaños</h2>
        <div className="flex flex-wrap items-center gap-3">
          <Button size="default">Default</Button>
          <Button size="sm">Small</Button>
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-sm font-medium text-muted-foreground">Deshabilitado</h2>
        <div className="flex flex-wrap items-center gap-3">
          <Button disabled>Default</Button>
          <Button variant="outline" disabled>
            Outline
          </Button>
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-sm font-medium text-muted-foreground">Interacción</h2>
        <ClickDemo />
      </section>

      <section className="flex flex-col items-start gap-3">
        <h2 className="text-sm font-medium text-muted-foreground">Dialog</h2>
        <DialogDemo />
      </section>
    </main>
  );
}
