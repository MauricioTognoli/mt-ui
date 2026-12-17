"use client";

import { usePathname } from 'next/navigation';
import * as React from "react";
import { ThemeProvider as NextThemesProvider } from "next-themes";

const THEME_STORAGE_KEY = "mt-ui-theme";

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const [initial] = React.useState(path.startsWith("/playground") ? "system" : "dark");
  return (
    <NextThemesProvider
      attribute="class"
      defaultTheme={initial}
      enableSystem
      enableColorScheme
      disableTransitionOnChange
      storageKey={THEME_STORAGE_KEY}
    >
      {children}
    </NextThemesProvider>
  );
}
