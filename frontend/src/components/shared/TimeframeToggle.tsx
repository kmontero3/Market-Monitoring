import clsx from 'clsx';

interface Props {
  options: string[];
  value: string;
  onChange: (v: string) => void;
  labels?: Record<string, string>;
}

export function TimeframeToggle({ options, value, onChange, labels }: Props) {
  return (
    <div className="flex gap-1 rounded-md border border-slate-700 bg-slate-900 p-0.5">
      {options.map((opt) => (
        <button
          key={opt}
          onClick={() => onChange(opt)}
          className={clsx(
            'rounded px-2.5 py-1 text-xs font-medium transition-colors',
            value === opt
              ? 'bg-blue-600 text-white'
              : 'text-slate-400 hover:bg-slate-700 hover:text-slate-200',
          )}
        >
          {labels?.[opt] ?? opt.toUpperCase()}
        </button>
      ))}
    </div>
  );
}
