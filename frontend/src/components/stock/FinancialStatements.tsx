import { useState } from 'react';
import type { FinancialStatements as FinancialStatementsData } from '../../types';
import { LoadingSpinner } from '../shared/LoadingSpinner';

interface RowDef {
  key: string;
  label: string;
  bold?: boolean;
  indent?: boolean;
  separator?: boolean;
  isPerShare?: boolean;
  isShares?: boolean;
}

type TabId = 'income' | 'balance' | 'cashflow';

const INCOME_ROWS: RowDef[] = [
  { key: 'revenue', label: 'Revenue', bold: true },
  { key: 'cost_of_revenue', label: 'Cost of Revenue', indent: true },
  { key: 'gross_profit', label: 'Gross Profit', bold: true, separator: true },
  { key: 'research_and_development', label: 'Research & Development', indent: true },
  { key: 'selling_general_admin', label: 'Selling, General & Admin', indent: true },
  { key: 'operating_income', label: 'Operating Income', bold: true, separator: true },
  { key: 'ebitda', label: 'EBITDA', bold: true },
  { key: 'interest_expense', label: 'Interest Expense', indent: true },
  { key: 'pretax_income', label: 'Pre-tax Income', separator: true },
  { key: 'income_tax', label: 'Income Tax', indent: true },
  { key: 'net_income', label: 'Net Income', bold: true, separator: true },
  { key: 'eps_diluted', label: 'EPS (Diluted)', isPerShare: true, bold: true },
  { key: 'eps_basic', label: 'EPS (Basic)', isPerShare: true },
  { key: 'shares_diluted', label: 'Diluted Shares', isShares: true },
];

const BALANCE_ROWS: RowDef[] = [
  { key: 'cash_and_equivalents', label: 'Cash & Equivalents', bold: true },
  { key: 'accounts_receivable', label: 'Accounts Receivable', indent: true },
  { key: 'inventory', label: 'Inventory', indent: true },
  { key: 'current_assets', label: 'Total Current Assets', bold: true, separator: true },
  { key: 'property_plant_equipment', label: 'Property, Plant & Equipment', indent: true },
  { key: 'goodwill', label: 'Goodwill', indent: true },
  { key: 'total_assets', label: 'Total Assets', bold: true, separator: true },
  { key: 'accounts_payable', label: 'Accounts Payable', indent: true },
  { key: 'current_liabilities', label: 'Total Current Liabilities', bold: true, separator: true },
  { key: 'long_term_debt', label: 'Long-term Debt', indent: true },
  { key: 'total_liabilities', label: 'Total Liabilities', bold: true, separator: true },
  { key: 'retained_earnings', label: 'Retained Earnings', indent: true },
  { key: 'shareholders_equity', label: "Shareholders' Equity", bold: true, separator: true },
];

const CASHFLOW_ROWS: RowDef[] = [
  { key: 'operating_cash_flow', label: 'Operating Cash Flow', bold: true },
  { key: 'depreciation_amortization', label: 'Depreciation & Amortization', indent: true },
  { key: 'stock_based_compensation', label: 'Stock-based Compensation', indent: true },
  { key: 'capital_expenditures', label: 'Capital Expenditures', indent: true },
  { key: 'free_cash_flow', label: 'Free Cash Flow', bold: true, separator: true },
  { key: 'investing_cash_flow', label: 'Investing Cash Flow', bold: true },
  { key: 'financing_cash_flow', label: 'Financing Cash Flow', bold: true },
  { key: 'net_change_in_cash', label: 'Net Change in Cash', bold: true, separator: true },
];

function fmtDollars(val: number | null | undefined): string {
  if (val == null) return '—';
  const sign = val < 0 ? '-' : '';
  const abs = Math.abs(val);
  if (abs >= 1e12) return `${sign}$${(abs / 1e12).toFixed(2)}T`;
  if (abs >= 1e9) return `${sign}$${(abs / 1e9).toFixed(2)}B`;
  if (abs >= 1e6) return `${sign}$${(abs / 1e6).toFixed(2)}M`;
  return `${sign}$${abs.toLocaleString()}`;
}

function fmtEPS(val: number | null | undefined): string {
  if (val == null) return '—';
  return `$${val.toFixed(2)}`;
}

function fmtShares(val: number | null | undefined): string {
  if (val == null) return '—';
  const abs = Math.abs(val);
  if (abs >= 1e9) return `${(abs / 1e9).toFixed(2)}B`;
  if (abs >= 1e6) return `${(abs / 1e6).toFixed(2)}M`;
  return abs.toLocaleString();
}

