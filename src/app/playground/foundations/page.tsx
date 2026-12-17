import { SiteSearch } from "@/components/catalog/site-search";
import type { Metadata } from "next";
import Link from "next/link";

import { ThemeSwitcher } from "@/components/theme-switcher";

import { ColorsSection } from "./colors-section";
import { ContrastSection } from "./contrast-section";
import { ElevationSection } from "./elevation-section";
import { MotionDemos } from "./motion-demos";
import { RadiusSection, SpacingSection } from "./scales-sections";
import { Section } from "./section";
import { StatesSection } from "./states-section";
import { TypographySection } from "./typography-section";

export const metadata: Metadata = { title: "Foundations · MT UI" };

const sections = [
  { id: "colores", label: "Colores" },
  { id: "contraste", label: "Contraste" },
  { id: "tipografia", label: "Tipografía" },
  { id: "espaciado", label: "Espaciado y tamaños" },
  { id: "radios", label: "Radios" },
  { id: "elevacion", label: "Elevación" },
  { id: "movimiento", label: "Movimiento" },
  { id: "estados", label: "Foco y estados" },
];

const linkClass =
  "rounded-xs text-sm font-medium underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";

export default function FoundationsPage() {
  return (
    <div className="mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)] gap-8 px-4 py-8 md:px-8 lg:grid-cols-[13rem_minmax(0,1fr)]">
      <header className="grid content-start gap-4 lg:col-span-2">
        <Link href="/playground" className={`w-fit ${linkClass}`}>
          ← Playground
        </Link>
        <h1 className="text-3xl font-semibold tracking-tight">Foundations</h1>
        <p className="max-w-prose text-sm text-muted-foreground">
          Herramienta interna para inspeccionar los tokens, la tipografía y los estados del sistema de diseño de MT UI.
        </p>
        <SiteSearch />
        <ThemeSwitcher />
      </header>

      <nav aria-label="Secciones" className="lg:sticky lg:top-8 lg:self-start">
        <ul className="flex flex-wrap gap-x-4 gap-y-2 lg:flex-col lg:gap-2">
          {sections.map((section) => (
            <li key={section.id}>
              <a href={`#${section.id}`} className={linkClass}>
                {section.label}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <main className="grid min-w-0 gap-12">
        <ColorsSection />
        <ContrastSection />
        <TypographySection />
        <SpacingSection />
        <RadiusSection />
        <ElevationSection />
        <Section
          id="movimiento"
          title="Movimiento"
          description="Transiciones de transform con utilidades nativas de Tailwind. Con prefers-reduced-motion activo, las demostraciones cambian de posición sin animar."
        >
          <MotionDemos />
        </Section>
        <StatesSection />
      </main>
    </div>
  );
}
