import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from 'react-router-dom';
import { AppHeader } from '@/components/AppHeader';
import { AlertTriangle, Info, Loader2, RefreshCw, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

import { HighlightGraph } from "@/components/HighlightGraph";
import { HighlightDetail } from "@/components/HighlightDetail";
import { ConnectionDetail } from "@/components/ConnectionDetail";
import { CategoryFilter } from "@/components/CategoryFilter";
import { TagFilter } from "@/components/TagFilter";
import { SourcePicker } from "@/components/graph/SourcePicker";
import { GraphLegend } from "@/components/GraphLegend";
import { ThemePickerBar } from "@/components/graph/ThemePickerBar";
import { ThemePanel } from "@/components/ThemePanel";
import { useThemeAnalysis } from "@/hooks/useThemeAnalysis";
import { MIN_THEME_HIGHLIGHTS, sampleThemeHighlights, togglePicked } from "@/lib/themes";
import { useReadwiseData } from "@/hooks/useReadwiseData";
import { useIsMobile } from "@/hooks/use-mobile";
import { useElementSize } from "@/hooks/useElementSize";
import type { Highlight } from "@/types/highlight";

type Selection =
  | { kind: "highlight"; highlight: Highlight }
  | { kind: "connection"; a: Highlight; b: Highlight; score?: number; sharedTerms?: string[] }
  | null;

const Index = () => {
  const {
    highlights,
    allHighlights,
    matchingCount, pageCount, currentPage, setPage, sourceId, setSource, expanding,
    connections,
    loading,
    connectionsLoading,
    progress,
    error,
    fetchedAt,
    refresh,
    categories,
    setCategories,
    tags,
    setTags,
  } = useReadwiseData();
  const isMobile = useIsMobile();
  const containerRef = useRef<HTMLDivElement>(null);
  const { width, height } = useElementSize(containerRef);
  const [selection, setSelection] = useState<Selection>(null);
  const [focusBookId, setFocusBookId] = useState<number | null>(null);
  const [searchParams] = useSearchParams();
  useEffect(() => {
    const source = Number(searchParams.get('source'));
    if (!loading && source > 0 && highlights.some(h => h.book.id === source)) setFocusBookId(source);
  }, [searchParams, loading, highlights]);

  // Automatic discovery is the default; manual picks remain optional.
  const [picking, setPicking] = useState(false);
  const [picked, setPicked] = useState<number[]>([]);
  const [themesOpen, setThemesOpen] = useState(false);
  const [themeSourceId, setThemeSourceId] = useState<number | null>(null);
  const [themeRequest, setThemeRequest] = useState<{ ids: number[]; label: string } | null>(null);
  const themes = useThemeAnalysis();
  const resetThemes = themes.reset;
  const pickedIds = useMemo(() => new Set(picked), [picked]);
  const stopPicking = () => { setPicking(false); setPicked([]); setThemesOpen(false); };
  const startThemes = (ids: number[], label: string) => {
    if (ids.length < MIN_THEME_HIGHLIGHTS || themes.isPending) return;
    setSelection(null); setPicking(false); setPicked([]);
    setThemeRequest({ ids, label }); setThemesOpen(true); themes.mutate(ids);
  };
  const runThemes = () => startThemes(picked, "Manually selected highlights");
  const activeSourceId = selection?.kind === "highlight" ? selection.highlight.book.id : sourceId ?? themeSourceId;
  const activeSourceTitle = highlights.find(h => h.book.id === activeSourceId)?.book.title;
  const pageSample = useMemo(() => sampleThemeHighlights(highlights, connections), [highlights, connections]);
  const sourceSample = useMemo(() => activeSourceId === null ? [] : sampleThemeHighlights(highlights, connections, activeSourceId), [highlights, connections, activeSourceId]);

  useEffect(() => {
    setSelection(null);
    setPicked([]);
    setThemesOpen(false);
    setThemeSourceId(null);
    setThemeRequest(null);
    resetThemes();
  }, [highlights, resetThemes]);

  const selectedHighlight = selection?.kind === "highlight" ? selection.highlight : null;
  const selectHighlight = (h: Highlight | null) => {
    if (h) setThemeSourceId(h.book.id);
    setSelection(h ? { kind: "highlight", highlight: h } : null);
  };

  // Esc clears any selection / connection view
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (selection !== null || focusBookId !== null) {
        setSelection(null);
        setFocusBookId(null);
      } else if (themesOpen) setThemesOpen(false);
      else if (picking) { setPicking(false); setPicked([]); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selection, focusBookId, themesOpen, picking]);

  const sourceCount = useMemo(
    () => new Set(highlights.map((h) => h.book.id)).size,
    [highlights],
  );

  const themePanel = (hideClose: boolean) => (
    <ThemePanel
      highlights={highlights}
      count={themeRequest?.ids.length ?? picked.length}
      scopeLabel={themeRequest?.label}
      analysis={themes.data}
      loading={themes.isPending}
      error={themes.isError ? themes.error.message : null}
      onRetry={() => { if (themeRequest) startThemes(themeRequest.ids, themeRequest.label); }}
      onClose={() => setThemesOpen(false)}
      onOpenHighlight={selectHighlight}
      hideClose={hideClose}
    />
  );

  const headerStats = (
    <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1 text-xs text-muted-foreground sm:text-sm">
      <span>
        <strong className="font-semibold text-foreground">{highlights.length}</strong> highlights
      </span>
      <span>
        <strong className="font-semibold text-foreground">{sourceCount}</strong> sources
      </span>
      <span>
        <strong className="font-semibold text-foreground">{connections.length}</strong> connections
      </span>
      {connectionsLoading && (
        <span className="flex items-center gap-1 text-primary">
          <Loader2 className="h-3 w-3 animate-spin" />
          finding connections… {progress.done}/{progress.total}
        </span>
      )}
    </div>
  );

  return (
    <div className="flex min-h-[100svh] w-full flex-col bg-background md:h-screen md:overflow-hidden">
      <AppHeader />
      <section id="graph-controls" aria-label="Graph controls" className="flex flex-shrink-0 items-center justify-between gap-3 border-b border-border bg-card/50 px-4 py-3 backdrop-blur sm:px-6">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <h1 className="font-display text-xl leading-tight text-foreground sm:text-2xl">
              Dennis’ Readwise Highlight Graph
            </h1>
            <Popover>
              <PopoverTrigger asChild>
                <button
                  type="button"
                  aria-label="About this site"
                  className="text-muted-foreground transition-colors hover:text-foreground"
                >
                  <Info className="h-3.5 w-3.5" />
                </button>
              </PopoverTrigger>
              <PopoverContent
                side="bottom"
                align="start"
                className="w-80 text-xs leading-relaxed text-muted-foreground"
              >
                This is Dennis Chiuten’s personal Readwise highlight graph, shared publicly so friends and colleagues can explore the ideas he’s reading. It saves up to 2,000 recent highlights and keeps each source’s highlights together on pages of up to 500. Only sources larger than 500 are split. Browse a source or filter by category and document tags to explore the larger collection. Connections are calculated within the visible page.
              </PopoverContent>
            </Popover>
          </div>
          <p className="text-xs text-muted-foreground sm:text-sm">
            Each node is a highlight, coloured by source; lines connect highlights with related ideas. Click a node to read the highlight, or click a line to see how two ideas connect.
          </p>
          <div className="mt-1">{headerStats}</div>
          {!loading && <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            <span>Showing {highlights.length} of {matchingCount} matching · {allHighlights.length.toLocaleString()} saved</span>
            {pageCount > 1 && <>
              <Button variant="ghost" size="sm" className="h-6 px-2 text-xs" disabled={currentPage === 0} onClick={() => setPage(currentPage - 1)}>Previous highlights</Button>
              <span>Page {currentPage + 1} of {pageCount}</span>
              <Button variant="ghost" size="sm" className="h-6 px-2 text-xs" disabled={currentPage + 1 === pageCount} onClick={() => setPage(currentPage + 1)}>Next highlights</Button>
            </>}
            {expanding && <span>Expanding saved collection in the background…</span>}
          </div>}
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <SourcePicker pool={allHighlights} selected={sourceId} onChange={setSource} disabled={loading} />
            {sourceId !== null && <Button variant="ghost" size="sm" className="h-7 px-2 text-xs" onClick={() => setSource(null)}>All sources</Button>}
            <CategoryFilter
              selected={categories}
              onChange={setCategories}
              disabled={loading}
            />
            <TagFilter
              selected={tags}
              onChange={setTags}
              disabled={loading}
            />
            <Button
              variant="outline"
              size="sm"
              className="h-7 gap-1.5 px-2.5 text-xs"
              disabled={loading || themes.isPending || pageSample.length < MIN_THEME_HIGHLIGHTS}
              onClick={() => startThemes(pageSample, `Page ${currentPage + 1} · representative sample of ${highlights.length} highlights`)}
            >
              <Sparkles className="h-3.5 w-3.5" />
              Analyze page
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="h-7 gap-1.5 px-2.5 text-xs"
              disabled={loading || themes.isPending || sourceSample.length < MIN_THEME_HIGHLIGHTS}
              title={activeSourceTitle ? `Analyze ${activeSourceTitle} and its connected ideas` : "Choose a source or click a highlight or legend source first"}
              onClick={() => startThemes(sourceSample, `${activeSourceTitle} · source and connected ideas on this page`)}
            >
              Analyze source
            </Button>
            <Button
              variant={picking ? "default" : "outline"}
              size="sm"
              className="h-7 gap-1.5 px-2.5 text-xs"
              aria-pressed={picking}
              disabled={loading || themes.isPending || highlights.length === 0}
              onClick={() => { if (picking) stopPicking(); else { setSelection(null); setPicking(true); } }}
            >
              <Sparkles className="h-3.5 w-3.5" />
              Select highlights
            </Button>
            <span className="max-w-full truncate text-[10px] text-muted-foreground" title={activeSourceTitle}>
              {activeSourceTitle ? `Source: ${activeSourceTitle}` : "For source themes, click a highlight or choose a source."}
            </span>
          </div>
          <p className="mt-1 text-[10px] text-muted-foreground">Automatic analysis samples up to 25 highlights from this page and uses AI credits.</p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={refresh}
          disabled={loading || connectionsLoading}
          className="flex-shrink-0"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          <span className="hidden sm:inline">Refresh</span>
        </Button>
      </section>

      <main className="flex h-[100svh] min-h-0 min-w-0 shrink-0 overflow-hidden md:h-auto md:flex-1">
        <div ref={containerRef} className="relative min-h-0 min-w-0 flex-1 overflow-hidden">
          {loading ? (
            <div className="flex h-full flex-col items-center justify-center gap-3 text-muted-foreground">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
              <p className="text-sm">Loading Dennis’ saved highlight collection…</p>
            </div>
          ) : error ? (
            <div className="flex h-full items-center justify-center p-6">
              <Alert variant="destructive" className="max-w-md">
                <AlertTriangle className="h-4 w-4" />
                <AlertTitle>Couldn't load highlights</AlertTitle>
                <AlertDescription className="mt-2 text-sm">
                  {error}
                  <div className="mt-3">
                    <Button size="sm" variant="outline" onClick={refresh}>
                      Try again
                    </Button>
                  </div>
                </AlertDescription>
              </Alert>
            </div>
          ) : highlights.length === 0 ? (
            <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
              No highlights found.
            </div>
          ) : width > 0 && height > 0 ? (
            <>
              <HighlightGraph
                highlights={highlights}
                connections={connections}
                onSelect={selectHighlight}
                onSelectConnection={(c) => setSelection({ kind: "connection", ...c })}
                selectedId={selectedHighlight?.id ?? null}
                selectedPair={
                  selection?.kind === "connection"
                    ? { aId: selection.a.id, bId: selection.b.id }
                    : null
                }
                width={width}
                height={height}
                simplified={false}
                maxNodes={9999}
                focusBookId={focusBookId}
                onFocusHandled={() => setFocusBookId(null)}
                onTogglePick={picking ? (h) => { if (!themes.isPending) setPicked((p) => togglePicked(p, h.id)); } : undefined}
                pickedIds={picking ? pickedIds : null}
              />
              {picking && (
                <ThemePickerBar
                  count={picked.length}
                  analyzing={themes.isPending}
                  onAnalyze={runThemes}
                  onClear={() => setPicked([])}
                  onExit={stopPicking}
                />
              )}
              <GraphLegend
                highlights={highlights}
                onFocusSource={(id) => { setFocusBookId(id); setThemeSourceId(id); setSelection(null); }}
                defaultOpen={!isMobile}
                compact={isMobile}
              />
            </>
          ) : null}

          <Button
            variant="outline"
            size="sm"
            className="absolute left-3 top-3 z-10 bg-background/90 md:hidden"
            onClick={() => document.getElementById("graph-controls")?.scrollIntoView({ block: "start" })}
          >
            Back to controls
          </Button>

          {fetchedAt && !loading && (
            <div className="pointer-events-none absolute bottom-3 left-3 text-[10px] uppercase tracking-wider text-muted-foreground/70">
              Updated {new Date(fetchedAt).toLocaleTimeString()}
            </div>
          )}

          <footer className="absolute bottom-3 right-3 flex items-center gap-3 text-[10px] uppercase tracking-wider text-muted-foreground/70">
            <span>Dennis Chiuten</span>
            <a
              href="https://www.linkedin.com/in/dchiuten/"
              target="_blank"
              rel="noreferrer"
              className="transition-colors hover:text-foreground"
            >
              LinkedIn
            </a>
            <a
              href="https://github.com/denchiuten"
              target="_blank"
              rel="noreferrer"
              className="transition-colors hover:text-foreground"
            >
              GitHub
            </a>
          </footer>
        </div>

        {/* Desktop side panel */}
        {!isMobile && (selection || themesOpen) && (
          <aside className="w-[380px] flex-shrink-0 overflow-hidden border-l border-border">
            {!selection ? themePanel(false) : selection.kind === "highlight" ? (
              <HighlightDetail
                highlight={selection.highlight}
                allHighlights={highlights}
                connections={connections}
                onClose={() => setSelection(null)}
                onSelect={selectHighlight}
              />
            ) : (
              <ConnectionDetail
                a={selection.a}
                b={selection.b}
                score={selection.score}
                sharedTerms={selection.sharedTerms}
                onClose={() => setSelection(null)}
                onSelectHighlight={selectHighlight}
              />
            )}
          </aside>
        )}
      </main>

      {/* Mobile bottom sheet */}
      {isMobile && (
        <Sheet
          open={!!selection || themesOpen}
          onOpenChange={(open) => { if (!open) { if (selection) setSelection(null); else setThemesOpen(false); } }}
        >
          <SheetContent side="bottom" className="h-[80vh] p-0">
            <SheetTitle className="sr-only">{selection ? "Highlight details" : "AI theme analysis"}</SheetTitle>
            <SheetDescription className="sr-only">Explore highlights and their related ideas.</SheetDescription>
            {!selection && themesOpen && themePanel(true)}
            {selection?.kind === "highlight" && (
              <HighlightDetail
                highlight={selection.highlight}
                allHighlights={highlights}
                connections={connections}
                onClose={() => setSelection(null)}
                onSelect={selectHighlight}
                hideClose
              />
            )}
            {selection?.kind === "connection" && (
              <ConnectionDetail
                a={selection.a}
                b={selection.b}
                score={selection.score}
                sharedTerms={selection.sharedTerms}
                onClose={() => setSelection(null)}
                onSelectHighlight={selectHighlight}
                hideClose
              />
            )}
          </SheetContent>
        </Sheet>
      )}
    </div>
  );
};

export default Index;
