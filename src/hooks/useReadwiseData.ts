import { useCallback, useEffect, useMemo, useRef } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";
import { toast } from "@/hooks/use-toast";
import { fetchHighlightPool } from "@/lib/readwise";
import { fetchEmbeddings } from "@/lib/embeddings";
import { findCrossConnectionsLocal, findCrossConnectionsSemantic } from "@/lib/connections";
import { scopeHighlights } from "@/lib/graphScope";
import type { CategoryKey } from "@/lib/categories";
import type { Highlight } from "@/types/highlight";

const EMPTY_HIGHLIGHTS: Highlight[] = [];

export function useReadwiseData() {
  const [params, setParams] = useSearchParams();
  const queryClient = useQueryClient();
  const mountedAt = useRef(Date.now());
  const pool = useQuery({
    queryKey: ["highlight-pool", 2], queryFn: fetchHighlightPool, staleTime: 5 * 60_000,
    refetchInterval: query => query.state.data?.expanding && Date.now() - mountedAt.current < 120_000 ? 15_000 : false,
  });
  const allHighlights = pool.data?.highlights ?? EMPTY_HIGHLIGHTS;
  const categoryKey = params.get("categories") ?? "";
  const tagKey = params.get("tags") ?? "";
  const categories = useMemo(() => categoryKey ? categoryKey.split(",") as CategoryKey[] : [], [categoryKey]);
  const tags = useMemo(() => { try { const value: unknown = JSON.parse(tagKey || "[]"); return Array.isArray(value) && value.every(t => typeof t === "string") ? value as string[] : []; } catch { return []; } }, [tagKey]);
  const rawSource = Number(params.get("source"));
  const sourceId = Number.isSafeInteger(rawSource) && rawSource > 0 ? rawSource : null;
  const page = Number(params.get("page"));
  const scope = useMemo(() => scopeHighlights(allHighlights, categories, tags, sourceId, page), [allHighlights, categories, tags, sourceId, page]);
  const highlights = scope.highlights;
  // Only the visible page requests vectors. Query memory replaces oversized device caches.
  const embeddings = useQuery({
    queryKey: ["graph-embeddings", highlights.map(h => [h.id, h.text, h.note])],
    queryFn: () => fetchEmbeddings(highlights), enabled: highlights.length > 0,
    staleTime: Infinity, gcTime: 5 * 60_000, retry: false,
  });
  useEffect(() => {
    if (embeddings.error) toast({ title: "Using lexical fallback", description: "Couldn't compute semantic connections." });
  }, [embeddings.error]);
  const connections = useMemo(() => {
    if (!highlights.length) return [];
    const scale = highlights.length / 300;
    const vectors = embeddings.data;
    const covered = vectors ? highlights.filter(h => vectors.has(h.id)).length : 0;
    return vectors && covered / highlights.length >= 0.6
      ? findCrossConnectionsSemantic(highlights, vectors, { minScore: 0.4, maxEdges: Math.round(220 * scale), perNode: Math.max(5, Math.round(7 * scale)) })
      : findCrossConnectionsLocal(highlights, { minScore: 0.05, maxEdges: Math.round(120 * scale), perNode: Math.max(3, Math.round(4 * scale)) });
  }, [highlights, embeddings.data]);
  const updateScope = useCallback((key: string, value: string) => {
    setParams(previous => {
      const next = new URLSearchParams(previous);
      if (value) next.set(key, value); else next.delete(key);
      if (key !== "page") next.delete("page");
      return next;
    });
  }, [setParams]);
  return {
    highlights, allHighlights, connections, loading: pool.isPending,
    connectionsLoading: embeddings.isFetching,
    progress: { done: embeddings.data?.size ?? 0, total: highlights.length },
    error: pool.error?.message ?? null, fetchedAt: pool.data?.syncedAt ? Date.parse(pool.data.syncedAt) : null,
    expanding: pool.data?.expanding ?? false,
    categories, tags, sourceId, matchingCount: scope.matchingCount, pageCount: scope.pageCount, currentPage: scope.currentPage,
    setCategories: (values: CategoryKey[]) => updateScope("categories", values.join(",")),
    setTags: (values: string[]) => updateScope("tags", values.length ? JSON.stringify(values) : ""),
    setSource: (id: number | null) => updateScope("source", id == null ? "" : String(id)),
    setPage: (page: number) => updateScope("page", page > 0 ? String(page) : ""),
    refresh: () => queryClient.invalidateQueries({ queryKey: ["highlight-pool", 2] }),
  };
}
