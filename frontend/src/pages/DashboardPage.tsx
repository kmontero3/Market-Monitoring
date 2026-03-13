import { MarketSummaryBar } from '../components/dashboard/MarketSummaryBar';
import { SectorTable } from '../components/dashboard/SectorTable';
import { YieldChart } from '../components/dashboard/YieldChart';
import { YieldSpreadChart } from '../components/dashboard/YieldSpreadChart';
import { PCECard } from '../components/dashboard/PCECard';
import { SearchBar } from '../components/shared/SearchBar';
import { BarChart2 } from 'lucide-react';

export function DashboardPage() {
  return (
    <div className="min-h-screen bg-slate-950 p-4 lg:p-6">
      {/* Header */}
      <header className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <BarChart2 className="h-6 w-6 text-blue-500" />
          <h1 className="text-lg font-bold text-slate-100">Market Monitor</h1>
          <span className="text-xs text-slate-500">/ Dashboard</span>
        </div>
        <SearchBar />
      </header>

      {/* Market summary bar */}
      <div className="mb-4">
        <MarketSummaryBar />
      </div>

      {/* Main grid */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* Left: Sector table (spans 2 cols on large) */}
        <div className="lg:col-span-2">
          <SectorTable />
        </div>

        {/* Right: Economic panel */}
        <div className="flex flex-col gap-4">
          <PCECard />
        </div>

        {/* Yield charts (full width) */}
        <div className="lg:col-span-2">
          <YieldChart />
        </div>
        <div className="lg:col-span-1">
          <YieldSpreadChart />
        </div>
      </div>
    </div>
  );
}
