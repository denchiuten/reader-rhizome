import { useMemo, useState } from 'react';
import { Loader2, RefreshCw } from 'lucide-react';
import { AppHeader } from '@/components/AppHeader';
import { Sky } from '@/components/Sky';
import { BookShelf } from '@/components/reading/BookShelf';
import { BooksFinishedChart } from '@/components/reading/BooksFinishedChart';
import { ClimbYear } from '@/components/reading/ClimbYear';
import { FinishCalendar } from '@/components/reading/FinishCalendar';
import { PagesReadChart } from '@/components/reading/PagesReadChart';
import { ReadingSummaryHeader } from '@/components/reading/ReadingSummaryHeader';
import { YearMix } from '@/components/reading/YearMix';
import { YearSpiral } from '@/components/reading/YearSpiral';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useReadingData, useRefreshReadingData } from '@/hooks/useReadingData';
import { finishedInYear, finishYears, inFinishOrder, pagesInFinishedBooks } from '@/lib/reading';
import { openingMonth } from '@/lib/sky';

export default function Reading() {
  // UTC, because the reading service only accepts years up to the current UTC one.
  const currentYear = new Date().getUTCFullYear();
  const [year, setYear] = useState(currentYear);
  const [month, setMonth] = useState(() => openingMonth(currentYear));
  const { data, isLoading, error, refetch } = useReadingData(year);
  const refresh = useRefreshReadingData(year);
  const finished = useMemo(() => finishedInYear(data?.books || [], year), [data, year]);
  const pages = useMemo(() => pagesInFinishedBooks(data?.books || [], year), [data, year]);
  const climb = useMemo(() => inFinishOrder(data?.books || [], year), [data, year]);
  const [climbing, setClimbing] = useState(false);
  const goal = data?.summary.target_books_read;
  const toGo = goal && year === currentYear ? Math.max(0, goal - finished.length) : 0;
  const rated = finished.filter(b => b.rating !== null);
  const average = rated.length ? (rated.reduce((sum, b) => sum + (b.rating || 0), 0) / rated.length).toFixed(2) : null;
  const earliest = Math.max(2000, Math.min(currentYear - 5, finishYears(data?.books || [], currentYear)[0]));
  const years = Array.from({ length: currentYear - earliest + 1 }, (_, i) => currentYear - i);
  const selectYear = (value: number) => { setYear(value); setMonth(openingMonth(value)); };
  const calendar = data && <FinishCalendar books={data.books} year={year} month={month} onMonthChange={setMonth} />;
  return <div className="min-h-screen bg-background">
    <Sky month={openingMonth(year)}>
      <AppHeader overSky />
      <div className="relative mx-auto flex max-w-6xl items-start justify-between gap-8 px-5 pb-7 pt-2 sm:px-8 lg:min-h-[23rem] lg:pb-12 lg:pt-5">
        <div className="min-w-0 flex-1 space-y-5 lg:space-y-7">
          <div className="flex items-center justify-between gap-3 lg:justify-start lg:gap-5"><h1 className="font-display text-[1.35rem] leading-tight sm:text-3xl lg:whitespace-nowrap lg:text-[2.1rem]">Dennis’ Reading History</h1><Select value={String(year)} onValueChange={v => selectYear(Number(v))}><SelectTrigger className="h-11 w-24 shrink-0 border-foreground/35 bg-background/35 text-lg font-semibold" aria-label="Reading year"><SelectValue /></SelectTrigger><SelectContent>{years.map(y => <SelectItem key={y} value={String(y)}>{y}</SelectItem>)}</SelectContent></Select></div>
          {data && <ReadingSummaryHeader finished={data.summary.books_finished} pages={pages} average={average} goal={data.summary.target_books_read} yearOver={year < currentYear} />}
        </div>
        {climb.length > 0 && <YearSpiral books={climb} toGo={toGo} onOpen={() => setClimbing(true)} className="absolute bottom-4 right-5 top-[4.6rem] w-[8.6rem] sm:right-8 lg:static lg:h-[23rem] lg:w-44 lg:shrink-0" />}
        {calendar && <div className="hidden w-[21.25rem] shrink-0 lg:block">{calendar}</div>}
      </div>
    </Sky>
    <main className="mx-auto max-w-6xl space-y-12 px-5 pb-12 pt-6 sm:px-8 lg:space-y-14 lg:pt-10">
      {isLoading ? <div className="flex min-h-80 items-center justify-center gap-3 text-muted-foreground"><Loader2 className="h-5 w-5 animate-spin" />Loading Dennis’ reading history…</div> : error || !data ? <div role="alert" className="space-y-4 py-12"><h2 className="reading-heading">Couldn't load reading history</h2><p className="text-muted-foreground">{error?.message}</p><Button variant="outline" onClick={() => refetch()}>Try again</Button></div> : <>
        <BookShelf title="Currently reading" books={data.books.filter(b => b.status === 'currently_reading')} current />
        <div className="flex justify-center lg:hidden">{calendar}</div>
        <div className="grid gap-12 lg:grid-cols-2"><BooksFinishedChart books={data.books} year={year} onMonthSelect={setMonth} /><PagesReadChart books={data.books} year={year} /></div>
        <YearMix books={data.books} year={year} />
        <BookShelf title={`Finished in ${year}`} books={finished} />
        <footer className="flex flex-wrap items-center justify-between gap-3 text-sm text-muted-foreground"><div className="flex flex-wrap items-center gap-3"><span>Updated {new Date(data.syncedAt).toLocaleString()} · Synced daily with Readwise</span><Button variant="ghost" className="h-11" disabled={refresh.isPending} onClick={() => refresh.mutate()}>{refresh.isPending ? <Loader2 className="animate-spin" /> : <RefreshCw />}{refresh.isPending ? 'Refreshing…' : 'Refresh from Readwise'}</Button></div><div className="flex gap-5"><a className="py-3 underline-offset-4 hover:underline" href="https://www.linkedin.com/in/dchiuten/" target="_blank" rel="noreferrer">LinkedIn</a><a className="py-3 underline-offset-4 hover:underline" href="https://github.com/denchiuten" target="_blank" rel="noreferrer">GitHub</a></div></footer>
        {refresh.error && <p role="alert" className="text-destructive">Couldn't refresh from Readwise. Your saved reading history is still available. Please try again shortly.</p>}
      </>}
    </main>
    {climbing && climb.length > 0 && <ClimbYear books={climb} year={year} onClose={() => setClimbing(false)} />}
  </div>;
}
