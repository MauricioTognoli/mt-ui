import { T } from "@/components/language";
import { Measured } from "./measured";
import { Section, SubHeading } from "./section";

const shadows = [
  { name: "shadow-none", className: "shadow-none" },
  { name: "shadow-xs", className: "shadow-xs" },
  { name: "shadow-sm", className: "shadow-sm" },
  { name: "shadow-md", className: "shadow-md" },
  { name: "shadow-lg", className: "shadow-lg" },
  { name: "shadow-xl", className: "shadow-xl" },
  { name: "shadow-2xl", className: "shadow-2xl" },
];

const dialogShell =
  "grid w-full max-w-sm gap-4 rounded-lg border p-6 shadow-lg";

function DialogMock({ surfaceClassName, title }: { surfaceClassName: string; title: string }) {
  return (
    <div className="relative grid min-h-72 place-items-center overflow-hidden rounded-lg border bg-background p-4">
      <div aria-hidden="true" className="absolute inset-0 grid content-start gap-2 p-4 text-sm">
        <p className="font-medium"><T>Page content</T></p>
        <p className="text-muted-foreground"><T>Background text to evaluate the overlay and separation.</T></p>
        <div className="h-8 w-40 rounded-md bg-primary" />
        <div className="h-8 w-28 rounded-md border border-input" />
      </div>
      <div aria-hidden="true" className="absolute inset-0 bg-black/50" />
      <div role="group" aria-label={title} inert className={`relative ${dialogShell} ${surfaceClassName}`}>
        <p className="text-lg leading-none font-semibold"><T>Edit name</T></p>
        <p className="text-sm text-muted-foreground"><T>Change the name shown on your profile.</T></p>
        <div className="grid gap-2">
          <span className="text-sm font-medium"><T>Name</T></span>
          <span className="flex h-9 items-center rounded-md border border-input bg-background px-3 text-sm">Mauricio</span>
        </div>
        <span className="inline-flex h-9 items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground">
          <T>Close</T>
        </span>
      </div>
    </div>
  );
}

export function ElevationSection() {
  return (
    <Section
      id="elevacion"
      title="Elevation"
      description="Tailwind shadows and surfaces. In dark mode, differences in luminance separate surfaces more clearly than shadows."
    >
      <div className="grid gap-3">
        <SubHeading><T>Shadows</T></SubHeading>
        <ul className="grid grid-cols-2 gap-6 rounded-lg bg-background p-4 sm:grid-cols-4">
          {shadows.map((item) => (
            <li key={item.name} className="grid min-w-0 content-start gap-2">
              <Measured kind="shadow" className={`h-20 rounded-lg border bg-card ${item.className}`} readoutClassName="hidden" />
              <code className="font-mono text-xs">{item.name}</code>
            </li>
          ))}
        </ul>
      </div>

      <div className="grid gap-3">
        <SubHeading><T>Surfaces</T></SubHeading>
        <div className="grid gap-4 rounded-lg border bg-background p-4 text-foreground md:grid-cols-3">
          <div className="grid gap-1 rounded-md border bg-background p-4 text-foreground">
            <code className="font-mono text-xs">bg-background</code>
            <p className="text-sm text-muted-foreground"><T>Page background</T></p>
          </div>
          <div className="grid gap-1 rounded-md border bg-card p-4 text-card-foreground">
            <code className="font-mono text-xs">bg-card</code>
            <p className="text-sm text-muted-foreground"><T>Cards and panels</T></p>
          </div>
          <div className="grid gap-1 rounded-md border bg-popover p-4 text-popover-foreground">
            <code className="font-mono text-xs">bg-popover</code>
            <p className="text-sm text-muted-foreground"><T>Menus and popovers</T></p>
          </div>
        </div>
        <p className="text-sm text-muted-foreground">Anidadas: background, card dentro y popover dentro de card.</p>
        <div className="rounded-lg border bg-background p-4">
          <div className="rounded-md border bg-card p-4 shadow-sm">
            <code className="font-mono text-xs">bg-card</code>
            <div className="mt-3 rounded-md border bg-popover p-4 text-popover-foreground shadow-md">
              <code className="font-mono text-xs">bg-popover</code>
            </div>
          </div>
        </div>
      </div>

      <div className="grid gap-3">
        <SubHeading><T>Dialog surface: A vs B</T></SubHeading>
        <p className="max-w-prose text-sm text-muted-foreground">
          <T>Both mockups share the same content, dimensions, border, shadow and overlay. Only the surface changes. mt-dialog uses option B (bg-popover text-popover-foreground).</T>
        </p>
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="grid min-w-0 gap-2">
            <code className="font-mono text-xs">A · bg-background text-foreground</code>
            <DialogMock title="Diálogo A" surfaceClassName="bg-background text-foreground" />
          </div>
          <div className="grid min-w-0 gap-2">
            <code className="font-mono text-xs">B · bg-popover text-popover-foreground</code>
            <DialogMock title="Diálogo B" surfaceClassName="bg-popover text-popover-foreground" />
          </div>
        </div>
      </div>
    </Section>
  );
}
