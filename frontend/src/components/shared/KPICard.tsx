import clsx from 'clsx';

interface Props {
  label: string;
  value: React.ReactNode;
  sub?: React.ReactNode;
  accent?: 'green' | 'red' | 'blue' | 'amber' | 'default';
  className?: string;
}

export function KPICard({ label, value, sub, accent = 'default', className }: Props) {
  const accentColor = {
    green: 'text-green-400',
    red: 'text-red-400',
    blue: 'text-blue-400',
    amber: 'text-amber-400',
    default: 'text-slate-100',
  }[accent];

  return (
    <div
      className={clsx(
        'rounded-lg border border-slate-700 bg-slate-800 px-4 py-3',
        className,
      )}
    >
      <p className="text-xs font-medium uppercase tracking-wider text-slate-400">{label}</p>
      <p className={clsx('mt-1 text-2xl font-semibold tabular-nums', accentColor)}>{value}</p>
      {sub && <p className="mt-0.5 text-xs text-slate-500">{sub}</p>}
    </div>
  );
}
