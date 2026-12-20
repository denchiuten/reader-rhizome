import type { Highlight } from "@/types/highlight";

export const GRAPH_PAGE_SIZE = 500;

// Round-robin sources so one prolific document cannot crowd out the overview.
export function scopeHighlights(pool: Highlight[], categories: string[], tags: string[], sourceId: number | null, page: number) {
  const matching = pool.filter(h =>
    (!categories.length || categories.includes(h.book.category ?? "")) &&
    (!tags.length || h.book.tags.some(t => tags.includes(t))) &&
    (sourceId == null || h.book.id === sourceId));
  const groups = new Map<number, Highlight[]>();
  for (const h of matching) {
    if (!groups.has(h.book.id)) groups.set(h.book.id, []);
    groups.get(h.book.id)!.push(h);
  }
  const ordered: Highlight[] = [];
  const sources = [...groups.values()];
  for (let index = 0; ordered.length < matching.length; index++) {
    for (const source of sources) if (source[index]) ordered.push(source[index]);
  }
  const pageCount = Math.max(1, Math.ceil(ordered.length / GRAPH_PAGE_SIZE));
  const currentPage = Math.min(Math.max(0, Math.floor(page) || 0), pageCount - 1);
  return { highlights: ordered.slice(currentPage * GRAPH_PAGE_SIZE, (currentPage + 1) * GRAPH_PAGE_SIZE), matchingCount: matching.length, pageCount, currentPage };
}