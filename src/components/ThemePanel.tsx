import { Link2, Loader2, Sparkles, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import type { Highlight } from "@/types/highlight";
import type { ThemeAnalysis } from "@/lib/themes";

// Plain preview text: keep link and image labels, drop their Markdown syntax.
const stripMarkdown = (md: string) => md.replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1");

interface Props {
  highlights: Highlight[];
  count: number;
  scopeLabel?: string;
  analysis: ThemeAnalysis | undefined;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  onClose: () => void;
  onOpenHighlight: (h: Highlight) => void;
  hideClose?: boolean;
}

function Quote({ highlight, onOpen }: { highlight: Highlight; onOpen: () => void }) {
  const text = stripMarkdown(highlight.text);
  return (
    <button
      type="button"
      onClick={onOpen}
      className="block w-full rounded-md border border-border bg-secondary/30 p-2 text-left transition-colors hover:border-primary/50"
    >
      <span className="block text-xs leading-relaxed text-foreground/90">
        “{text.length > 220 ? text.slice(0, 220) + "…" : text}”
      </span>
      <span className="mt-1 block break-words text-[10px] uppercase tracking-wider text-muted-foreground">
        {highlight.book.title}
      </span>
    </button>
  );
}

export function ThemePanel({
  highlights, count, scopeLabel, analysis, loading, error, onRetry, onClose, onOpenHighlight, hideClose = false,
}: Props) {
  const byId = new Map(highlights.map((h) => [h.id, h]));
  const find = (ids: number[]) => ids.map((id) => byId.get(id)).filter((h): h is Highlight => !!h);

  return (
    <div className="flex h-full flex-col bg-card">
      <header className="flex items-start justify-between gap-2 border-b border-border p-4">
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-1.5 text-xs uppercase tracking-wider text-muted-foreground">
            <Sparkles className="h-3 w-3" />
            <span>AI theme analysis</span>
          </p>
          <h2 className="mt-1 text-base font-semibold text-foreground">
            Themes across {analysis && !loading ? analysis.analyzedIds.length : count} highlights
          </h2>
          {scopeLabel && <p className="mt-1 break-words text-xs text-muted-foreground">{scopeLabel}</p>}
        </div>
        {!hideClose && (
          <Button variant="ghost" size="icon" onClick={onClose} aria-label="Close" className="flex-shrink-0">
            <X className="h-4 w-4" />
          </Button>
        )}
      </header>

      <ScrollArea className="flex-1 [&>[data-radix-scroll-area-viewport]>div]:!block">
        <div className="space-y-4 p-4">
          {loading ? (
            <div className="space-y-2" aria-busy="true">
              <Skeleton className="h-3 w-full" />
              <Skeleton className="h-3 w-[90%]" />
              <Skeleton className="h-20 w-full" />
              <Skeleton className="h-20 w-full" />
              <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Loader2 className="h-3 w-3 animate-spin" />
                Reading these highlights… this can take up to a minute.
              </p>
            </div>
          ) : error ? (
            <div className="rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-foreground">
              <p>{error}</p>
              <Button size="sm" variant="outline" className="mt-3" onClick={onRetry}>
                Try again
              </Button>
            </div>
          ) : analysis ? (
            <>
              {analysis.overview && (
                <p className="rounded-md border border-primary/30 bg-primary/5 p-3 text-sm leading-relaxed text-foreground/90">
                  {analysis.overview}
                </p>
              )}

              <section aria-label="Recurring themes" className="space-y-3">
                <h3 className="text-[10px] font-medium uppercase tracking-wider text-primary">Recurring themes</h3>
                {analysis.themes.length === 0 && (
                  <p className="text-sm text-muted-foreground">No theme recurs across this selection.</p>
                )}
                {analysis.themes.map((theme) => (
                  <article key={theme.title} className="space-y-2 rounded-md border border-border p-3">
                    <h4 className="text-sm font-semibold text-foreground">{theme.title}</h4>
                    <p className="text-sm leading-relaxed text-foreground/90">{theme.explanation}</p>
                    {find(theme.highlightIds).map((h) => (
                      <Quote key={h.id} highlight={h} onOpen={() => onOpenHighlight(h)} />
                    ))}
                  </article>
                ))}
              </section>

              {analysis.connections.length > 0 && (
                <section aria-label="Strongest connections" className="space-y-3">
                  <h3 className="text-[10px] font-medium uppercase tracking-wider text-primary">Strongest connections</h3>
                  {analysis.connections.map((c) => {
                    const pair = find([c.aId, c.bId]);
                    if (pair.length < 2) return null;
                    return (
                      <article key={`${c.aId}:${c.bId}`} className="space-y-2 rounded-md border border-border p-3">
                        <Quote highlight={pair[0]} onOpen={() => onOpenHighlight(pair[0])} />
                        <p className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-muted-foreground">
                          <Link2 className="h-3 w-3" /> connects to
                        </p>
                        <Quote highlight={pair[1]} onOpen={() => onOpenHighlight(pair[1])} />
                        <p className="text-sm leading-relaxed text-foreground/90">{c.explanation}</p>
                      </article>
                    );
                  })}
                </section>
              )}
            </>
          ) : null}
        </div>
      </ScrollArea>
    </div>
  );
}