function fmtPeriod(dateStr: string): string {
  return `FY${dateStr.slice(0, 4)}`;
}

const COLOR_KEYS = new Set([
  'net_income', 'operating_income', 'gross_profit',
  'free_cash_flow', 'operating_cash_flow', 'ebitda',
]);

function StatementTable({
  rows,
  section,
  periods,
}: {
  rows: RowDef[];
  section: Record<string, Record<string, number | null>>;
  periods: string[];
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-slate-700">
            <th className="py-2 pr-4 text-left font-medium text-slate-400 w-56">
              Line Item
            </th>
            {periods.map((p) => (
              <th key={p} className="py-2 px-3 text-right font-medium text-slate-400 min-w-[104px]">
                {fmtPeriod(p)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const rowData = section[row.key] ?? {};
            const allNull = periods.every((p) => rowData[p] == null);
            if (allNull && !row.bold) return null;
            return (
              <tr
                key={row.key}
                className={[
                  row.separator ? 'border-t border-slate-700' : '',
                  row.bold ? 'bg-slate-800/40' : 'hover:bg-slate-800/20',
                  'transition-colors',
                ].join(' ')}
              >
                <td
                  className={[
                    'py-2 pr-4 text-left',
                    row.indent ? 'pl-5 text-slate-400 font-normal' : 'text-slate-300',
                    row.bold ? 'font-semibold text-slate-100' : '',
                  ].join(' ')}
                >
                  {row.label}
                </td>
                {periods.map((p) => {
                  const val = rowData[p];
                  const formatted = row.isPerShare
                    ? fmtEPS(val)
                    : row.isShares
                    ? fmtShares(val)
                    : fmtDollars(val);
                  const colorClass =
                    COLOR_KEYS.has(row.key) && val != null
                      ? val < 0
                        ? 'text-red-400'
                        : 'text-emerald-400'
                      : 'text-slate-300';
                  return (
                    <td
                      key={p}
                      className={[
                        'py-2 px-3 text-right tabular-nums',
                        row.bold ? 'font-semibold' : '',
                        val == null ? 'text-slate-600' : colorClass,
                      ].join(' ')}
                    >
                      {formatted}
                    </td>
                  );
                })}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

interface Props {
  data: FinancialStatementsData | undefined;
  isLoading: boolean;
  isError: boolean;
  bare?: boolean;
}

export function FinancialStatements({ data, isLoading, isError, bare }: Props) {
  const [activeTab, setActiveTab] = useState<TabId>('income');

  if (isLoading) return bare ? <div className="p-4"><LoadingSpinner /></div> : <LoadingSpinner />;
  if (isError || !data) {
    const msg = (
      <p className="text-red-400 text-sm">
        Financial statements unavailable. SEC EDGAR data may not exist for this ticker.
      </p>
    );
    return bare ? <div className="p-4">{msg}</div> : msg;
  }

  const tabs: { id: TabId; label: string }[] = [
    { id: 'income', label: 'Income Statement' },
    { id: 'balance', label: 'Balance Sheet' },
    { id: 'cashflow', label: 'Cash Flow' },
  ];

  const sectionMap = {
    income: data.income_statement as unknown as Record<string, Record<string, number | null>>,
    balance: data.balance_sheet as unknown as Record<string, Record<string, number | null>>,
    cashflow: data.cash_flow_statement as unknown as Record<string, Record<string, number | null>>,
  };
  const rowMap = { income: INCOME_ROWS, balance: BALANCE_ROWS, cashflow: CASHFLOW_ROWS };

  return (
    <div className={bare ? 'p-4' : 'rounded-lg bg-slate-900 border border-slate-700 p-4'}>
      <div className="mb-4">
        <h2 className="text-base font-semibold text-slate-100">Financial Statements</h2>
        <p className="text-xs text-slate-500 mt-0.5">
          {data.entity_name} · Annual · SEC EDGAR XBRL · USD
        </p>
      </div>

      <div className="flex gap-1 mb-4 border-b border-slate-700">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={[
              'px-3 py-1.5 text-sm font-medium transition-colors -mb-px',
              activeTab === tab.id
                ? 'text-blue-400 border-b-2 border-blue-400'
                : 'text-slate-400 hover:text-slate-200',
            ].join(' ')}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <StatementTable
        rows={rowMap[activeTab]}
        section={sectionMap[activeTab]}
        periods={data.periods}
      />

      <p className="mt-4 text-xs text-slate-600">
        Source: SEC EDGAR XBRL (CIK {data.metadata.cik}) · Fiscal year end: {data.metadata.fiscal_year_end || 'varies'}
      </p>
    </div>
  );
}
