"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useRegistryBase } from "@/components/registry-command";
import type { CatalogExample } from "@/catalog/types";
import { configuredButton, configuredDialog, PlaygroundControls, usePlayground } from "./playground";
import { copyText } from "@/lib/copy-text";

type Example = CatalogExample & { code: string; ids: string[]; preview: ReactNode; manual: ReactNode };
const runners = {
  pnpm: "pnpm dlx",
  npm: "npx",
  yarn: "yarn dlx",
  bun: "bunx",
};
const control = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring rounded-md border px-3 py-2 text-sm aria-pressed:bg-primary aria-pressed:text-primary-foreground";


export function Snippet({ text, label }: { text: string; label: string }) {
  const [message, setMessage] = useState("");
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => setMessage(""), 2500);
    return () => clearTimeout(timer);
  }, [message]);

  async function copy() {
    const ok = await copyText(text);
    setMessage(ok ? "Copied" : "Copy failed. Select the text and copy it manually.");
  }

  return (
    <div className="grid min-w-0 gap-2">
      <pre className="max-h-96 overflow-auto rounded-md border p-3 text-sm" tabIndex={0} aria-label={label}>
        <code>{text}</code>
      </pre>
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className={control} onClick={copy}>Copy {label}</button>
        <span role="status" className="text-sm">{message}</span>
      </div>
    </div>
  );
}

export function ExamplePanel({ examples, initial, draft, registryBase }: {
  examples: Example[];
  initial?: string;
  draft: boolean;
  registryBase?: string;
}) {
  const [selected, setSelected] = useState(initial);
  const [showCode, setShowCode] = useState(false);
  const [manager, setManager] = useState<keyof typeof runners>("pnpm");
  const registry = useRegistryBase(registryBase);
  const state = usePlayground();
  const [editing, setEditing] = useState(false);
  const example = examples.find((example) => example.id === selected) ?? examples[0];
  const item = example.ids[0];
  const isDialog = item === "mt-dialog";
  const configurable = isDialog || item === "mt-button";
  const ids = isDialog && state.dialog.withButton ? [item, "mt-button"] : [item];
  const active = editing ? {
    id: "playground-" + ids.join("-"),
    ids,
    manual: examples.find((entry) => entry.ids.join("/") === ids.join("/"))?.manual,
    ...(isDialog ? configuredDialog(state.dialog) : configuredButton(state.button)),
  } : example;
  const urls = active.ids.map((id) => registry + "/" + id + ".json");
  const prefix = runners[manager] + " shadcn@latest add ";
  return (
    <>
      <section aria-labelledby="examples" className="grid min-w-0 gap-3">
        <h2 id="examples" className="text-lg font-semibold">Examples</h2>
        <ul className="flex flex-wrap gap-3">
          {examples.map((example) => (
            <li key={example.id} className="flex flex-col items-start gap-1">
              <button type="button" className={control} aria-pressed={active.id === example.id}
                onClick={() => { setEditing(false); setSelected(example.id); }}>{example.title}</button>
              <span className="text-sm text-muted-foreground">{example.description}</span>
            </li>
          ))}
        </ul>
        <div className="flex flex-wrap gap-2">
          <button type="button" className={control} aria-pressed={!editing && !showCode}
            onClick={() => { setEditing(false); setShowCode(false); }}>Preview</button>
          <button type="button" className={control} aria-pressed={!editing && showCode}
            onClick={() => { setEditing(false); setShowCode(true); }}>Code</button>
          {configurable && <button type="button" className={control} aria-pressed={editing}
            onClick={() => setEditing(true)}>Playground</button>}
        </div>
        {editing && <PlaygroundControls state={state} isDialog={isDialog} />}
        {(editing || !showCode) && (
          <div key={active.id} role="group" aria-label="Live preview" className="min-w-0 overflow-auto rounded-md border p-4">
            {active.preview}
          </div>
        )}
        {(editing || showCode) && <Snippet key={active.code} text={active.code} label={editing ? "JSX" : "code"} />}
      </section>
      {!draft && (
        <section aria-labelledby="install" className="grid min-w-0 gap-3">
          <h2 id="install" className="text-lg font-semibold">Installation</h2>
          <p>Run in a Tailwind CSS v4 project initialized with shadcn. The example uses the default @/components/ui alias.</p>
          <label>Package manager{" "}
            <select className="rounded-md border bg-background p-2" value={manager}
              onChange={(event) => setManager(event.target.value as keyof typeof runners)}>
              {Object.keys(runners).map((name) => <option key={name}>{name}</option>)}
            </select>
          </label>
          <details>
            <summary>First time using shadcn?</summary>
            <p>From your Tailwind CSS v4 project root, run this once. Review the generated components.json aliases and global CSS path. Skip this step if shadcn is already configured.</p>
            <Snippet key={manager} label="setup command" text={runners[manager] + " shadcn@latest init"} />
          </details>
          <p>Run the add command below while this site is reachable from your terminal. Then copy {editing ? "the generated JSX" : "the selected example from Code"} into a TSX file. Adjust imports if you use a custom alias.</p>
          {urls.length > 1 && <p>This example also uses {active.ids.slice(1).join(", ")}. Choose one command.</p>}
          {registry && <Snippet key={prefix + active.id} text={prefix + urls.join(" ")} label="install command" />}
          {registry && urls.length > 1 && (
            <details>
              <summary>Install {active.ids[0]} only</summary>
              <Snippet key={prefix} text={prefix + urls[0]} label="component command" />
            </details>
          )}
          {active.manual}
        </section>
      )}
    </>
  );
}
