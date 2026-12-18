"use client";
import { T } from "@/components/language";

import { useState } from "react";
import { Button, type ButtonProps } from "@/registry/mt-ui/mt-button";
import {
  Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle, DialogTrigger,
} from "@/registry/mt-ui/mt-dialog";

const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";
const field = "min-w-0 rounded border bg-background px-2 py-1.5 " + focus;
type Settings = { label: string; disabled: boolean } & {
  [K in "type" | "size" | "variant"]: NonNullable<ButtonProps[K]>;
};
export const buttonDefaults: Settings = {
  label: "Continue", variant: "default", size: "default", type: "button", disabled: false,
};
export const dialogDefaults = {
  trigger: "Open dialog", title: "Project details", description: "Review the details before continuing.",
  close: "Close", controlled: false, withButton: true,
};

export function usePlayground() {
  const [button, setButton] = useState(buttonDefaults);
  const [dialog, setDialog] = useState(dialogDefaults);
  return { button, dialog, setButton, setDialog };
}

type State = ReturnType<typeof usePlayground>;

function textField(label: string, value: string, change: (next: string) => void) {
  return (
    <label className="grid min-w-0 gap-1">
      <T>{label}</T>
      <input className={field} value={value} onChange={(event) => change(event.target.value)} />
    </label>
  );
}

function choice<T extends string>(label: string, value: T, options: T[], change: (next: T) => void) {
  return (
    <label className="grid gap-1">
      <T>{label}</T>
      <select className={field} value={value} onChange={(event) => change(options[event.target.selectedIndex])}>
        {options.map((option) => <option key={option}>{option}</option>)}
      </select>
    </label>
  );
}

function check(label: string, value: boolean, change: (next: boolean) => void) {
  return (
    <label className="flex items-center gap-2">
      <input type="checkbox" className={focus} checked={value} onChange={(event) => change(event.target.checked)} />
      <T>{label}</T>
    </label>
  );
}

export function PlaygroundControls({ state, isDialog }: { state: State; isDialog: boolean }) {
  const { button, setButton, dialog, setDialog } = state;
  return (
    <fieldset className="min-w-0 space-y-3 text-sm">
      <legend className="font-semibold"><T>Configure</T> {isDialog ? "Dialog" : "Button"}</legend>
      <div className="grid gap-3 sm:grid-cols-2">
        {isDialog ? <>
          {textField("Trigger label", dialog.trigger, (trigger) => setDialog({ ...dialog, trigger }))}
          {textField("Dialog title", dialog.title, (title) => setDialog({ ...dialog, title }))}
          {textField("Description (optional)", dialog.description, (description) => setDialog({ ...dialog, description }))}
          {textField("Close label", dialog.close, (close) => setDialog({ ...dialog, close }))}
          {check("Controlled state", dialog.controlled, (controlled) => setDialog({ ...dialog, controlled }))}
          {check("Use MT Button", dialog.withButton, (withButton) => setDialog({ ...dialog, withButton }))}
        </> : <>
          {textField("Label", button.label, (label) => setButton({ ...button, label }))}
          {choice("Variant", button.variant, ["default", "outline"], (variant) => setButton({ ...button, variant }))}
          {choice("Size", button.size, ["default", "sm"], (size) => setButton({ ...button, size }))}
          {choice("Type", button.type, ["button", "submit", "reset"], (type) => setButton({ ...button, type }))}
          {check("Disabled", button.disabled, (disabled) => setButton({ ...button, disabled }))}
        </>}
      </div>
      <p className="text-muted-foreground"><T>Blank labels and titles use their defaults. Changes stay on this page.</T></p>
      <button type="button" className={field} onClick={() => isDialog ? setDialog(dialogDefaults) : setButton(buttonDefaults)}>
        <T>Reset settings</T>
      </button>
    </fieldset>
  );
}

// Render user input as a JSX string expression, never as executable markup.
function literal(value: string) {
  return "{" + JSON.stringify(value).replaceAll("<", "\\u003c") + "}";
}

export function configuredButton(settings: State["button"]) {
  const { variant, size, type, disabled } = settings;
  const label = settings.label.trim() || buttonDefaults.label;
  const props = { variant, size, type, disabled };
  return {
    preview: <Button {...props}>{label}</Button>,
    code: `import { Button } from "@/components/ui/mt-button";

export default function ButtonExample() {
  return (
    <Button variant="${variant}" size="${size}" type="${type}"${disabled ? " disabled" : ""}>
      ${literal(label)}
    </Button>
  );
}`,
  };
}

function DialogPreview({ values }: { values: State["dialog"] }) {
  const [open, setOpen] = useState(false);
  const { trigger, title, description, close, withButton, controlled } = values;
  return (
    <Dialog {...(controlled ? { open, onOpenChange: setOpen } : {})}>
      <DialogTrigger asChild={withButton}>
        {withButton ? <Button>{trigger}</Button> : trigger}
      </DialogTrigger>
      <DialogContent className="max-h-[85dvh] overflow-auto wrap-anywhere"
        {...(!description && { "aria-describedby": undefined })}>
        <DialogTitle>{title}</DialogTitle>
        {description && <DialogDescription>{description}</DialogDescription>}
        <DialogClose asChild={withButton}>
          {withButton ? <Button>{close}</Button> : close}
        </DialogClose>
      </DialogContent>
    </Dialog>
  );
}

export function configuredDialog(settings: State["dialog"]) {
  const values = {
    ...settings,
    title: settings.title.trim() || dialogDefaults.title,
    trigger: settings.trigger.trim() || dialogDefaults.trigger,
    description: settings.description.trim(),
    close: settings.close.trim() || dialogDefaults.close,
  };
  const { controlled, withButton, trigger, title, description, close } = values;
  const action = (part: "Trigger" | "Close", text: string) => {
    const child = withButton ? "<Button>" + literal(text) + "</Button>" : literal(text);
    return `<Dialog${part}${withButton ? " asChild" : ""}>${child}</Dialog${part}>`;
  };
  const lines = [
    '"use client";', "",
    ...(controlled ? ['import { useState } from "react";'] : []),
    ...(withButton ? ['import { Button } from "@/components/ui/mt-button";'] : []),
    `import { Dialog, DialogTrigger, DialogContent, DialogTitle, ${description ? "DialogDescription, " : ""}DialogClose } from "@/components/ui/mt-dialog";`,
    "",
    "export default function DialogExample() {",
    ...(controlled ? ["  const [open, setOpen] = useState(false);"] : []),
    "  return (",
    controlled ? "    <Dialog open={open} onOpenChange={setOpen}>" : "    <Dialog>",
    "      " + action("Trigger", trigger),
    `      <DialogContent className="max-h-[85dvh] overflow-auto wrap-anywhere"${description ? "" : " aria-describedby={undefined}"}>`,
    `        <DialogTitle>${literal(title)}</DialogTitle>`,
    ...(description ? [`        <DialogDescription>${literal(description)}</DialogDescription>`] : []),
    "        " + action("Close", close),
    "      </DialogContent>",
    "    </Dialog>",
    "  );",
    "}",
  ];
  return { preview: <DialogPreview key={String(controlled)} values={values} />, code: lines.join("\n") };
}
