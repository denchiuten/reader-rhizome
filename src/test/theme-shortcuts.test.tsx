import { afterEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import Index from "@/pages/Index";
import type { Highlight } from "@/types/highlight";

const { mutate, reset, highlights } = vi.hoisted(() => ({ mutate: vi.fn(), reset: vi.fn(), highlights: [1, 2, 3].map(id => ({
  id, text: `Quote ${id}`, note: null, url: null, highlighted_at: null, tags: [],
  book: { id: id === 3 ? 2 : 1, title: id === 3 ? "Other source" : "Test source", author: null, category: "articles", source_url: null, cover_image_url: null, summary: null, tags: [] },
})) }));
vi.mock("@/hooks/useReadwiseData", () => ({ useReadwiseData: () => ({ highlights, allHighlights: highlights,
  matchingCount: 3, pageCount: 1, currentPage: 0, sourceId: null, connections: [], loading: false, connectionsLoading: false,
  categories: [], tags: [], setCategories: vi.fn(), setTags: vi.fn(), setSource: vi.fn() }) }));
vi.mock("@/hooks/useThemeAnalysis", () => ({ useThemeAnalysis: () => ({ mutate, reset, isPending: false }) }));
vi.mock("@/hooks/useElementSize", () => ({ useElementSize: () => ({ width: 800, height: 800 }) }));
vi.mock("@/hooks/use-mobile", () => ({ useIsMobile: () => false }));
vi.mock("@/components/HighlightGraph", () => ({ HighlightGraph: ({ onSelect }: { onSelect: (h: Highlight) => void }) => <button onClick={() => onSelect(highlights[0])}>Test highlight</button> }));
vi.mock("@/components/HighlightDetail", () => ({ HighlightDetail: ({ onClose }: { onClose: () => void }) => <button onClick={onClose}>Close highlight</button> }));
afterEach(() => { cleanup(); vi.clearAllMocks(); });

it("starts page themes with one click without manual picks", () => {
  render(<MemoryRouter><Index /></MemoryRouter>);
  fireEvent.click(screen.getByRole("button", { name: "Analyze page" }));
  expect(mutate).toHaveBeenCalledWith([1, 3, 2]);
  expect(screen.getByText("Page 1 · representative sample of 3 highlights")).toBeInTheDocument();
});

it("keeps the clicked highlight's source available after closing its detail", () => {
  render(<MemoryRouter><Index /></MemoryRouter>);
  expect(screen.getByRole("button", { name: "Analyze source" })).toBeDisabled();
  fireEvent.click(screen.getByRole("button", { name: "Test highlight" }));
  fireEvent.click(screen.getByRole("button", { name: "Close highlight" }));
  fireEvent.click(screen.getByRole("button", { name: "Analyze source" }));
  expect(mutate).toHaveBeenCalledWith([1, 2]);
  expect(screen.getByText("Test source · source and connected ideas on this page")).toBeInTheDocument();
});