import { ReadingNavigation } from '@/components/ReadingNavigation';
import { Sky } from '@/components/Sky';
import { openingMonth } from '@/lib/sky';

/** `overSky` is for pages that already draw the sky behind the header. */
export function AppHeader({ overSky = false }: { overSky?: boolean }) {
  const bar = <div className="mx-auto flex max-w-6xl items-center justify-end px-5 py-3 sm:px-8"><ReadingNavigation /></div>;
  return <header className="shrink-0">{overSky ? bar : <Sky month={openingMonth(new Date().getUTCFullYear())}>{bar}</Sky>}</header>;
}
