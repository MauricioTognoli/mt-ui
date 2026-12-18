import { T } from "@/components/language";
import { Measured } from "./measured";
import { Section, SubHeading } from "./section";

const roles = [
  { role: "Display (4xl)", classes: "text-4xl font-semibold tracking-tight leading-none", text: "Display" },
  { role: "Display (5xl)", classes: "text-5xl font-semibold tracking-tight leading-none", text: "Display" },
  { role: "Display (6xl)", classes: "text-6xl font-semibold tracking-tight leading-none", text: "Display" },
  { role: "Heading 1", classes: "text-3xl font-semibold tracking-tight leading-tight", text: "Título de nivel uno" },
  { role: "Heading 2", classes: "text-2xl font-semibold tracking-tight leading-tight", text: "Título de nivel dos" },
  { role: "Heading 3", classes: "text-xl font-semibold leading-snug", text: "Título de nivel tres" },
  { role: "Heading 4", classes: "text-lg font-semibold leading-snug", text: "Título de nivel cuatro" },
  { role: "Body", classes: "text-base", text: "Texto de cuerpo para párrafos y contenido principal." },
  {
    role: "Body (texto largo)",
    classes: "text-base leading-relaxed",
    text: "Texto de cuerpo con interlineado holgado para párrafos extensos que se leen de corrido.",
  },
  { role: "Body small", classes: "text-sm", text: "Texto de cuerpo pequeño para descripciones." },
  { role: "Label", classes: "text-sm font-medium", text: "Etiqueta de campo" },
  { role: "Caption", classes: "text-xs", text: "Leyenda o dato auxiliar" },
  { role: "Code", classes: "font-mono text-sm", text: "const theme = 'system';" },
  { role: "Code (bloque)", classes: "font-mono text-sm leading-relaxed", text: "pnpm dlx shadcn@latest add mt-button" },
];

const weights = [
  { label: "Regular 400", classes: "font-normal" },
  { label: "Medium 500", classes: "font-medium" },
  { label: "Semibold 600", classes: "font-semibold" },
];

const specimen = "Aa Bb Cc 0123456789 — El veloz murciélago";

export function TypographySection() {
  return (
    <Section
      id="tipografia"
      title="Typography"
      description="Geist and Geist Mono load only on this site. Installed components inherit your app font. These samples use paragraphs to preserve the page heading order."
    >
      <div className="grid gap-3">
        <SubHeading>Roles</SubHeading>
        <ul className="grid gap-4">
          {roles.map((item) => (
            <li key={item.role} className="grid min-w-0 gap-2 border-b pb-4 md:grid-cols-[11rem_minmax(0,1fr)] md:gap-6">
              <div className="grid content-start gap-1">
                <p className="text-sm font-medium">{item.role}</p>
                <code className="font-mono text-xs break-words text-muted-foreground">{item.classes}</code>
              </div>
              <div className="grid min-w-0 gap-2">
                <Measured kind="type" as="p" className={`${item.classes} break-words`}>
                  {item.text}
                </Measured>
              </div>
            </li>
          ))}
        </ul>
      </div>

      <div className="grid gap-3">
        <SubHeading><T>Families and weights</T></SubHeading>
        <div className="grid gap-4 md:grid-cols-2">
          <div className="grid gap-3 rounded-lg border p-4">
            <p className="text-sm font-medium">Geist (font-sans)</p>
            {weights.map((weight) => (
              <div key={weight.label} className="grid gap-1">
                <Measured kind="type" as="p" className={`text-lg ${weight.classes} font-sans break-words`}>
                  {specimen}
                </Measured>
                <span className="font-mono text-xs text-muted-foreground">{weight.label} · {weight.classes}</span>
              </div>
            ))}
          </div>
          <div className="grid gap-3 rounded-lg border p-4">
            <p className="text-sm font-medium">Geist Mono (font-mono)</p>
            {weights.map((weight) => (
              <div key={weight.label} className="grid gap-1">
                <Measured kind="type" as="p" className={`text-lg ${weight.classes} font-mono break-words`}>
                  {specimen}
                </Measured>
                <span className="font-mono text-xs text-muted-foreground">{weight.label} · {weight.classes}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </Section>
  );
}
