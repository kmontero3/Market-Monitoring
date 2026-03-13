import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, X } from 'lucide-react';
import { stockApi } from '../../services/api';
import type { SearchResult } from '../../types';

export function SearchBar() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const q = e.target.value;
    setQuery(q);

    if (debounceRef.current) clearTimeout(debounceRef.current);

    if (q.trim().length < 1) {
      setResults([]);
      setOpen(false);
      return;
    }

    debounceRef.current = setTimeout(async () => {
      setLoading(true);
      try {
        const data = await stockApi.search(q.trim());
        setResults(data);
        setOpen(true);
      } catch {
        setResults([]);
      } finally {
        setLoading(false);
      }
    }, 300);
  }

  function select(result: SearchResult) {
    setQuery('');
    setResults([]);
    setOpen(false);
    navigate(`/stock/${result.ticker}`);
  }

  function clear() {
    setQuery('');
    setResults([]);
    setOpen(false);
  }

  return (
    <div ref={wrapperRef} className="relative w-72">
      <div className="flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 focus-within:border-blue-500 focus-within:ring-1 focus-within:ring-blue-500">
        <Search className="h-4 w-4 shrink-0 text-slate-400" />
        <input
          type="text"
          value={query}
          onChange={handleChange}
          onFocus={() => results.length > 0 && setOpen(true)}
          placeholder="Search ticker or company…"
          className="flex-1 bg-transparent text-sm text-slate-100 placeholder-slate-500 outline-none"
        />
        {query && (
          <button onClick={clear}>
            <X className="h-4 w-4 text-slate-500 hover:text-slate-300" />
          </button>
        )}
        {loading && (
          <div className="h-3 w-3 animate-spin rounded-full border border-slate-600 border-t-blue-400" />
        )}
      </div>

      {open && results.length > 0 && (
        <ul className="absolute left-0 right-0 top-full z-50 mt-1 max-h-72 overflow-y-auto rounded-lg border border-slate-700 bg-slate-800 shadow-xl">
          {results.map((r) => (
            <li key={r.ticker}>
              <button
                onClick={() => select(r)}
                className="flex w-full items-center gap-3 px-3 py-2 text-left hover:bg-slate-700"
              >
                <span className="w-16 shrink-0 rounded bg-slate-700 px-1.5 py-0.5 text-center text-xs font-bold text-blue-400">
                  {r.ticker}
                </span>
                <span className="flex-1 truncate text-sm text-slate-200">{r.name}</span>
                <span className="text-xs text-slate-500">{r.exchange}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
