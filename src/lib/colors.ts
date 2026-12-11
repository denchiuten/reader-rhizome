// Neon Obsidian source colours, shared by the canvas and legend.
const NEON_OBSIDIAN = [
  "#00F5D4", // electric cyan
  "#F72585", // hot magenta
  "#7B2CBF", // electric violet
  "#4CC9F0", // sky cyan
  "#FFB703", // amber
  "#A3FF12", // lime
  "#FF6B35", // orange
  "#B967FF", // bright purple
  "#3A86FF", // electric blue
  "#FF4D6D", // neon coral
  "#F9F871", // lemon
  "#72EFDD", // mint
];

export const CROSS_LINK_COLOR = "#B967FF";

const cache = new Map<number, string>();

export function colorForBook(bookId: number, allBookIds: number[]): string {
  if (cache.has(bookId)) return cache.get(bookId)!;
  const idx = allBookIds.indexOf(bookId);
  const color = NEON_OBSIDIAN[idx % NEON_OBSIDIAN.length];
  cache.set(bookId, color);
  return color;
}

export function resetColorCache() {
  cache.clear();
}
