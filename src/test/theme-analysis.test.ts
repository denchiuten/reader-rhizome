import { describe, expect, it } from "vitest";
import { AUTO_THEME_HIGHLIGHTS, MAX_THEME_HIGHLIGHTS, sampleThemeHighlights, togglePicked } from "@/lib/themes";
import type { Highlight } from "@/types/highlight";
import { buildThemePrompt, resolveThemes, MAX_SELECTED } from "../../supabase/functions/analyze-themes/themes";

const items = [
  { id: 101, text: "Learn by doing.", note: null, title: "Book A", author: "Ann" },
  { id: 202, text: "Practice makes progress.", note: "mine", title: "Article B", author: null },
  { id: 303, text: "Rest matters too.", note: null, title: "Book C", author: null },
];

describe("theme analysis", () => {
  const highlight = (id: number, source: number): Highlight => ({ id, text: `Quote ${id}`, note: null, url: null, highlighted_at: null, tags: [],
    book: { id: source, title: `Source ${source}`, author: null, category: "books", source_url: null, cover_image_url: null, summary: null, tags: [] } });

  it("automatically samples the current page across sources, prioritizing connected highlights", () => {
    const page = [...Array.from({ length: 40 }, (_, i) => highlight(i + 1, 1)), highlight(101, 2), highlight(102, 3)];
    const edges = [{ highlightId: 40, relatedId: 101, score: 0.9, snippet: "" }, { highlightId: 999, relatedId: 1, score: 1, snippet: "" }];
    const sample = sampleThemeHighlights(page, edges);
    expect(sample).toHaveLength(AUTO_THEME_HIGHLIGHTS);
    expect(sample.slice(0, 3)).toEqual([40, 101, 102]);
    expect(new Set(sample).size).toBe(sample.length);
    expect(sample).not.toContain(999);
    expect(sampleThemeHighlights([...page].reverse(), edges)).toEqual(sample);
  });

  it("analyzes a source together with directly connected ideas, never unrelated sources", () => {
    const page = [...Array.from({ length: 30 }, (_, i) => highlight(i + 1, 1)), highlight(101, 2), highlight(102, 3), highlight(103, 4)];
    const sample = sampleThemeHighlights(page, [{ highlightId: 30, relatedId: 101, score: 0.8, snippet: "" },
      { highlightId: 101, relatedId: 102, score: 0.9, snippet: "" }], 1);
    expect(sample).toHaveLength(25);
    expect(sample[0]).toBe(30);
    expect(sample).toContain(101);
    expect(sample).not.toContain(102);
    expect(sample).not.toContain(103);
    expect(sampleThemeHighlights(page, [], 999)).toEqual([]);
  });

  it("supports small pages and sources without connections", () => {
    expect(sampleThemeHighlights([highlight(1, 1), highlight(2, 1)], [])).toEqual([1, 2]);
    expect(sampleThemeHighlights([highlight(1, 1), highlight(2, 1), highlight(3, 2)], [], 1)).toEqual([1, 2]);
  });

  it("lets readers pick and unpick highlights up to the shared limit", () => {
    expect(MAX_THEME_HIGHLIGHTS).toBe(MAX_SELECTED);
    expect(togglePicked([1, 2], 3)).toEqual([1, 2, 3]);
    expect(togglePicked([1, 2, 3], 2)).toEqual([1, 3]);
    const full = Array.from({ length: MAX_THEME_HIGHLIGHTS }, (_, i) => i + 1);
    expect(togglePicked(full, 999)).toEqual(full);
  });

  it("numbers highlights for the model instead of exposing their IDs", () => {
    const prompt = buildThemePrompt(items);
    expect(prompt).toContain("Highlight 2\nSource: Article B\nText: Practice makes progress.\nReader note: mine");
    expect(prompt).not.toContain("202");
  });

  it("keeps only themes and connections that point at selected highlights", () => {
    const result = resolveThemes({
      overview: " Practice over theory. ",
      themes: [
        { title: "Learning by practice", explanation: "Both stress doing.", highlights: [1, 2, 2, 9] },
        { title: "Lonely theme", explanation: "Only one supports it.", highlights: [3, 7] },
      ],
      connections: [
        { a: 1, b: 2, explanation: "Same idea." },
        { a: 2, b: 1, explanation: "Duplicate pair." },
        { a: 3, b: 3, explanation: "Self link." },
        { a: 1, b: 8, explanation: "Unknown highlight." },
      ],
    }, items);
    expect(result).toEqual({
      overview: "Practice over theory.",
      themes: [{ title: "Learning by practice", explanation: "Both stress doing.", highlightIds: [101, 202] }],
      connections: [{ aId: 101, bId: 202, explanation: "Same idea." }],
    });
  });
});
