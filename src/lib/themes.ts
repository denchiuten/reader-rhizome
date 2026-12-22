import type { CrossConnection, Highlight } from "@/types/highlight";

export const MIN_THEME_HIGHLIGHTS = 2;
export const MAX_THEME_HIGHLIGHTS = 30;
export const AUTO_THEME_HIGHLIGHTS = 25;

/** Source-balanced sampling, ranked by strongest visible cross-source connections. */
export function sampleThemeHighlights(highlights: Highlight[], connections: CrossConnection[], sourceId: number | null = null): number[] {
  const byId = new Map(highlights.map(h => [h.id, h]));
  const scores = new Map<number, number>();
  const neighbors = new Set<number>();
  for (const c of connections) {
    const a = byId.get(c.highlightId), b = byId.get(c.relatedId);
    if (!a || !b || a.book.id === b.book.id) continue;
    if (sourceId !== null && a.book.id !== sourceId && b.book.id !== sourceId) continue;
    for (const h of [a, b]) {
      scores.set(h.id, Math.max(scores.get(h.id) ?? 0, c.score ?? 0));
      if (sourceId !== null && h.book.id !== sourceId) neighbors.add(h.id);
    }
  }
  const ranked = [...highlights].sort((a, b) => (scores.get(b.id) ?? 0) - (scores.get(a.id) ?? 0) || a.id - b.id);
  const balanced = (items: Highlight[], limit: number) => {
    const groups = new Map<number, number[]>();
    for (const h of items) groups.set(h.book.id, [...(groups.get(h.book.id) ?? []), h.id]);
    const result: number[] = [];
    for (let round = 0; result.length < limit; round++) {
      let added = false;
      for (const group of groups.values()) {
        if (round < group.length) { result.push(group[round]); added = true; }
        if (result.length === limit) break;
      }
      if (!added) break;
    }
    return result;
  };
  if (sourceId === null) return balanced(ranked, AUTO_THEME_HIGHLIGHTS);
  const own = ranked.filter(h => h.book.id === sourceId);
  if (!own.length) return [];
  const related = balanced(ranked.filter(h => neighbors.has(h.id)), Math.min(8, AUTO_THEME_HIGHLIGHTS - Math.min(own.length, 17)));
  return [...own.slice(0, AUTO_THEME_HIGHLIGHTS - related.length).map(h => h.id), ...related];
}

export interface ThemeAnalysis {
  overview: string;
  themes: { title: string; explanation: string; highlightIds: number[] }[];
  connections: { aId: number; bId: number; explanation: string }[];
  analyzedIds: number[];
}

/** Adds or removes a highlight from the selection; a full selection ignores further additions. */
export function togglePicked(picked: number[], id: number): number[] {
  if (picked.includes(id)) return picked.filter((p) => p !== id);
  return picked.length >= MAX_THEME_HIGHLIGHTS ? picked : [...picked, id];
}
