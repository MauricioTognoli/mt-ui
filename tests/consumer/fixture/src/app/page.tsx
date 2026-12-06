"use client";

import { useEffect, useState } from "react";

import { Button } from "@/components/ui/mt-button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/mt-dialog";

export default function Page() {
  const [submits, setSubmits] = useState(0);
  const [submitters, setSubmitters] = useState<string[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setHydrated(true);
  }, []);

  return (
    <main data-hydrated={hydrated} className="flex flex-col gap-8 p-8">
      <form
        className="flex items-center gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          const submitter = (event.nativeEvent as SubmitEvent).submitter;
          setSubmits((value) => value + 1);
          setSubmitters((value) => [...value, submitter?.textContent ?? ""]);
        }}
      >
        <Button>Sin type</Button>
        <Button type="submit">Enviar</Button>
        <output data-testid="submits">{submits}</output>
        <output data-testid="submitters">{submitters.join(",")}</output>
      </form>

      <section data-testid="probes" className="flex flex-wrap items-center gap-3">
        <span data-testid="probe-success" className="bg-mt-success p-2 text-mt-success-foreground">
          Éxito
        </span>
        <span data-testid="probe-warning" className="bg-mt-warning p-2 text-mt-warning-foreground">
          Aviso
        </span>
        <span data-testid="probe-info" className="bg-mt-info p-2 text-mt-info-foreground">
          Info
        </span>
        <span data-testid="probe-secondary" className="bg-secondary p-2 text-secondary-foreground">
          Secundario
        </span>
        <span data-testid="radius-xs" className="rounded-xs bg-muted p-3" />
        <span data-testid="radius-sm" className="rounded-sm bg-muted p-3" />
        <span data-testid="radius-md" className="rounded-md bg-muted p-3" />
        <span data-testid="radius-lg" className="rounded-lg bg-muted p-3" />
        <span data-testid="radius-xl" className="rounded-xl bg-muted p-3" />
        <span data-testid="radius-2xl" className="rounded-2xl bg-muted p-3" />
      </section>

      <Dialog>
        <DialogTrigger asChild>
          <Button variant="outline">Editar nombre</Button>
        </DialogTrigger>
        <DialogContent>
          <DialogTitle>Editar nombre</DialogTitle>
          <DialogDescription>Cambiá el nombre que se muestra.</DialogDescription>
          <label htmlFor="nombre">Nombre</label>
          <input id="nombre" defaultValue="Mauricio" className="border" />
          <DialogClose asChild>
            <Button>Cerrar</Button>
          </DialogClose>
        </DialogContent>
      </Dialog>
    </main>
  );
}
