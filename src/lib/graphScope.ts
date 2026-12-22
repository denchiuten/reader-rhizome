import type { Highlight } from "@/types/highlight";

export const GRAPH_PAGE_SIZE = 500;

// Keep source clusters whole; only a source larger than the page limit is split.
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
  const pages: Highlight[][] = [];
  let current: Highlight[] = [];
  for (const source of groups.values()) {
    for (let offset = 0; offset < source.length; offset += GRAPH_PAGE_SIZE) {
      const cluster = source.slice(offset, offset + GRAPH_PAGE_SIZE);
      if (current.length && current.length + cluster.length > GRAPH_PAGE_SIZE) {
        pages.push(current);
        current = [];
      }
      current.push(...cluster);
    }
  }
  if (current.length) pages.push(current);
  const pageCount = Math.max(1, pages.length);
  const currentPage = Math.min(Math.max(0, Math.floor(page) || 0), pageCount - 1);
  return { highlights: pages[currentPage] ?? [], matchingCount: matching.length, pageCount, currentPage };
}