import { guides } from "@/catalog/guides";
import { linkClass } from "./classes";

const sections = [
  ["examples", "Examples"], ["install", "Installation"], ["configuration", "Configuration"],
  ["properties", "Properties"], ["variants", "Variants"], ["usage", "Usage"], ["accessibility", "Accessibility"],
] as const;

export function GuideLinks({ id }: { id: string }) {
  if (!guides[id]) return null;
  return (
    <nav aria-label="On this page" className="flex flex-wrap gap-x-4 gap-y-2 text-sm">
      {sections.map(([key, title]) => <a key={key} href={"#" + key} className={linkClass + " py-1"}>{title}</a>)}
    </nav>
  );
}

export function ComponentGuide({ id }: { id: string }) {
  const guide = guides[id];
  if (!guide) return null;
  return sections.map(([key, title]) => {
    if (key === "examples" || key === "install") return null;
    return (
      <section key={key} aria-labelledby={key} className="grid min-w-0 gap-3 text-sm leading-6 wrap-anywhere">
        <h2 id={key} className="text-lg font-semibold">{title}</h2>
        {key === "properties" ? guide.properties.map(({ name, rows }) => (
          <div key={name}>
            <h3 className="font-semibold">{name}</h3>
            <dl className="divide-y">
              {rows.map(([prop, type, description]) => (
                <div key={prop} className="grid gap-1 py-2 sm:grid-cols-2">
                  <dt className="font-mono">{prop}<span className="block text-xs text-muted-foreground">{type}</span></dt>
                  <dd>{description}</dd>
                </div>
              ))}
            </dl>
          </div>
        )) : guide[key === "configuration" ? "setup" : key].map((text) => <p key={text}>{text}</p>)}
      </section>
    );
  });
}
