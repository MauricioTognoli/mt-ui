"use client";
import { T } from "@/components/language";

import { copyText } from "@/lib/copy-text";
import * as React from "react";

type Status = "idle" | "copied" | "error";

export function CopyButton({
  label,
  light,
  dark,
  children,
}: {
  label: string;
  light: string;
  dark?: string;
  children: React.ReactNode;
}) {
  const [status, setStatus] = React.useState<Status>("idle");
  const timer = React.useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  React.useEffect(() => () => clearTimeout(timer.current), []);

  async function copy() {
    const isDark = document.documentElement.classList.contains("dark");
    const ok = await copyText(isDark && dark !== undefined ? dark : light);
    setStatus(ok ? "copied" : "error");
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setStatus("idle"), 2000);
  }

  return (
    <span className="flex min-w-0 items-start gap-2">
      <button
        type="button"
        onClick={copy}
        aria-label={`Copiar ${label}`}
        className="min-w-0 rounded-xs text-left font-mono text-xs break-all underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        {children}
      </button>
      <span role="status" className="shrink-0 text-xs text-muted-foreground">
        {status === "copied" ? "Copiado" : ""}
        {status === "error" ? (
          <span className="text-destructive"><T>Copy failed</T></span>
        ) : null}
      </span>
    </span>
  );
}
