import { T } from "@/components/language";
import { Button } from "@/registry/mt-ui/mt-button";

import { DialogDemo } from "../dialog-demo";
import { Section, SubHeading } from "./section";

export function StatesSection() {
  return (
    <Section
      id="estados"
      title="Focus and states"
      description="Hover over the buttons, use Tab to focus them and press Enter or Space. The simulations force hover and focus styles for comparison."
    >
      <div className="grid gap-3">
        <SubHeading><T>Interactive states</T></SubHeading>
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
        <SubHeading><T>Visual simulations (forced classes)</T></SubHeading>
        <div className="flex flex-wrap items-center gap-3">
          <Button className="bg-primary/90"><T>Default · simulated hover</T></Button>
          <Button variant="outline" className="bg-accent text-accent-foreground"><T>Outline · simulated hover</T></Button>
          <Button className="outline-2 outline-offset-2 outline-ring"><T>Default · simulated focus</T></Button>
          <Button variant="outline" className="outline-2 outline-offset-2 outline-ring"><T>Outline · simulated focus</T></Button>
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
