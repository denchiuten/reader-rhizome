import { describe, expect, it } from "vitest";
import { MAX_THEME_HIGHLIGHTS, togglePicked } from "@/lib/themes";
import { buildThemePrompt, resolveThemes, MAX_SELECTED } from "../../supabase/functions/analyze-themes/themes";

const items = [
  { id: 101, text: "Learn by doing.", note: null, title: "Book A", author: "Ann" },
  { id: 202, text: "Practice makes progress.", note: "mine", title: "Article B", author: null },
  { id: 303, text: "Rest matters too.", note: null, title: "Book C", author: null },
];

describe("theme analysis", () => {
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
