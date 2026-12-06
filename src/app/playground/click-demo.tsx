"use client";

import { useState } from "react";

import { Button } from "@/registry/mt-ui/mt-button";

export function ClickDemo() {
  const [count, setCount] = useState(0);

  return (
    <div className="flex items-center gap-4">
      <Button onClick={() => setCount((value) => value + 1)}>Contar clics</Button>
      <output data-testid="click-count" className="text-sm">
        Clics: {count}
      </output>
    </div>
  );
}
