import { T } from "@/components/language";
import { Measured, RootVar } from "./measured";
import { Section, SubHeading } from "./section";
import { baseRadius } from "./tokens";

const spacing = [
  { token: "0.5", className: "w-0.5" },
  { token: "1", className: "w-1" },
  { token: "1.5", className: "w-1.5" },
  { token: "2", className: "w-2" },
  { token: "3", className: "w-3" },
  { token: "4", className: "w-4" },
  { token: "6", className: "w-6" },
  { token: "8", className: "w-8" },
  { token: "12", className: "w-12" },
  { token: "16", className: "w-16" },
];

const controls = [
  { label: "h-8 · 32 px (mt-button sm)", className: "h-8" },
  { label: "h-9 · 36 px (mt-button default)", className: "h-9" },
  { label: "h-10 · 40 px (referencia, sin variante)", className: "h-10" },
];

const icons = [
  { label: "size-4 · 16 px", className: "size-4" },
  { label: "size-5 · 20 px", className: "size-5" },
  { label: "size-6 · 24 px", className: "size-6" },
];

const radii = [
  { name: "none", className: "rounded-none" },
  { name: "xs", className: "rounded-xs" },
  { name: "sm", className: "rounded-sm" },
  { name: "md", className: "rounded-md" },
  { name: "lg", className: "rounded-lg" },
  { name: "xl", className: "rounded-xl" },
  { name: "2xl", className: "rounded-2xl" },
  { name: "full", className: "rounded-full" },
];

export function SpacingSection() {
  return (
    <Section
      id="espaciado"
      title="Spacing and sizes"
      description="Tailwind scale (1 unit = 0.25 rem). Pixel and rem values are measured using the browser’s current root size."
    >
      <div className="grid gap-3">
        <SubHeading><T>Spacing scale</T></SubHeading>
        <ul className="grid gap-3">
          {spacing.map((item) => (
            <li key={item.token} className="grid min-w-0 gap-1 sm:grid-cols-[8rem_minmax(0,1fr)] sm:items-center sm:gap-4">
              <code className="font-mono text-xs">{item.className.replace("w-", "")} · {item.className}</code>
              <div className="flex min-w-0 flex-wrap items-center gap-3">
                <Measured kind="size" className={`h-3 shrink-0 rounded-xs bg-primary ${item.className}`} />
              </div>
            </li>
          ))}
        </ul>
      </div>

      <div className="grid gap-3">
        <SubHeading><T>Control heights</T></SubHeading>
        <ul className="grid gap-3">
          {controls.map((item) => (
            <li key={item.label} className="grid min-w-0 gap-1">
              <code className="font-mono text-xs">{item.label}</code>
              <Measured kind="size" className={`w-40 rounded-md border border-input bg-muted ${item.className}`} />
            </li>
          ))}
        </ul>
      </div>

      <div className="grid gap-3">
        <SubHeading><T>Icon sizes</T></SubHeading>
        <ul className="flex flex-wrap gap-6">
          {icons.map((item) => (
            <li key={item.label} className="grid min-w-0 gap-1">
              <code className="font-mono text-xs">{item.label}</code>
              <Measured kind="size" as="span" className={`inline-flex ${item.className}`}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true" className="size-full">
                  <circle cx="12" cy="12" r="9" />
                  <path d="M8 12l3 3 5-6" />
                </svg>
              </Measured>
            </li>
          ))}
        </ul>
      </div>
    </Section>
  );
}

export function RadiusSection() {
  return (
    <Section
      id="radios"
      title="Radii"
      description={
        <>
          Escala derivada de <RootVar name="--radius" /> (base en registry.json: {baseRadius}). El radio efectivo se lee del
          navegador.
        </>
      }
    >
      <ul className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {radii.map((item) => (
          <li key={item.name} className="grid min-w-0 content-start gap-2">
            <Measured kind="radius" className={`size-20 border-2 border-primary bg-accent ${item.className}`} />
            <code className="font-mono text-xs">{item.className}</code>
          </li>
        ))}
      </ul>
    </Section>
  );
}
