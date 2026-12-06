import { Button } from "@/registry/mt-ui/mt-button";

import { DialogDemo } from "../dialog-demo";
import { Section, SubHeading } from "./section";

export function StatesSection() {
  return (
    <Section
      id="estados"
      title="Foco y estados"
      description="Los botones de la primera fila son mt-button reales: pasá el mouse, usá Tab para ver el foco visible y probá Enter o Espacio. La fila de simulaciones fuerza las clases de hover y foco para poder compararlas sin interactuar."
    >
      <div className="grid gap-3">
        <SubHeading>Estados reales</SubHeading>
        <div className="flex flex-wrap items-center gap-3">
          <Button>Default</Button>
          <Button variant="outline">Outline</Button>
          <Button size="sm">Default sm</Button>
          <Button variant="outline" size="sm">Outline sm</Button>
          <Button disabled>Disabled</Button>
          <Button variant="outline" disabled>Outline disabled</Button>
        </div>
      </div>

      <div className="grid gap-3">
        <SubHeading>Simulaciones visuales (clases forzadas)</SubHeading>
        <div className="flex flex-wrap items-center gap-3">
          <Button className="bg-primary/90">Default · hover simulado</Button>
          <Button variant="outline" className="bg-accent text-accent-foreground">Outline · hover simulado</Button>
          <Button className="outline-2 outline-offset-2 outline-ring">Default · foco simulado</Button>
          <Button variant="outline" className="outline-2 outline-offset-2 outline-ring">Outline · foco simulado</Button>
        </div>
      </div>

      <div className="grid gap-3">
        <SubHeading>mt-dialog</SubHeading>
        <div className="flex">
          <DialogDemo />
        </div>
      </div>
    </Section>
  );
}
