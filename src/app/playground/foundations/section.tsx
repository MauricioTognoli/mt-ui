import { T } from "@/components/language";
import * as React from "react";

export function Section({
  id,
  title,
  description,
  children,
}: {
  id: string;
  title: string;
  description?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="grid scroll-mt-8 grid-cols-[minmax(0,1fr)] gap-6 border-t pt-8">
      <header className="grid gap-2">
        <h2 id={`${id}-title`} className="text-2xl font-semibold tracking-tight">
          <T>{title}</T>
        </h2>
        {description ? <p className="max-w-prose text-sm text-muted-foreground">{typeof description === "string" ? <T>{description}</T> : description}</p> : null}
      </header>
      {children}
    </section>
  );
}

export function SubHeading({ children }: { children: React.ReactNode }) {
  return <h3 className="text-lg leading-snug font-semibold">{children}</h3>;
}
