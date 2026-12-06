import type { Metadata } from "next";

import "./globals.css";

export const metadata: Metadata = {
  title: "MT UI",
  description: "Componentes open code para React, compatibles con el registry de shadcn.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es">
      <body className="bg-background text-foreground antialiased">{children}</body>
    </html>
  );
}
