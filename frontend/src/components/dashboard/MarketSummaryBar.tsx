import { useEffect, useRef, useState } from 'react';
import clsx from 'clsx';
import { TrendingUp, TrendingDown } from 'lucide-react';
import { useTickerBar } from '../../hooks/useMarket';
import type { TickerBarData } from '../../types';

// ── constants ─────────────────────────────────────────────────────────────────
const ROW_H = 48;              // px — matches h-12
const SHOW_MS = 12_000;        // hold time for indices / rates
const PAUSE_MS = 3_000;        // pause after last sector visible
const TRANSITION_MS = 700;     // vertical slide duration
const SECTOR_PX_PER_S = 40;   // horizontal scroll speed (px / sec)

type Phase = 'show' | 'pause' | 'out';

const GROUPS = ['INDICES', 'RATES', 'SECTORS'] as const;
type G = (typeof GROUPS)[number];

const BADGE_CLS: Record<G, string> = {
  INDICES: 'bg-blue-900/60 text-blue-300',
  RATES:   'bg-amber-900/60 text-amber-300',
  SECTORS: 'bg-purple-900/60 text-purple-300',
};

// ── helpers ───────────────────────────────────────────────────────────────────
function Pct({ v }: { v: number }) {
  return (
    <span className={clsx('flex items-center gap-0.5 text-xs font-medium tabular-nums shrink-0',
      v >= 0 ? 'text-green-400' : 'text-red-400')}>
      {v >= 0 ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
      {v >= 0 ? '+' : ''}{v.toFixed(2)}%
    </span>
  );
}

function IdxItem({ d }: { d: TickerBarData['indices'][number] }) {
  return (
    <span className="inline-flex items-center gap-2 px-5 border-r border-slate-700/50 last:border-0 shrink-0">
      <span className="text-[11px] text-slate-400 font-medium uppercase tracking-wide whitespace-nowrap">{d.label}</span>
      <span className="text-sm font-bold text-slate-100 tabular-nums whitespace-nowrap">
        {d.value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
      </span>
      <Pct v={d.change_pct} />
    </span>
  );
}

function RateItem({ d }: { d: TickerBarData['rates'][number] }) {
  return (
    <span className="inline-flex items-center gap-2 px-5 border-r border-slate-700/50 last:border-0 shrink-0">
      <span className="text-[11px] text-slate-400 font-medium uppercase tracking-wide whitespace-nowrap">{d.label}</span>
      <span className="text-sm font-bold text-slate-100 tabular-nums whitespace-nowrap">{d.value.toFixed(2)}%</span>
      <span className={clsx('text-xs font-medium tabular-nums whitespace-nowrap',
        d.change_bps >= 0 ? 'text-green-400' : 'text-red-400')}>
        {d.change_bps >= 0 ? '+' : ''}{d.change_bps.toFixed(1)} bps
      </span>
    </span>
  );
}

function SectorItem({ d }: { d: TickerBarData['sectors'][number] }) {
  return (
    <span className="inline-flex items-center gap-2 px-5 border-r border-slate-700/50 last:border-0 shrink-0">
      <span className="text-[11px] text-slate-400 font-medium whitespace-nowrap">{d.label}</span>
      <span className="text-[10px] font-mono text-slate-500 whitespace-nowrap">{d.ticker}</span>
      <Pct v={d.change_pct} />
    </span>
  );
}

// ── component ─────────────────────────────────────────────────────────────────
export function MarketSummaryBar() {
  const { data, isLoading, isError } = useTickerBar();

  const [group, setGroup]         = useState(0);          // 0=indices 1=rates 2=sectors
  const [phase, setPhase]         = useState<Phase>('show');
  const [vertOffset, setVert]     = useState(0);          // 0 or -ROW_H
  const [scrollX, setScrollX]     = useState(0);          // translateX for sectors (0 → negative)
  const [scrollDur, setScrollDur] = useState(0);          // ms for the translateX transition

  const containerRef   = useRef<HTMLDivElement>(null);    // the flex-1 visible area
  const sectorTrackRef = useRef<HTMLDivElement>(null);    // sectors inner flex row

  const nextGroup = (group + 1) % 3;

  // Reset horizontal scroll when group changes
  useEffect(() => {
    setScrollX(0);
    setScrollDur(0);
  }, [group]);

  useEffect(() => {
    if (!data) return;
    let timer: ReturnType<typeof setTimeout>;
    let raf: number;

    if (phase === 'show') {
      if (group === 2) {
        // Measure content vs container, then animate sectors scroll
        raf = requestAnimationFrame(() => {
          const cont  = containerRef.current;
          const track = sectorTrackRef.current;
          if (!cont || !track) return;

          const overflow = track.offsetWidth - cont.clientWidth;
          if (overflow > 0) {
            const dur = Math.round((overflow / SECTOR_PX_PER_S) * 1000);
            setScrollDur(dur);
            setScrollX(-overflow);
            // Advance to pause phase when scroll finishes
            timer = setTimeout(() => setPhase('pause'), dur);
          } else {
            // All sectors fit — hold then advance
            timer = setTimeout(() => setPhase('out'), SHOW_MS);
          }
        });
      } else {
        // Indices or rates: hold statically
        timer = setTimeout(() => setPhase('out'), SHOW_MS);
      }

    } else if (phase === 'pause') {
      timer = setTimeout(() => setPhase('out'), PAUSE_MS);

    } else if (phase === 'out') {
      // Trigger vertical slide-up
      setVert(-ROW_H);
      timer = setTimeout(() => {
        // Snap-reset (no animation): advance group, zero offset, restart
        setGroup((g) => (g + 1) % 3);
        setVert(0);
        setPhase('show');
      }, TRANSITION_MS);
    }

    return () => {
      clearTimeout(timer);
      if (raf !== undefined) cancelAnimationFrame(raf);
    };
  }, [phase, group, data]);

  // ── render ──────────────────────────────────────────────────────────────────
  if (isLoading) {
    return <div className="h-12 rounded-lg border border-slate-700 bg-slate-800 animate-pulse" />;
  }
  if (isError || !data) {
    return (
      <div className="flex h-12 items-center justify-center rounded-lg border border-red-900/40 bg-slate-800 text-xs text-red-400">
        Failed to load market data
      </div>
    );
  }

  const sliding = phase === 'out';
  const transitionCss = sliding ? `transform ${TRANSITION_MS}ms ease-in-out` : 'none';

  // Render items for a given group index (used for pre-render slot)
  function renderGroupStatic(g: number) {
    if (g === 0) return data!.indices.map((d, i) => <IdxItem key={i} d={d} />);
    if (g === 1) return data!.rates.map((d, i) => <RateItem key={i} d={d} />);
    return (
      <div style={{ display: 'flex', alignItems: 'center', flexShrink: 0, width: 'max-content' }}>
        {data!.sectors.map((d, i) => <SectorItem key={i} d={d} />)}
      </div>
    );
  }

  return (
    <div
      className="flex items-center overflow-hidden rounded-lg border border-slate-700 bg-slate-800 px-4"
      style={{ height: `${ROW_H}px` }}
    >
      {/* ── Badge column — slides vertically ── */}
      <div className="shrink-0 mr-3" style={{ height: `${ROW_H}px`, overflow: 'hidden' }}>
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            transform: `translateY(${vertOffset}px)`,
            transition: transitionCss,
          }}
        >
          <div style={{ height: `${ROW_H}px`, display: 'flex', alignItems: 'center' }}>
            <span className={clsx('rounded px-2 py-0.5 text-[10px] font-bold uppercase tracking-widest', BADGE_CLS[GROUPS[group]])}>
              {GROUPS[group]}
            </span>
          </div>
          <div style={{ height: `${ROW_H}px`, display: 'flex', alignItems: 'center' }}>
            <span className={clsx('rounded px-2 py-0.5 text-[10px] font-bold uppercase tracking-widest', BADGE_CLS[GROUPS[nextGroup]])}>
              {GROUPS[nextGroup]}
            </span>
          </div>
        </div>
      </div>

      {/* Divider */}
      <span className="shrink-0 mr-3 h-4 w-px bg-slate-700" />

      {/* ── Content area — slides vertically ── */}
      <div
        ref={containerRef}
        className="flex-1 min-w-0"
        style={{ height: `${ROW_H}px`, overflow: 'hidden' }}
      >
        <div
          style={{
            height: `${ROW_H * 2}px`,
            transform: `translateY(${vertOffset}px)`,
            transition: transitionCss,
          }}
        >
          {/* Slot 0 — current group */}
          <div style={{ height: `${ROW_H}px`, overflow: 'hidden', display: 'flex', alignItems: 'center' }}>
            {group === 0 && data.indices.map((d, i) => <IdxItem key={i} d={d} />)}
            {group === 1 && data.rates.map((d, i) => <RateItem key={i} d={d} />)}
            {group === 2 && (
              <div
                ref={sectorTrackRef}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  flexShrink: 0,
                  width: 'max-content',
                  transform: `translateX(${scrollX}px)`,
                  transition: scrollDur > 0 ? `transform ${scrollDur}ms linear` : 'none',
                  willChange: 'transform',
                }}
              >
                {data.sectors.map((d, i) => <SectorItem key={i} d={d} />)}
              </div>
            )}
          </div>

          {/* Slot 1 — next group (pre-rendered, enters from below during transition) */}
          <div style={{ height: `${ROW_H}px`, overflow: 'hidden', display: 'flex', alignItems: 'center' }}>
            {renderGroupStatic(nextGroup)}
          </div>
        </div>
      </div>
    </div>
  );
}
