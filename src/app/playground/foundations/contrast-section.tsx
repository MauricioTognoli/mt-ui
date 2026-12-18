import { T } from "@/components/language";
import { contrastKinds, contrastPairs, measurePair, type ContrastPair } from "../../../../scripts/lib/contrast-pairs.mjs";

import { Section } from "./section";
import { darkTokens, lightTokens } from "./tokens";

const pairs = contrastPairs();

const statusText = { pass: "Cumple", fail: "No cumple", info: "Informativo" } as const;
const statusClass = {
  pass: "text-mt-success",
  fail: "text-destructive",
  info: "text-muted-foreground",
} as const;
const statusMark = { pass: "✓", fail: "✗", info: "○" } as const;

function Sample({ pair }: { pair: ContrastPair }) {
  const surface = `var(--${pair.under})`;
  const bg =
    pair.bgAlpha === null
      ? `var(--${pair.bg})`
      : `color-mix(in oklab, var(--${pair.bg}) ${pair.bgAlpha}%, transparent)`;
  if (pair.sample === "text") {
    return (
      <span className="inline-flex rounded-md p-1" style={{ background: surface }}>
        <span
          data-contrast-sample={pair.kind === "unsupported" ? "unsupported" : undefined}
          className={`rounded-sm px-2 py-1 ${pair.kind === "large-text" ? "text-2xl font-semibold" : "text-sm"}`}
          style={{ background: bg, color: `var(--${pair.fg})` }}
        >
          <T>Sample text</T>
        </span>
      </span>
    );
  }
  const indicator: React.CSSProperties =
    pair.kind === "focus"
      ? { outline: `2px solid var(--${pair.fg})`, outlineOffset: "2px" }
      : pair.kind === "decorative"
        ? { border: `1px solid var(--${pair.fg})` }
        : pair.label.includes("relleno")
          ? { background: `var(--${pair.fg})` }
          : { border: `2px solid var(--${pair.fg})` };
  return (
    <span className="inline-flex rounded-md p-3" style={{ background: `var(--${pair.bg})` }}>
      <span className="block h-6 w-12 rounded-sm" style={indicator} />
    </span>
  );
}

function ContrastTable({ mode, tokens }: { mode: "claro" | "oscuro"; tokens: Record<string, string> }) {
  return (
    <div className="overflow-x-auto rounded-lg border">
      <table className="w-full min-w-176 border-collapse text-left text-sm">
        <caption className="sr-only"><T>Contrast pairs for theme</T> {mode}</caption>
        <thead className="bg-muted text-xs text-muted-foreground">
          <tr>
            <th scope="col" className="p-2 font-medium"><T>Sample</T></th>
            <th scope="col" className="p-2 font-medium">Foreground</th>
            <th scope="col" className="p-2 font-medium">Background</th>
            <th scope="col" className="p-2 font-medium"><T>Ratio</T></th>
            <th scope="col" className="p-2 font-medium"><T>Threshold</T></th>
            <th scope="col" className="p-2 font-medium"><T>Result</T></th>
            <th scope="col" className="p-2 font-medium"><T>Type</T></th>
          </tr>
        </thead>
        <tbody>
          {pairs.map((pair) => {
            const { ratio, min, status } = measurePair(pair, tokens);
            return (
              <tr key={pair.id} className="border-t align-middle">
                <td className="p-2">
                  <Sample pair={pair} />
                </td>
                <td className="p-2 font-mono text-xs">{pair.fg}</td>
                <td className="p-2 font-mono text-xs">
                  {pair.bg}
                  {pair.bgAlpha === null ? "" : `/${pair.bgAlpha}`}
                  {pair.under !== "background" || pair.bgAlpha !== null ? ` sobre ${pair.under}` : ""}
                </td>
                <td className="p-2 font-mono">{ratio.toFixed(2)}:1</td>
                <td className="p-2 font-mono">{min === null ? "sin umbral" : `${min}:1`}</td>
                <td className={`p-2 font-medium ${statusClass[status]}`}>
                  <span aria-hidden="true">{statusMark[status]} </span>
                  {statusText[status]}
                </td>
                <td className="p-2 text-xs text-muted-foreground">{contrastKinds[pair.kind].label}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function range(kind: ContrastPair["kind"], tokens: Record<string, string>, only?: string) {
  const values = pairs
    .filter((pair) => pair.kind === kind && (only === undefined || pair.fg === only))
    .map((pair) => measurePair(pair, tokens).ratio);
  return `${Math.min(...values).toFixed(2)} a ${Math.max(...values).toFixed(2)}:1`;
}

export function ContrastSection() {
  return (
    <Section
      id="contraste"
      title="Contrast"
      description="These checks use the same pairs as pnpm test:theme (scripts/lib/contrast-pairs.mjs). Transparent colors are composited in sRGB, as in the browser."
    >
      <div className="dark:hidden">
        <ContrastTable mode="claro" tokens={lightTokens} />
      </div>
      <div className="hidden dark:block">
        <ContrastTable mode="oscuro" tokens={darkTokens} />
      </div>

      <div className="grid gap-3 rounded-lg border bg-card p-4 text-sm text-card-foreground">
        <h3 className="text-lg leading-snug font-semibold"><T>Known limitations</T></h3>
        <ul className="grid list-disc gap-2 pl-5">
          <li>
            <strong className="font-medium">mt-warning</strong> solo es válido como relleno con
            mt-warning-foreground encima. Como texto, ícono o relleno suelto sobre las superficies da{" "}
            {range("unsupported", lightTokens)} en claro y {range("unsupported", darkTokens)} en oscuro, y por
            eso figura como uso no soportado.
          </li>
          <li>
            <strong className="font-medium">border</strong> es decorativo y no tiene umbral:{" "}
            {range("decorative", lightTokens)} en claro y {range("decorative", darkTokens)} en oscuro. El
            límite de un control lo da input, no border.
          </li>
        </ul>
        <h3 className="text-lg leading-snug font-semibold"><T>Not measured</T></h3>
        <ul className="grid list-disc gap-2 pl-5 text-muted-foreground">
          <li><T>Disabled text (opacity-50) is exempt under WCAG.</T></li>
          <li><T>Dialog overlay bg-black/50 and content behind it.</T></li>
          <li><T>Browser-dependent placeholders and text selection.</T></li>
          <li><T>Hover states of future variants (destructive, success, info).</T></li>
        </ul>
      </div>
    </Section>
  );
}
