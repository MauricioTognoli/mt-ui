"use client";

import { useId, useState } from "react";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/registry/mt-ui/mt-dialog";

export default function ControlledDialogExample() {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("Ada");
  const action = "rounded-md border px-3 py-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <p role="status">Current name: {name}</p>
      <DialogTrigger className={action}>Rename</DialogTrigger>
      <DialogContent>
        <DialogTitle>Rename profile</DialogTitle>
        <DialogDescription>Apply the new name or cancel to keep the current one.</DialogDescription>
        <form
          className="grid gap-3"
          onSubmit={(event) => {
            event.preventDefault();
            const data = new FormData(event.currentTarget);
            setName(String(data.get("name")).trim());
            setOpen(false);
          }}
        >
          <label htmlFor={id}>Display name</label>
          <input
            id={id}
            name="name"
            required
            pattern=".*\S.*"
            defaultValue={name}
            className="min-w-0 rounded-md border bg-background px-3 py-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          />
          <div className="flex flex-wrap gap-2">
            <button className={action} type="submit">Apply</button>
            <DialogClose className={action} type="button">Cancel</DialogClose>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
