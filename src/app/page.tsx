import Link from "next/link";

export default function Home() {
  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col justify-center gap-4 p-8">
      <h1 className="text-3xl font-semibold">MT UI</h1>
      <p className="text-muted-foreground">
        Componentes open code para React, instalables con la CLI de shadcn.
      </p>
      <Link href="/playground" className="w-fit text-sm font-medium underline underline-offset-4">
        Ir al playground
      </Link>
    </main>
  );
}
