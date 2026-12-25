import { BookOpen, Network } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { cn } from '@/lib/utils';

const link = 'flex h-11 items-center gap-2 rounded-md px-3.5 text-base font-semibold text-foreground transition-colors hover:bg-foreground/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring';

export function ReadingNavigation() {
  const { pathname } = useLocation();
  const books = pathname === '/' || pathname === '/reading';
  const graph = pathname === '/graph';
  return <nav aria-label="Main navigation" className="flex shrink-0 items-center gap-1">
    <Link to="/" className={cn(link, books && 'bg-foreground/15')} aria-current={books ? 'page' : undefined}><BookOpen className="h-[18px] w-[18px]" />Books</Link>
    <Link to="/graph" className={cn(link, graph && 'bg-foreground/15')} aria-current={graph ? 'page' : undefined}><Network className="h-[18px] w-[18px]" /><span className="hidden sm:inline">Highlight graph</span><span className="sm:hidden">Graph</span></Link>
  </nav>;
}
