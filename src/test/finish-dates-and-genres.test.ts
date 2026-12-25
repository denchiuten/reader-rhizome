import { describe, expect, it } from 'vitest';
import { finishDate, finishedInYear, finishLabel, genreOf, genreShelves, goalText, monthlyCompletions } from '@/lib/reading';
import { openingMonth } from '@/lib/sky';
import type { ReadingBook } from '@/types/reading';
import { SORTED_BY_HAND } from '../../supabase/functions/_shared/book-genres';
import { booksToClassify, readVerdicts, storedGenre } from '../../supabase/functions/readwise-books/classify';

const book = (over: Partial<ReadingBook>): ReadingBook => ({
  id: 1, title: 'Book', author: 'Author', status: 'finished', progress: null, started_reading_at: null, finished_reading_at: '2026-03-05', rating: null, review: null,
  pages: 100, format: null, cover: null, tags: [], highlightBookId: null, ...over,
} as ReadingBook);

describe('finish dates', () => {
  it('reads timestamps in Singapore time and leaves plain dates alone', () => {
    expect(finishDate('2026-12-18T16:00:00Z')).toBe('2026-12-19');
    expect(finishDate('2026-12-18')).toBe('2026-12-18');
    expect(finishDate(null)).toBeNull();
    expect(finishLabel('2026-11-04T16:00:00Z', 'long')).toBe('5 November');
  });
  it('counts a book finished at Singapore midnight in the month and year it was finished', () => {
    const books = [book({ id: 1, finished_reading_at: '2026-01-31T16:00:00Z' }), book({ id: 2, finished_reading_at: '2025-12-31T16:00:00Z' })];
    expect(monthlyCompletions(books, 2026).slice(0, 2).map(m => m.books)).toEqual([1, 1]);
    expect(finishedInYear(books, 2025)).toHaveLength(0);
  });
  it('opens on the Singapore month for this year and December for past years', () => {
    expect(openingMonth(2026, new Date('2026-06-30T17:00:00Z'))).toBe(7);
    expect(openingMonth(2025, new Date('2026-06-30T17:00:00Z'))).toBe(12);
    expect(openingMonth(2026, new Date('2026-12-31T17:00:00Z'))).toBe(12);
  });
});

describe('genres', () => {
  const handId = SORTED_BY_HAND['Fiction & poetry'][0];
  it('lets the hand-sorted list win over everything else', () => {
    expect(genreOf(book({ id: handId, genre: 'Tech & AI' }))).toBe('Fiction & poetry');
  });
  it('keeps a listed genre and leaves an unknown label unclassified', () => {
    expect(genreOf(book({ genre: 'Tech & AI' }))).toBe('Tech & AI');
    expect(genreOf(book({ genre: 'Gardening' }))).toBeNull();
  });
  it('accepts only listed genres for the books it asked about', () => {
    const verdicts = readVerdicts({ books: [{ number: 1, genre: 'Tech & AI' }, { number: 2, genre: 'Gardening' }, { number: 3, genre: 'unsure' }, { number: 99, genre: 'Tech & AI' }] }, [11, 12, 13].map(id => book({ id })));
    expect(verdicts).toEqual({ 11: 'Tech & AI', 13: 'unsure' });
    expect(storedGenre(13, verdicts, 'Fiction')).toBeNull();
    expect(storedGenre(12, verdicts, 'Fiction')).toBe('Fiction');
  });
  it('does not ask again about sorted, unsure or hand-sorted books', () => {
    const books = [1, 2, 3, handId].map(id => book({ id }));
    expect(booksToClassify(books, { 1: 'Tech & AI', 3: 'unsure' }).flat().map(b => b.id)).toEqual([2]);
  });
  it('groups finished books into shelves with their page totals', () => {
    const shelves = genreShelves([book({ id: 1, genre: 'Tech & AI' }), book({ id: 2, genre: 'Tech & AI', pages: null }), book({ id: 3 })]);
    expect(shelves.map(s => [s.genre, s.books.length, s.pages])).toEqual([['Tech & AI', 2, 100], [null, 1, 100]]);
  });
});

it('describes the reading goal in words', () => {
  expect(goalText(98, 100, false)).toBe('Two to go to 100');
  expect(goalText(100, 100, false)).toBe('Goal of 100 reached');
  expect(goalText(60, 100, true)).toBe('60 of 100 planned');
});
