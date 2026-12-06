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
