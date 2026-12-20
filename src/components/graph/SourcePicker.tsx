import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandInput, CommandList, CommandEmpty, CommandItem } from "@/components/ui/command";
import type { Highlight } from "@/types/highlight";

export function SourcePicker({ pool, selected, onChange, disabled }: { pool: Highlight[]; selected: number | null; onChange: (id: number | null) => void; disabled: boolean }) {
  const [open, setOpen] = useState(false);
  const sources = useMemo(() => {
    const items = new Map<number, { id: number; title: string; count: number }>();
    for (const h of pool) {
      const item = items.get(h.book.id);
      if (item) item.count++;
      else items.set(h.book.id, { id: h.book.id, title: h.book.title, count: 1 });
    }
    return [...items.values()].sort((a, b) => a.title.localeCompare(b.title));
  }, [pool]);
  const choose = (id: number | null) => { onChange(id); setOpen(false); };
  return <Popover open={open} onOpenChange={setOpen}>
    <PopoverTrigger asChild>
      <Button variant="outline" size="sm" disabled={disabled} aria-label="Browse sources" className="h-7 max-w-48 truncate px-2 text-xs">
        <span className="truncate">{selected == null ? "Browse sources" : sources.find(s => s.id === selected)?.title ?? "Selected source"}</span>
      </Button>
    </PopoverTrigger>
    <PopoverContent align="start" className="w-80 max-w-[calc(100vw-2rem)] p-0">
      <Command>
        <CommandInput placeholder="Search sources…" aria-label="Search sources" />
        <CommandList>
          <CommandEmpty>No sources found.</CommandEmpty>
          <CommandItem value="All sources" onSelect={() => choose(null)}>All sources</CommandItem>
          {sources.map(s => <CommandItem key={s.id} value={`${s.title} ${s.id}`} onSelect={() => choose(s.id)}>
            <span className="min-w-0 flex-1 break-words">{s.title}</span><span className="ml-2 text-xs text-muted-foreground">{s.count}</span>
          </CommandItem>)}
        </CommandList>
      </Command>
    </PopoverContent>
  </Popover>;
}