import { MarketSummaryBar } from '../components/dashboard/MarketSummaryBar';
import { SectorTable } from '../components/dashboard/SectorTable';
import { YieldChart } from '../components/dashboard/YieldChart';
import { YieldSpreadChart } from '../components/dashboard/YieldSpreadChart';
import { PCECard } from '../components/dashboard/PCECard';
import { NavBar } from '../components/shared/NavBar';

export function DashboardPage() {
  return (
    <div className="min-h-screen bg-slate-950">
      <NavBar crumbs={[{ label: 'Dashboard' }]} />

      <main className="mx-auto max-w-screen-2xl px-4 py-5 lg:px-6">
        {/* Market summary bar */}
        <div className="mb-4">
          <MarketSummaryBar />
        </div>

        {/* Main grid */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          {/* Left: Sector table */}
          <div className="lg:col-span-2">
            <SectorTable />
          </div>

          {/* Right: PCE */}
          <div className="flex flex-col gap-4">
            <PCECard />
          </div>

          {/* Yield charts */}
          <div className="lg:col-span-2">
            <YieldChart />
          </div>
          <div className="lg:col-span-1">
            <YieldSpreadChart />
          </div>
        </div>
      </main>
    </div>
  );
}
