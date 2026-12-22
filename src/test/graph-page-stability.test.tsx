import { renderHook } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { useReadwiseData } from "@/hooks/useReadwiseData";
import type { Highlight } from "@/types/highlight";

const { pool } = vi.hoisted(() => ({ pool: { highlights: [] as Highlight[] } }));
vi.mock("@tanstack/react-query", () => ({
  useQuery: ({ queryKey }: { queryKey: string[] }) => queryKey[0] === "highlight-pool"
    ? { data: pool, isPending: false } : { data: undefined, isFetching: false },
  useQueryClient: () => ({ invalidateQueries: vi.fn() }),
}));
vi.mock("@/lib/readwise", () => ({ fetchHighlightPool: vi.fn() }));
vi.mock("@/lib/embeddings", () => ({ fetchEmbeddings: vi.fn() }));

describe("Graph page stability", () => {
  it("preserves the visible page during unrelated renders so theme selections are not reset repeatedly", () => {
    pool.highlights = [{ id: 1, text: "A highlight", note: null, url: null, highlighted_at: null, tags: [],
      book: { id: 1, title: "A source", author: null, category: "books", source_url: null, cover_image_url: null, summary: null, tags: [] } }];
    const { result, rerender } = renderHook(() => useReadwiseData(), {
      wrapper: ({ children }) => <MemoryRouter initialEntries={["/graph"]}>{children}</MemoryRouter>,
    });
    const highlights = result.current.highlights;
    expect(highlights).toHaveLength(1);
    rerender();
    expect(result.current.highlights).toBe(highlights);
  });
});