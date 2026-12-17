import { Button } from "@/registry/mt-ui/mt-button";

export default function ButtonVariantsExample() {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button>Default</Button>
      <Button variant="outline">Outline</Button>
    </div>
  );
}
