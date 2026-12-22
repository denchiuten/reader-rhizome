export const MIN_THEME_HIGHLIGHTS = 2;
export const MAX_THEME_HIGHLIGHTS = 30;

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
