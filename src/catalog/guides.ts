import type { ComponentProps } from "react";
import type { ButtonProps } from "@/registry/mt-ui/mt-button";
import type { Dialog, DialogContent, DialogTrigger } from "@/registry/mt-ui/mt-dialog";


type Property<T> = [keyof T & string, string, string];
type Guide = {
  setup: string[];
  properties: { name: string; rows: Property<Record<string, unknown>>[] }[];
  variants: string[];
  usage: string[];
  accessibility: string[];
};

const button: Guide = {
  setup: [
    "Import { Button } from \"@/components/ui/mt-button\". The file also exports the ButtonProps type and the buttonVariants class helper.",
    "Button uses your shadcn colors and the cn helper in @/lib/utils. Keep your existing theme. For a static button you can use a Server Component. In the Next.js App Router, put event handlers and local state in a Client Component.",
  ],
  properties: [{
    name: "Button",
    rows: [
      ["variant", '"default" | "outline"', 'Defaults to "default". Selects the appearance.'],
      ["size", '"default" | "sm"', 'Defaults to "default". Changes height, padding and spacing.'],
      ["type", '"button" | "submit" | "reset"', 'Defaults to "button". Set "submit" explicitly to submit a form.'],
      ["disabled", "boolean", "Off by default. Prevents activation and removes the button from the Tab order."],
      ["onClick", "MouseEventHandler<HTMLButtonElement>", "Runs on activation. Use the form’s onSubmit for form submission."],
      ["children", "ReactNode", "Provide a clear action label."],
      ["className", "string", "Merged with the variant classes using cn."],
    ] satisfies Property<ButtonProps>[],
  }],
  variants: [
    "Use the filled default for the primary action and outline for a secondary action. Both accept the default and sm sizes. Combine them with <Button variant=\"outline\" size=\"sm\">Cancel</Button>.",
    "For a navigation link, apply buttonVariants({ variant: \"outline\" }) to an anchor. Button renders a native button and forwards native button attributes. It has no asChild prop.",
  ],
  usage: [
    "Choose Variants or Sizes above to compare the options. In Form actions, enter a name and press Enter. Clear input leaves the applied name intact because it uses the default button type.",
  ],
  accessibility: [
    "Tab to the button and activate it with Enter or Space. Keep the focus outline visible when overriding classes.",
    "Give an icon-only action an accessible name such as aria-label=\"Close panel\". For a toggle, keep its label stable and expose the state with aria-pressed.",
    "Explain why an action is disabled near its input. Announce asynchronous results in a status region.",
  ],
};

const dialog: Guide = {
  setup: [
    "Import the parts you need from @/components/ui/mt-dialog. DialogContent creates the portal and overlay. Mount DialogTrigger and DialogContent inside the same Dialog.",
    "The CLI installs @radix-ui/react-dialog and adds animation variables and keyframes to your global CSS. For manual setup, copy the CSS from Installation once. The component uses your popover and foreground colors and respects reduced motion.",
    "The default example composes Trigger and Close with MT Button. Select Controlled to use native buttons and install only Dialog. In the Next.js App Router, keep useState and event handlers in a file beginning with \"use client\".",
  ],
  properties: [
    {
      name: "Dialog",
      rows: [
        ["open", "boolean", "Supply the current state for a controlled dialog. Omit for internal state."],
        ["defaultOpen", "boolean", "Initially false. Sets the initial state only in uncontrolled mode."],
        ["onOpenChange", "(open: boolean) => void", "Receives requests to open or close. Update open here when controlled."],
        ["modal", "boolean", "Defaults to true. The modal keeps keyboard focus inside and blocks interaction with the page behind it."],
      ] satisfies Property<ComponentProps<typeof Dialog>>[],
    },
    {
      name: "DialogTrigger and DialogClose",
      rows: [
        ["asChild", "boolean", "Defaults to false. Both render buttons. Set asChild to pass behavior to one child that accepts props and a ref."],
        ["children", "ReactNode", "Provide the action label or, with asChild, a single interactive element."],
      ] satisfies Property<ComponentProps<typeof DialogTrigger>>[],
    },
    {
      name: "DialogContent",
      rows: [
        ["className", "string", "Merged into the panel. Use max-h-[85dvh] overflow-y-auto for long forms."],
        ["onOpenAutoFocus", "(event: Event) => void", "Override initial focus only when needed. Prevent the default and focus a meaningful target."],
        ["onCloseAutoFocus", "(event: Event) => void", "By default focus returns to the trigger in modal mode."],
        ["onEscapeKeyDown", "(event: KeyboardEvent) => void", "Escape dismisses the panel unless the handler prevents it."],
      ] satisfies Property<ComponentProps<typeof DialogContent>>[],
    },
    {
      name: "DialogTitle and DialogDescription",
      rows: [
        ["children", "ReactNode", "The title names the dialog. The description gives short instructions."],
        ["className", "string", "Adds classes to the heading or description."],
      ],
    },
  ],
  variants: [
    "Dialog has no variant or size prop. For simple dismissal use the uncontrolled pattern in Default. For validation or saving, choose Controlled and pass open and onOpenChange together.",
  ],
  usage: [
    "In Controlled, choose Rename, edit the name and select Apply. Reopen and try Cancel or Escape. Only Apply commits the change to this preview.",
    "For a remote save, await success before calling setOpen(false). Keep the form open and announce the error on failure. Reserve DialogClose for actions that can close immediately.",
  ],
  accessibility: [
    "Include DialogTitle inside DialogContent. Add DialogDescription for concise context. If you omit the description, pass aria-describedby={undefined} to DialogContent.",
    "Label every field. Open with Enter or Space, check that Tab and Shift+Tab stay inside the modal, then press Escape and verify focus returns to the trigger.",
    "Provide a visible close or cancel action. When using Button inside DialogTrigger or DialogClose, set asChild to avoid nested buttons.",
  ],
};

export const guides: Record<string, Guide | undefined> = { "mt-button": button, "mt-dialog": dialog };
