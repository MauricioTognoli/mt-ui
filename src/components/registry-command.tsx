"use client";

import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

export function useRegistryBase(configured?: string) {
  return useSyncExternalStore(subscribe, () => configured ?? window.location.origin + "/r", () => configured);
}

export function RegistryCommand({ base }: { base?: string }) {
  const registry = useRegistryBase(base);
  return <code className="font-mono text-sm">pnpm dlx shadcn@latest add {registry}/mt-button.json</code>;
}
