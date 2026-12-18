"use client";
import { useLanguage } from "@/components/language";

import * as React from "react";
import { useTheme } from "next-themes";


const copy = {
  es: {
    legend: "Tema",
    options: [
      { value: "light", label: "Claro" },
      { value: "dark", label: "Oscuro" },
      { value: "system", label: "Sistema" },
    ],
    effective: "Tema efectivo",
    resolved: { light: "claro", dark: "oscuro" } as Record<string, string>,
  },
  en: {
    legend: "Theme",
    options: [
      { value: "light", label: "Light" },
      { value: "dark", label: "Dark" },
      { value: "system", label: "System" },
    ],
    effective: "Effective theme",
    resolved: { light: "light", dark: "dark" } as Record<string, string>,
  },
} as const;

const subscribe = () => () => {};

export function ThemeSwitcher() {
  const { language: locale } = useLanguage();
  const { theme, resolvedTheme, setTheme } = useTheme();
  const text = copy[locale];
  const mounted = React.useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );

  return (
    <fieldset className="flex flex-wrap items-center gap-3">
      <legend className="sr-only">{text.legend}</legend>
      <div className="inline-flex rounded-md border border-input p-0.5">
        {text.options.map((option) => (
          <label
            key={option.value}
            className="inline-flex h-8 min-w-20 cursor-pointer items-center justify-center rounded-sm px-3 text-sm font-medium has-checked:bg-primary has-checked:text-primary-foreground has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring"
          >
            <input
              type="radio"
              name="mt-ui-theme"
              value={option.value}
              checked={mounted && theme === option.value}
              onChange={() => setTheme(option.value)}
              className="sr-only"
            />
            {option.label}
          </label>
        ))}
      </div>
      <output
        data-testid="theme-effective"
        aria-live="polite"
        className="inline-block min-w-40 text-sm text-muted-foreground"
      >
        {mounted && resolvedTheme ? `${text.effective}: ${text.resolved[resolvedTheme]}` : " "}
      </output>
    </fieldset>
  );
}
