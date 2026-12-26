import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { expect, it, vi } from 'vitest';
import { BookCover } from '@/components/reading/BookCover';
import { ClimbYear } from '@/components/reading/ClimbYear';
import { YearSpiral } from '@/components/reading/YearSpiral';
import { inFinishOrder, runningPages } from '@/lib/reading';
import { climbView } from '@/lib/climb';
import { stackBooks, stackHeight } from '@/lib/spiral';
import type { ReadingBook } from '@/types/reading';

const book = (id: number, title: string, finished_reading_at: string, pages: number | null = 200) => ({ id, title, author: 'Author', status: 'finished', progress: null, started_reading_at: null, finished_reading_at, rating: 5, review: null, pages, format: null, cover: null, tags: [], highlightBookId: null, genre: 'Tech & AI' }) as ReadingBook;
const books = [
  book(3, 'Third Book', '2026-02-10'),
  book(2, 'Second Book', '2026-02-10', null),
  book(1, 'First Book', '2026-02-03T16:00:00Z', 400),
  book(4, 'Last Year', '2025-12-30'),
];

it('puts the year in finish order, with a fixed order inside a day', () => {
  expect(inFinishOrder(books, 2026).map(b => b.id)).toEqual([1, 2, 3]);
  expect(runningPages(inFinishOrder(books, 2026))).toEqual([400, 400, 600]);
});

it('stacks each book on the one before, as thick as its pages, with outlines for the goal on top', () => {
  const slabs = stackBooks(inFinishOrder(books, 2026), 0.001, 2);
  expect(slabs.map(s => !!s.toGo)).toEqual([false, false, false, true, true]);
  expect(slabs[0].thick).toBeCloseTo(0.4);
  slabs.slice(1).forEach((slab, i) => expect(slab.y).toBeCloseTo(slabs[i].y + slabs[i].thick));
  expect(stackHeight(slabs)).toBeCloseTo(0.4 + 0.22 + 0.2 + 0.3 * 2);
  expect(stackHeight([])).toBe(0);
});

it('opens the climb from the spiral', () => {
  const open = vi.fn();
  render(<YearSpiral books={inFinishOrder(books, 2026)} toGo={2} onOpen={open} />);
  fireEvent.click(screen.getByRole('button', { name: 'Climb the year' }));
  expect(open).toHaveBeenCalledOnce();
});

it('starts at the first book, opens its details, and closes with Escape', () => {
  const close = vi.fn();
  render(<MemoryRouter><ClimbYear books={inFinishOrder(books, 2026)} year={2026} onClose={close} /></MemoryRouter>);
  expect(screen.getByRole('dialog', { name: '2026, book by book' })).toHaveTextContent('First Book');
  fireEvent.click(screen.getByRole('button', { name: 'Details' }));
  const details = screen.getByRole('dialog', { name: 'First Book' });
  fireEvent.keyDown(details, { key: 'Escape' });
  expect(screen.queryByRole('dialog', { name: 'First Book' })).not.toBeInTheDocument();
  expect(close).not.toHaveBeenCalled();
  fireEvent.keyDown(screen.getByRole('dialog', { name: '2026, book by book' }), { key: 'Escape' });
  expect(close).toHaveBeenCalledOnce();
});

it('keeps the whole stack in view as it grows, and only ever draws back', () => {
  for (const [width, height] of [[1280, 690], [1440, 1140], [820, 1180], [390, 650], [320, 568]]) {
    let before = Infinity;
    for (let tall = 0.3; tall < 60; tall += 0.5) {
      const { x, y, scale, elevation } = climbView(width, height, tall, 132, 0);
      const half = (tall * Math.cos(elevation) + 11.2 * Math.sin(elevation)) * scale / 2;
      expect(y - half).toBeGreaterThan(0);
      expect(y + half).toBeLessThan(height * 0.84);
      if (width < 1024) expect(x - scale * 5.8).toBeGreaterThanOrEqual(132);
      expect(scale).toBeLessThanOrEqual(before);
      before = scale;
    }
  }
});

it('shows the title on the featured book when it has no cover, or its cover does not load', () => {
  const { container, rerender } = render(<BookCover book={books[2]} steady />);
  expect(container).toHaveTextContent('First Book');
  rerender(<BookCover book={{ ...books[2], cover: 'https://covers.test/1.jpg' }} steady />);
  expect(container).not.toHaveTextContent('First Book');
  fireEvent.error(screen.getByRole('img'));
  expect(container).toHaveTextContent('First Book');
});
