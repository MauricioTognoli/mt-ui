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
        <h1 className="display" lang="en">Design <em>foundations.</em></h1>
        <p className="max-w-prose text-sm text-muted-foreground">
          La paleta, la tipografía y las escalas de MT UI.
        </p>
        <div lang="en" className="home grid gap-6 py-6">
          <h2 className="text-2xl font-semibold">Color</h2>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-5">
            {Object.entries({Midnight:"#07070B",Surface:"#101017",Violet:"#703BFF",Lavender:"#C5A6FF",Ivory:"#FAF8F5"}).map(([name,color])=>
              <div className="grid gap-2" key={name}>
                <div className="h-24 rounded-lg border" style={{backgroundColor:color}}/>
                {name}<code>{color}</code>
              </div>)}
          </div>
          <h2 className="border-t pt-6 text-2xl font-semibold">Typography</h2>
          <div className="text-4xl font-bold tracking-tight md:text-6xl">Build interfaces <em>your way.</em></div>
          <code>Geist Sans / Instrument Serif / Geist Mono</code>
          <h2 className="border-t pt-6 text-2xl font-semibold">Spacing</h2>
          <div className="flex items-end gap-2 text-xs sm:gap-5">
            {[4,8,12,16,24,32,48,64].map(size=><div className="flex-1" key={size}>
              <div className="mb-2 rounded-t bg-[var(--lilac)]" style={{height:size*2}}/>{size}px
            </div>)}
          </div>
        </div>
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
