import { finishDate } from '@/lib/reading';

// Top and bottom of the header sky for each month. Every pair keeps ivory text at 4.5:1 or better.
export const SKIES: [string, string][] = [
  ['#141a4a', '#7a3560'], ['#232a6b', '#9c4660'], ['#2f4a86', '#a04f48'], ['#1f5588', '#5b6a8c'],
  ['#17598a', '#1f7286'], ['#115a94', '#187488'], ['#12539a', '#1a6f94'], ['#1f5590', '#547082'],
  ['#33508a', '#94602a'], ['#453c80', '#a94f26'], ['#2c1d56', '#b03a58'], ['#0b0e2a', '#46316e'],
];

export const skyGradient = (month: number) => `linear-gradient(180deg, ${SKIES[month - 1].join(', ')})`;

export const isStarry = (month: number) => month >= 11 || month <= 2;

/** The month (1-12) a year's page opens on: today's month in Singapore for the current year, December for past years. */
export function openingMonth(year: number, now = new Date()) {
  const today = finishDate(now.toISOString())!;
  return Number(today.slice(0, 4)) === year ? Number(today.slice(5, 7)) : 12;
}
