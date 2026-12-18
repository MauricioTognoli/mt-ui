"use client";
import { useLanguage, T } from "@/components/language";

import { Search } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { SearchEntry } from "@/catalog/lib/directory";
import {
  Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle, DialogTrigger,
} from "@/registry/mt-ui/mt-dialog";

function normalize(text: string) {
  return text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();
}

function matches(entries: SearchEntry[], query: string) {
  const value = normalize(query);
  if (!value) return entries;
  const terms = value.split(/\s+/);
  return entries.flatMap((entry) => {
    const title = normalize(entry.title);
    const text = normalize([title, entry.section, entry.keywords].join(" "));
    if (!terms.every((term) => text.includes(term))) return [];
    const rank = title === value ? 0 : title.startsWith(value) ? 1 : title.includes(value) ? 2 : 3;
    return [{ entry, rank }];
  }).sort((a, b) => a.rank - b.rank).map(({ entry }) => entry);
}

export function SearchDialog({ entries }: { entries: SearchEntry[] }) {
  const { language, t } = useLanguage();
  const english = language === "en";
  const router = useRouter();
  const list = useId();
  const previous = useRef<HTMLElement | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [index, setIndex] = useState(0);
  const results = matches(entries.map(entry => ({ ...entry, title: t(entry.title), section: t(entry.section), keywords: [entry.keywords, entry.title, entry.section].join(" ") })), query);
  const label = english ? "Search" : "Buscar";

  function toggle(next: boolean) {
    if (next) {
      previous.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      setQuery("");
      setIndex(0);
    }
    setOpen(next);
  }

  useEffect(() => {
    function shortcut(event: KeyboardEvent) {
      if (event.defaultPrevented || event.isComposing || event.altKey || event.shiftKey ||
          !(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== "k") return;
      if (!open && document.querySelector('[role="dialog"][data-state="open"]')) return;
      event.preventDefault();
      if (!event.repeat) toggle(!open);
    }
    document.addEventListener("keydown", shortcut);
    return () => document.removeEventListener("keydown", shortcut);
  }, [open]);

  useEffect(() => {
    if (open) document.getElementById(list + index)?.scrollIntoView({ block: "nearest" });
  }, [open, list, index, query]);

  function navigate(href: string) {
    toggle(false);
    router.push(href);
  }

  return (
    <Dialog open={open} onOpenChange={toggle}>
      <DialogTrigger aria-keyshortcuts="Control+k Meta+k" className="find">
        <Search/><span><T>Search components and docs</T></span><kbd>Ctrl K</kbd>
      </DialogTrigger>
      <DialogContent lang={english ? "en" : "es"} className="max-h-[90dvh] overflow-y-auto"
        onOpenAutoFocus={(event) => { event.preventDefault(); input.current?.focus(); }}
        onCloseAutoFocus={(event) => {
          if (previous.current?.isConnected && previous.current !== document.body) {
            event.preventDefault();
            previous.current.focus({ preventScroll: true });
          }
        }}>
        <div className="flex items-center justify-between">
          <DialogTitle>{label}</DialogTitle>
          <DialogClose className="rounded border px-2 py-1 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">{english ? "Close" : "Cerrar"}</DialogClose>
        </div>
        <DialogDescription>
          {english ? "Use ↑ ↓ to choose, Enter to open and Esc to close." : "Elegí con ↑ ↓, abrí con Enter y cerrá con Esc."}
        </DialogDescription>
        <input ref={input} role="combobox" aria-label={label} aria-expanded={open} aria-controls={list}
          aria-autocomplete="list" aria-activedescendant={results.length ? list + index : undefined}
          autoComplete="off" placeholder={english ? "Components, blocks, tags…" : "Componentes, bloques, etiquetas…"}
          className="min-w-0 rounded-md border bg-background px-3 py-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring" value={query}
          onChange={(event) => { setQuery(event.target.value); setIndex(0); }}
          onKeyDown={(event) => {
            if (event.nativeEvent.isComposing || !results.length) return;
            if (event.key === "Enter") {
              event.preventDefault();
              navigate(results[index].href);
            } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
              event.preventDefault();
              const step = event.key === "ArrowDown" ? 1 : -1;
              setIndex((current) => (current + step + results.length) % results.length);
            }
          }} />
        <ul id={list} role="listbox" aria-label={label} className="max-h-[45dvh] overflow-y-auto">
          {results.map(({ title, section, href }, i) => (
            <li key={href} id={list + i} role="option" aria-selected={i === index}
              className="flex cursor-pointer flex-wrap justify-between gap-2 rounded px-3 py-2 hover:underline aria-selected:bg-primary aria-selected:text-primary-foreground"
              onClick={() => navigate(href)}>
              <span>{title}</span><span className="text-sm">{section}</span>
            </li>
          ))}
        </ul>
        {!results.length && <p role="status">{english ? "No results. Try another search." : "Sin resultados. Probá otra búsqueda."}</p>}
      </DialogContent>
    </Dialog>
  );
}
