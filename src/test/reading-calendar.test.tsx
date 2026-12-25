import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { expect, it, vi } from 'vitest';
import { FinishCalendar } from '@/components/reading/FinishCalendar';
import { YearMix } from '@/components/reading/YearMix';
import type { ReadingBook } from '@/types/reading';

const book = (id: number, title: string, finished_reading_at: string) => ({ id, title, author: 'Author', status: 'finished', progress: null, started_reading_at: null, finished_reading_at, rating: 5, review: null, pages: 200, format: null, cover: null, tags: [], highlightBookId: null, genre: 'Tech & AI' }) as ReadingBook;
const books = [book(1, 'First Book', '2026-02-03T16:00:00Z'), book(2, 'Second Book', '2026-02-10'), book(3, 'Third Book', '2026-02-10')];

it('opens a book from its Singapore finish day, and lists the books when a day has several', () => {
  render(<MemoryRouter><FinishCalendar books={books} year={2026} month={2} onMonthChange={vi.fn()} /></MemoryRouter>);
  fireEvent.click(screen.getByRole('button', { name: /^10 February/ }));
  fireEvent.click(screen.getByRole('button', { name: /^Third Book/ }));
  expect(screen.getByRole('dialog', { name: 'Third Book' })).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Close' }));
  fireEvent.click(screen.getByRole('button', { name: /^4 February: First Book/ }));
  expect(screen.getByRole('dialog', { name: 'First Book' })).toHaveTextContent('4 February');
});

it('stays inside the selected year', () => {
  const change = vi.fn();
  render(<MemoryRouter><FinishCalendar books={books} year={2026} month={12} onMonthChange={change} /></MemoryRouter>);
  expect(screen.getByRole('button', { name: 'Next month' })).toBeDisabled();
  fireEvent.click(screen.getByRole('button', { name: 'Previous month' }));
  expect(change).toHaveBeenCalledWith(11);
});

it('opens the books in a genre and highlights the five-star ones', () => {
  render(<MemoryRouter><YearMix books={books} year={2026} /></MemoryRouter>);
  const five = screen.getByRole('button', { name: 'Five stars, 3' });
  fireEvent.click(five);
  expect(five).toHaveAttribute('aria-pressed', 'true');
  fireEvent.click(screen.getByRole('button', { name: /Tech & AI: 3 books · 600 pages/ }));
  expect(screen.getByRole('button', { name: /^Second Book/ })).toBeInTheDocument();
});
