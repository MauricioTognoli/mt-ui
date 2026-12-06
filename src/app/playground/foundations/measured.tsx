"use client";

import * as React from "react";

type Kind = "type" | "size" | "radius" | "shadow";

type Spec = Record<string, string>;

const px = (value: string) => Number.parseFloat(value);
const fmt = (value: number) => `${Number(value.toFixed(2))}`;

function read(element: HTMLElement, kind: Kind): Spec {
  const style = getComputedStyle(element);
  const root = px(getComputedStyle(document.documentElement).fontSize);
  if (kind === "type") {
    const size = px(style.fontSize);
    const line = style.lineHeight === "normal" ? null : px(style.lineHeight);
    const tracking = style.letterSpacing === "normal" ? 0 : px(style.letterSpacing);
    return {
      Tamaño: `${fmt(size)} px (${fmt(size / root)} rem)`,
      Peso: style.fontWeight,
      "Line height": line === null ? "normal" : `${fmt(line)} px (${fmt(line / size)})`,
      Tracking: `${fmt(tracking)} px (${fmt(tracking / size)} em)`,
      Familia: style.fontFamily.split(",")[0].replaceAll('"', ""),
    };
  }
  if (kind === "size") {
    const rect = element.getBoundingClientRect();
    return {
      Ancho: `${fmt(rect.width)} px (${fmt(rect.width / root)} rem)`,
      Alto: `${fmt(rect.height)} px (${fmt(rect.height / root)} rem)`,
    };
  }
  if (kind === "radius") {
    const radius = px(style.borderTopLeftRadius);
    return { "Radio efectivo": `${fmt(radius)} px (${fmt(radius / root)} rem)` };
  }
  return { "box-shadow": style.boxShadow === "none" ? "none" : style.boxShadow };
}

export function Measured({
  kind,
  className,
  readoutClassName,
  as: Tag = "div",
  children,
}: {
  kind: Kind;
  className?: string;
  readoutClassName?: string;
  as?: "div" | "p" | "span";
  children?: React.ReactNode;
}) {
  const [spec, setSpec] = React.useState<Spec | null>(null);
  const ref = React.useCallback(
    (element: HTMLElement | null) => {
      if (element) setSpec(read(element, kind));
    },
    [kind],
  );

  return (
    <>
      <Tag ref={ref as React.Ref<never>} className={className}>
        {children}
      </Tag>
      <dl className={readoutClassName ?? "grid gap-0.5 text-xs text-muted-foreground"}>
        {Object.entries(spec ?? {}).map(([key, value]) => (
          <div key={key} className="flex flex-wrap gap-x-2">
            <dt>{key}:</dt>
            <dd className="font-mono break-all">{value}</dd>
          </div>
        ))}
      </dl>
    </>
  );
}

const subscribe = () => () => {};

export function RootVar({ name }: { name: string }) {
  const value = React.useSyncExternalStore(
    subscribe,
    () => getComputedStyle(document.documentElement).getPropertyValue(name).trim(),
    () => "…",
  );
  return <code className="font-mono">{name}: {value}</code>;
}
