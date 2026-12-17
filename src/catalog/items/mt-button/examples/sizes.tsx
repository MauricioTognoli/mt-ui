import { Button } from "@/registry/mt-ui/mt-button";

export default function ButtonSizesExample() {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button size="default">Default</Button>
      <Button size="sm">Small</Button>
    </div>
  );
}
