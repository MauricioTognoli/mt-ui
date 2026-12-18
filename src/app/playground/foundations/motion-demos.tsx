"use client";
import { T } from "@/components/language";

import * as React from "react";

import { Button } from "@/registry/mt-ui/mt-button";

const durations = [
  { label: "100 ms", className: "duration-100" },
  { label: "150 ms", className: "duration-150" },
  { label: "200 ms", className: "duration-200" },
  { label: "300 ms", className: "duration-300" },
];

const easings = [
  { label: "ease-in", className: "ease-in" },
  { label: "ease-out", className: "ease-out" },
  { label: "ease-in-out", className: "ease-in-out" },
];

const query = "(prefers-reduced-motion: reduce)";

function subscribe(callback: () => void) {
  const media = window.matchMedia(query);
  media.addEventListener("change", callback);
  return () => media.removeEventListener("change", callback);
}

function Track({ label, classes, moved }: { label: string; classes: string; moved: boolean }) {
  return (
    <li className="grid gap-1">
      <span className="font-mono text-xs text-muted-foreground">{label}</span>
      <div className="h-10 w-52 rounded-md bg-muted p-1">
        <div
          data-testid="motion-marker"
          className={`size-8 rounded-sm bg-primary transition-transform motion-reduce:transition-none ${classes} ${moved ? "translate-x-44" : "translate-x-0"}`}
        />
      </div>
    </li>
  );
}

export function MotionDemos() {
  const [moved, setMoved] = React.useState(false);
  const reduced = React.useSyncExternalStore(
    subscribe,
    () => window.matchMedia(query).matches,
    () => false,
  );

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <Button onClick={() => setMoved((value) => !value)} aria-pressed={moved}>
          <T>Play</T>
        </Button>
        <output data-testid="reduced-motion" className="text-sm text-muted-foreground">
          prefers-reduced-motion: {reduced ? "reduce (activo, sin animaciones)" : "no-preference"}
        </output>
      </div>
      <div className="grid gap-6 md:grid-cols-2">
        <div className="grid gap-2">
          <h3 className="text-sm font-medium"><T>Durations (ease-out)</T></h3>
          <ul className="grid gap-3">
            {durations.map((item) => (
              <Track
                key={item.label}
                label={`${item.label} · ${item.className} ease-out`}
                classes={`${item.className} ease-out`}
                moved={moved}
              />
            ))}
          </ul>
        </div>
        <div className="grid gap-2">
          <h3 className="text-sm font-medium"><T>Curves (300 ms)</T></h3>
          <ul className="grid gap-3">
            {easings.map((item) => (
              <Track
                key={item.label}
                label={`${item.label} · duration-300`}
                classes={`duration-300 ${item.className}`}
                moved={moved}
              />
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
