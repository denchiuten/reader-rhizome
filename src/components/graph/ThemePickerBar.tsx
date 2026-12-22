import { Loader2, Sparkles, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MAX_THEME_HIGHLIGHTS, MIN_THEME_HIGHLIGHTS } from "@/lib/themes";

interface Props {
  count: number;
  analyzing: boolean;
  onAnalyze: () => void;
  onClear: () => void;
  onExit: () => void;
}

export function ThemePickerBar({ count, analyzing, onAnalyze, onClear, onExit }: Props) {
  const full = count >= MAX_THEME_HIGHLIGHTS;
  return (
    <div
      role="region"
      aria-label="Theme selection"
      className="absolute bottom-10 left-3 right-3 z-10 flex flex-wrap sm:bottom-auto sm:right-auto sm:top-3 sm:w-[26rem] items-center gap-2 rounded-lg border border-primary/40 bg-card/95 px-3 py-2 shadow-lg backdrop-blur"
    >
      <p className="min-w-0 flex-1 text-xs text-muted-foreground" aria-live="polite">
        {count === 0 ? (
          "Tap highlights in the graph to select them."
        ) : (
          <>
            <strong className="font-semibold text-foreground">{count}</strong> selected
            {full ? ` (the most allowed)` : count < MIN_THEME_HIGHLIGHTS ? " · pick at least one more" : ""}
          </>
        )}
      </p>
      {count > 0 && (
        <Button variant="ghost" size="sm" className="h-7 px-2 text-xs" onClick={onClear} disabled={analyzing}>
          Clear
        </Button>
      )}
      <Button size="sm" className="h-7 px-2.5 text-xs" onClick={onAnalyze} disabled={count < MIN_THEME_HIGHLIGHTS || analyzing}>
        {analyzing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
        Find themes
      </Button>
      <Button variant="ghost" size="icon" className="h-7 w-7" onClick={onExit} aria-label="Stop selecting">
        <X className="h-4 w-4" />
      </Button>
    </div>
  );
}
