"use client";

import { useId, useState } from "react";
import { Button } from "@/registry/mt-ui/mt-button";

export default function ButtonFormExample() {
  const id = useId();
  const [name, setName] = useState("");
  const [saved, setSaved] = useState("");

  return (
    <form
      className="grid gap-3"
      onSubmit={(event) => {
        event.preventDefault();
        setSaved(name.trim());
      }}
    >
      <label htmlFor={id}>Display name</label>
      <input
        id={id}
        className="min-w-0 rounded-md border bg-background px-3 py-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        value={name}
        onChange={(event) => setName(event.target.value)}
        required
      />
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={!name.trim()}>Apply name</Button>
        <Button variant="outline" onClick={() => setName("")}>Clear input</Button>
      </div>
      <p role="status">{saved && "Current name: " + saved}</p>
    </form>
  );
}
