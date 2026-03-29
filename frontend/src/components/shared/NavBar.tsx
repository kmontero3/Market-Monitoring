import { Link } from 'react-router-dom';
import { BarChart2, LayoutDashboard, ChevronRight } from 'lucide-react';
import { SearchBar } from './SearchBar';

interface Crumb {
  label: string;
  to?: string;
}

interface Props {
  crumbs?: Crumb[];
}

export function NavBar({ crumbs }: Props) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-800 bg-slate-950/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-screen-2xl items-center justify-between gap-4 px-4 py-3 lg:px-6">
        {/* Logo + breadcrumb */}
        <div className="flex items-center gap-2 min-w-0">
          <Link
            to="/"
            className="flex items-center gap-1.5 text-slate-100 hover:text-blue-400 transition-colors shrink-0"
            aria-label="Dashboard home"
          >
            <BarChart2 className="h-5 w-5 text-blue-500" />
            <span className="font-bold text-sm hidden sm:block">Market Monitor</span>
          </Link>
          {crumbs && crumbs.length > 0 && (
            <nav aria-label="breadcrumb" className="flex items-center gap-1 min-w-0">
              {crumbs.map((c, i) => (
                <span key={i} className="flex items-center gap-1 min-w-0">
                  <ChevronRight className="h-3.5 w-3.5 shrink-0 text-slate-600" />
                  {c.to ? (
                    <Link
                      to={c.to}
                      className="text-xs text-slate-400 hover:text-slate-200 truncate transition-colors"
                    >
                      {c.label}
                    </Link>
                  ) : (
                    <span className="text-xs text-slate-300 font-medium truncate">{c.label}</span>
                  )}
                </span>
              ))}
            </nav>
          )}
        </div>

        {/* Nav links + Search */}
        <div className="flex items-center gap-3">
          <Link
            to="/"
            className="flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium text-slate-400 hover:bg-slate-800 hover:text-slate-200 transition-colors"
          >
            <LayoutDashboard className="h-3.5 w-3.5" />
            <span className="hidden sm:block">Dashboard</span>
          </Link>
          <SearchBar />
        </div>
      </div>
    </header>
  );
}
