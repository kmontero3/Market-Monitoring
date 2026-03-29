import type { NewsItem } from '../../types';
import { CardSkeleton } from '../shared/LoadingSpinner';
import { ExternalLink } from 'lucide-react';

interface Props {
  data?: NewsItem[];
  isLoading: boolean;
  isError: boolean;
  bare?: boolean;
}

function timeAgo(unixSec: number) {
  const diff = Math.floor(Date.now() / 1000) - unixSec;
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return `${Math.floor(diff / 86400)}d ago`;
}

export function NewsFeed({ data, isLoading, isError, bare }: Props) {
  const body = (
    <>
      {isLoading && <div className="p-4"><CardSkeleton rows={5} /></div>}
      {isError && <p className="p-4 text-sm text-red-400">Failed to load news</p>}
      {data && data.length === 0 && (
        <p className="p-4 text-sm text-slate-500">No recent news found</p>
      )}

      {data && data.length > 0 && (
        <ul className="divide-y divide-slate-700/30">
          {data.map((item, i) => (
            <li key={i} className="px-4 py-3">
              <a
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                className="group block hover:bg-transparent"
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="flex-1 text-sm font-medium leading-snug text-slate-200 group-hover:text-blue-400 transition-colors">
                    {item.headline}
                  </p>
                  <ExternalLink className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-600 group-hover:text-blue-400" />
                </div>
                <div className="mt-1 flex items-center gap-2 text-xs text-slate-500">
                  <span>{item.source}</span>
                  <span>·</span>
                  <span>{timeAgo(item.datetime)}</span>
                </div>
                {item.summary && (
                  <p className="mt-1 line-clamp-2 text-xs text-slate-400">{item.summary}</p>
                )}
              </a>
            </li>
          ))}
        </ul>
      )}
    </>
  );

  if (bare) return <div>{body}</div>;

  return (
    <div className="rounded-lg border border-slate-700 bg-slate-800">
      <div className="border-b border-slate-700 px-4 py-3">
        <h2 className="text-sm font-semibold text-slate-200">News</h2>
      </div>
      {body}
    </div>
  );
}
