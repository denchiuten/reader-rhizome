import { describe, expect, it } from "vitest";
import { GRAPH_PAGE_SIZE, scopeHighlights } from "@/lib/graphScope";
import { buildGraphData } from "@/components/graph/buildGraphData";
import { findCrossConnectionsSemantic } from "@/lib/connections";
import type { Highlight } from "@/types/highlight";

const highlight = (id: number, source = 1, category = "books", tags: string[] = []): Highlight => ({
  id, text: `Highlight ${id}`, note: null, url: null, highlighted_at: null, tags: [],
  book: { id: source, title: `Source ${source}`, author: null, category, source_url: null, cover_image_url: null, summary: null, tags },
});

describe("Larger scoped highlight graph", () => {
  it("keeps pages bounded and reaches every saved highlight without duplication", () => {
    const pool = Array.from({ length: 2000 }, (_, i) => highlight(i + 1, i % 20));
    const pages = Array.from({ length: 4 }, (_, page) => scopeHighlights(pool, [], [], null, page));
    for (const page of pages) expect(page.highlights).toHaveLength(GRAPH_PAGE_SIZE);
    expect(new Set(pages.flatMap(p => p.highlights.map(h => h.id))).size).toBe(2000);
    expect(pages[0].matchingCount).toBe(2000);
  });
  it("keeps complete source clusters on one page even when the page has unused space", () => {
    const pool = Array.from({ length: 750 }, (_, i) => highlight(i + 1, Math.floor(i / 250) + 1));
    const first = scopeHighlights(pool, [], [], null, 0);
    const second = scopeHighlights(pool, [], [], null, 1);
    expect(first.highlights).toHaveLength(500);
    expect(second.highlights).toHaveLength(250);
    for (const source of [1, 2, 3]) {
      expect([first, second].filter(p => p.highlights.some(h => h.book.id === source))).toHaveLength(1);
    }
    const uneven = Array.from({ length: 900 }, (_, i) => highlight(i + 1, Math.floor(i / 300) + 1));
    expect(scopeHighlights(uneven, [], [], null, 0).pageCount).toBe(3);
    for (let page = 0; page < 3; page++) {
      expect(scopeHighlights(uneven, [], [], null, page).highlights).toHaveLength(300);
    }
  });
  it("splits only oversized sources and reaches every highlight within the limit", () => {
    const pool = [...Array.from({ length: 1100 }, (_, i) => highlight(i + 1)),
      ...Array.from({ length: 200 }, (_, i) => highlight(i + 1101, 2))];
    const pages = Array.from({ length: 3 }, (_, page) => scopeHighlights(pool, [], [], null, page));
    expect(pages.map(p => p.highlights.length)).toEqual([500, 500, 300]);
    expect(pages[2].highlights.filter(h => h.book.id === 2)).toHaveLength(200);
    expect(new Set(pages.flatMap(p => p.highlights.map(h => h.id))).size).toBe(1300);
  });
  it("applies category OR and document-tag OR, with AND between filter groups", () => {
    const pool = [highlight(1, 1, "books", ["design"]), highlight(2, 2, "articles", ["science"]), highlight(3, 3, "tweets", ["design"]), highlight(4, 4, "books", ["other"])];
    expect(scopeHighlights(pool, ["books", "articles"], ["design", "science"], null, 0).highlights.map(h => h.id)).toEqual([1, 2]);
  });
  it("can browse sources absent from the first overview page and clamps obsolete page numbers", () => {
    const pool = Array.from({ length: 1200 }, (_, i) => highlight(i + 1, i < 600 ? 1 : 2));
    const scoped = scopeHighlights(pool, [], [], 2, 99);
    expect(scoped.currentPage).toBe(1);
    expect(scoped.highlights).toHaveLength(100);
    expect(scoped.highlights.every(h => h.book.id === 2)).toBe(true);
    expect(scopeHighlights(pool, ["tweets"], [], 2, 99).highlights).toEqual([]);
  });
  it("keeps dense source clusters connected within a bounded spring budget", () => {
    const pool = Array.from({ length: 500 }, (_, i) => highlight(i + 1));
    const { data, neighbors } = buildGraphData(pool, [], { simplified: false, maxNodes: 500 });
    expect(data.links.length).toBeLessThanOrEqual(50 * pool.length);
    const reached = new Set<number>([1]);
    const pending = [1];
    while (pending.length) for (const id of neighbors.get(pending.pop()!) ?? []) if (!reached.has(id)) { reached.add(id); pending.push(id); }
    expect(reached.size).toBe(500);
  });
  it("distributes source links without hubs and gives all highlights equal visual weight", () => {
    for (const size of [4, 20, 100, 500]) {
      const pool = Array.from({ length: size }, (_, i) => highlight(i + 1));
      const { data, neighbors } = buildGraphData(pool, [], { simplified: false, maxNodes: 500 });
      for (const h of pool) {
        expect(neighbors.get(h.id)!.size).toBe(Math.min(size - 1, 100));
      }
      expect(new Set(data.nodes.map(n => n.val))).toEqual(new Set([3]));
      expect(buildGraphData(pool, [], { simplified: false, maxNodes: 500 }).data.links).toEqual(data.links);
    }
    const pool = [highlight(1), highlight(2), highlight(3, 2)];
    const { data } = buildGraphData(pool, [{ highlightId: 1, relatedId: 3, snippet: "Related", score: 0.8 }], { simplified: false, maxNodes: 500 });
    expect(data.nodes.map(n => n.val)).toEqual([3, 3, 3]);
    expect(data.links.filter(l => l.kind === "cross-source")).toHaveLength(1);
  });
  it("restores all-to-all spring attraction for smaller sources", () => {
    for (const size of [2, 3, 20, 100]) {
      const pool = Array.from({ length: size }, (_, i) => highlight(i + 1));
      const { data } = buildGraphData(pool, [], { simplified: false, maxNodes: 500 });
      expect(data.links).toHaveLength(size * (size - 1) / 2);
    }
  });
  it("handles tiny sources without self-links, duplicate links, or links between sources", () => {
    const pool = [highlight(1, 1), highlight(2, 2), highlight(3, 2), highlight(4, 3), highlight(5, 3), highlight(6, 3)];
    const { data } = buildGraphData(pool, [], { simplified: false, maxNodes: 500 });
    expect(data.links).toHaveLength(4);
    const byId = new Map(pool.map(h => [h.id, h.book.id]));
    const keys = data.links.map(l => {
      expect(l.source).not.toBe(l.target);
      expect(byId.get(l.source as number)).toBe(byId.get(l.target as number));
      return [l.source, l.target].sort().join(":");
    });
    expect(new Set(keys).size).toBe(keys.length);
  });
  it("preserves the semantic threshold of 0.4", () => {
    const pool = [highlight(1, 1), highlight(2, 2), highlight(3, 3)];
    const vectors = new Map([[1, [1, 0]], [2, [0.4, Math.sqrt(0.84)]], [3, [0.39, Math.sqrt(1 - 0.39 ** 2)]]]);
    const connections = findCrossConnectionsSemantic(pool, vectors, { minScore: 0.4 });
    expect(connections.some(c => c.highlightId === 1 && c.relatedId === 2)).toBe(true);
    expect(connections.some(c => c.highlightId === 1 && c.relatedId === 3)).toBe(false);
  });
});
