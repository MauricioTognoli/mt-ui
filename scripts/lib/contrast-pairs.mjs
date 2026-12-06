import { contrast, withAlpha } from "./color.mjs";

export const contrastKinds = {
  text: { label: "Texto normal", min: 4.5 },
  "large-text": { label: "Texto grande", min: 3 },
  control: { label: "Control", min: 3 },
  focus: { label: "Indicador de foco", min: 3 },
  decorative: { label: "Decorativo", min: null },
  unsupported: { label: "Uso no soportado", min: null },
};

const surfaces = ["background", "card", "popover"];
const allSurfaces = [...surfaces, "muted", "secondary", "accent"];

export function contrastPairs() {
  const pairs = [];
  const add = (kind, label, fg, bg, options = {}) =>
    pairs.push({
      id: `${kind}:${label}`,
      kind,
      label,
      fg,
      bg,
      bgAlpha: options.bgAlpha ?? null,
      under: options.under ?? "background",
      sample: options.sample ?? (kind === "text" || kind === "large-text" ? "text" : "box"),
    });

  for (const surface of allSurfaces) {
    add("text", `foreground sobre ${surface}`, "foreground", surface);
  }
  for (const surface of allSurfaces) {
    add("text", `muted-foreground sobre ${surface}`, "muted-foreground", surface);
  }
  for (const name of [
    "card",
    "popover",
    "primary",
    "secondary",
    "accent",
    "destructive",
    "mt-success",
    "mt-warning",
    "mt-info",
  ]) {
    add("text", `${name}-foreground sobre ${name}`, `${name}-foreground`, name);
  }
  for (const surface of surfaces) {
    add("text", `primary-foreground sobre primary/90 (hover) en ${surface}`, "primary-foreground", "primary", {
      bgAlpha: 90,
      under: surface,
    });
  }
  add("text", "accent-foreground sobre accent (hover de outline)", "accent-foreground", "accent");
  for (const name of ["primary", "destructive", "mt-success", "mt-info"]) {
    for (const surface of surfaces) {
      add("text", `${name} como texto o ícono sobre ${surface}`, name, surface);
    }
  }

  add("large-text", "foreground sobre background (display)", "foreground", "background");
  add("large-text", "primary como texto grande sobre background", "primary", "background");

  for (const surface of surfaces) {
    add("control", `input (borde de control) vs ${surface}`, "input", surface);
    add("control", `primary (relleno de control) vs ${surface}`, "primary", surface);
  }
  for (const surface of allSurfaces) {
    add("focus", `ring (foco) vs ${surface}`, "ring", surface);
  }

  for (const surface of surfaces) {
    add("unsupported", `mt-warning como texto o ícono sobre ${surface}`, "mt-warning", surface, { sample: "text" });
  }
  add("unsupported", "mt-warning como relleno vs background", "mt-warning", "background");
  for (const surface of surfaces) {
    add("decorative", `border vs ${surface}`, "border", surface);
  }
  return pairs;
}

export function measurePair(pair, tokens) {
  const background = pair.bgAlpha === null ? tokens[pair.bg] : withAlpha(tokens[pair.bg], pair.bgAlpha);
  const ratio = contrast(tokens[pair.fg], background, tokens[pair.under]);
  const { min } = contrastKinds[pair.kind];
  const status = min === null ? "info" : ratio >= min ? "pass" : "fail";
  return { ratio, min, status };
}
