"use client";
import { T } from "@/components/language";

import { useState } from "react";

import { Button } from "@/registry/mt-ui/mt-button";

export function ClickDemo() {
  const [count, setCount] = useState(0);

  return (
    <div className="flex items-center gap-4">
      <Button onClick={() => setCount((value) => value + 1)}><T>Count clicks</T></Button>
      <output data-testid="click-count" className="text-sm">
        <T>Clicks:</T> {count}
      </output>
    </div>
  );
}
