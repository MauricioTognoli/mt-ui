import { LanguageProvider } from "@/components/language";
import type { Metadata } from "next";
import { GeistMono } from "geist/font/mono";
import { GeistSans } from "geist/font/sans";

import { canIndex } from "@/lib/site-url";
import { ThemeProvider } from "@/components/theme-provider";

import { Header, Footer } from "@/components/site-shell";
import { SiteSearch } from "@/components/catalog/site-search";
import "./globals.css";
import "./website.css";

export const metadata: Metadata = {
  title: "MT UI",
  robots: { index: canIndex(), follow: true },
  description: "Componentes open code para React, compatibles con el registry de shadcn.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${GeistSans.variable} ${GeistMono.variable}`} suppressHydrationWarning>
      <body className="bg-background font-sans text-foreground antialiased">
        <LanguageProvider><ThemeProvider><Header><SiteSearch /></Header>{children}<Footer/></ThemeProvider></LanguageProvider>
      </body>
    </html>
  );
}
