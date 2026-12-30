import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { Loan, LoanMetrics } from '../types/loan';
import type { ThemeMode } from '../utils/storage';
import { formatINR, formatINRCompact } from '../utils/loanMath';

interface PrincipalChartProps {
  loans: Loan[];
  metricsMap: Record<string, LoanMetrics>;
  theme: ThemeMode;
}

interface ChartDatum {
  id: string;
  label: string;
  fullName: string;
  paidPrincipal: number;
  remainingPrincipal: number;
  totalPrincipal: number;
  paidPercent: number;
  annualRate: number;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{
    payload: ChartDatum;
  }>;
}

function ChartTooltip({ active, payload }: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const item = payload[0].payload;

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-3 shadow-lg text-xs min-w-[210px]">
      <div className="font-semibold text-slate-900 dark:text-slate-50 mb-1.5">
        {item.fullName}
      </div>
      <div className="text-[11px] text-slate-500 dark:text-slate-400 mb-2">
        {item.annualRate.toFixed(2)}% ROI · {item.paidPercent.toFixed(1)}% paid off
      </div>
      <div className="space-y-1.5 pt-2 border-t border-slate-100 dark:border-slate-800">
        <div className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
            <span className="inline-block w-2.5 h-2.5 rounded-xs bg-teal-600 dark:bg-teal-400" />
            Paid principal
          </span>
          <span className="tabular-nums-mono font-medium text-slate-900 dark:text-slate-50">
            {formatINR(item.paidPrincipal)}
          </span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
            <span className="inline-block w-2.5 h-2.5 rounded-xs bg-slate-400 dark:bg-slate-500" />
            Remaining
          </span>
          <span className="tabular-nums-mono font-medium text-slate-900 dark:text-slate-50">
            {formatINR(item.remainingPrincipal)}
          </span>
        </div>
        <div className="flex items-center justify-between gap-4 pt-1.5 border-t border-slate-100 dark:border-slate-800">
          <span className="text-slate-500 dark:text-slate-400">Original principal</span>
          <span className="tabular-nums-mono font-semibold text-slate-900 dark:text-slate-100">
            {formatINR(item.totalPrincipal)}
          </span>
        </div>
      </div>
    </div>
  );
}

function truncateLabel(name: string, maxLen = 22): string {
  if (name.length <= maxLen) return name;
  return `${name.slice(0, maxLen - 1)}…`;
}

export function PrincipalChart({ loans, metricsMap, theme }: PrincipalChartProps) {
  const [layoutMode, setLayoutMode] = useState<'stacked' | 'grouped'>('stacked');

  const data = useMemo<ChartDatum[]>(() => {
    return loans
      .map((loan) => {
        const m = metricsMap[loan.id];
        if (!m) return null;
        return {
          id: loan.id,
          label: truncateLabel(loan.name, 22),
          fullName: loan.name,
          paidPrincipal: Math.round(m.paidPrincipal),
          remainingPrincipal: Math.round(m.remainingPrincipal),
          totalPrincipal: Math.round(loan.principal),
          paidPercent: m.paidPercent,
          annualRate: loan.annualRate,
        };
      })
      .filter((item): item is ChartDatum => item !== null)
      .sort((a, b) => b.totalPrincipal - a.totalPrincipal);
  }, [loans, metricsMap]);

  const totals = useMemo(() => {
    return data.reduce(
      (acc, d) => {
        acc.paid += d.paidPrincipal;
        acc.remaining += d.remainingPrincipal;
        return acc;
      },
      { paid: 0, remaining: 0 }
    );
  }, [data]);

  const isDark = theme === 'dark';
  const gridColor = isDark ? '#1E293B' : '#E2E8F0';
  const axisTextColor = isDark ? '#CBD5E1' : '#334155';
  const xTickColor = isDark ? '#94A3B8' : '#64748B';
  const paidBarColor = isDark ? '#2DD4BF' : '#0F766E';
  const remainingBarColor = isDark ? '#64748B' : '#94A3B8';
  const cursorFill = isDark ? 'rgba(30, 41, 59, 0.45)' : 'rgba(241, 245, 249, 0.85)';

  // Scale height by loan count so rows never crowd or overlap on any screen size
  const rowHeight = layoutMode === 'grouped' ? 68 : 54;
  const chartHeight = Math.max(220, data.length * rowHeight + 52);

  // Dynamically fit Y-axis width to the longest visible label (bounded for mobile)
  const yAxisWidth = useMemo(() => {
    const maxChars = data.reduce((max, item) => Math.max(max, item.label.length), 8);
    return Math.min(168, Math.max(108, maxChars * 7.2 + 16));
  }, [data]);

  return (
    <section
      id="breakdown"
      aria-label="Principal repayment chart"
      className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 lg:p-6 scroll-mt-24"
    >
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-5">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
            Paid vs. remaining principal
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            <span className="tabular-nums-mono font-medium text-teal-700 dark:text-teal-400">
              {formatINR(totals.paid)}
            </span>{' '}
            repaid
            <span className="mx-1.5" aria-hidden="true">
              ·
            </span>
            <span className="tabular-nums-mono font-medium text-slate-700 dark:text-slate-300">
              {formatINR(totals.remaining)}
            </span>{' '}
            remaining across {data.length} {data.length === 1 ? 'loan' : 'loans'}
          </p>
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-4">
          <div className="flex items-center gap-3 text-xs text-slate-600 dark:text-slate-400">
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <span
                className="inline-block w-2.5 h-2.5 rounded-xs"
                style={{ backgroundColor: paidBarColor }}
                aria-hidden="true"
              />
              Paid
            </span>
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <span
                className="inline-block w-2.5 h-2.5 rounded-xs"
                style={{ backgroundColor: remainingBarColor }}
                aria-hidden="true"
              />
              Remaining
            </span>
          </div>

          <div
            role="group"
            aria-label="Chart layout"
            className="inline-flex items-center p-0.5 rounded-lg bg-slate-100 dark:bg-slate-800"
          >
            <button
              type="button"
              onClick={() => setLayoutMode('stacked')}
              className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                layoutMode === 'stacked'
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-50 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              Stacked
            </button>
            <button
              type="button"
              onClick={() => setLayoutMode('grouped')}
              className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                layoutMode === 'grouped'
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-50 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              Grouped
            </button>
          </div>
        </div>
      </div>

      {data.length === 0 ? (
        <div className="h-[220px] flex items-center justify-center border border-dashed border-slate-200 dark:border-slate-700 rounded-lg text-sm text-slate-500 dark:text-slate-400">
          Add a loan to compare paid and remaining principal.
        </div>
      ) : (
        <div className="w-full" style={{ height: `${chartHeight}px` }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={data}
              layout="vertical"
              margin={{ top: 4, right: 20, left: 4, bottom: 8 }}
              barCategoryGap={layoutMode === 'stacked' ? '30%' : '22%'}
              barGap={layoutMode === 'grouped' ? 4 : 0}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                horizontal={false}
                stroke={gridColor}
              />
              <XAxis
                type="number"
                tickFormatter={formatINRCompact}
                tick={{ fill: xTickColor, fontSize: 11 }}
                axisLine={{ stroke: gridColor }}
                tickLine={false}
                minTickGap={36}
              />
              <YAxis
                type="category"
                dataKey="label"
                width={yAxisWidth}
                tick={{ fill: axisTextColor, fontSize: 12 }}
                axisLine={{ stroke: gridColor }}
                tickLine={false}
                interval={0}
              />
              <Tooltip
                cursor={{ fill: cursorFill }}
                content={<ChartTooltip />}
              />
              <Bar
                dataKey="paidPrincipal"
                name="Paid principal"
                stackId={layoutMode === 'stacked' ? 'principal' : undefined}
                fill={paidBarColor}
                radius={layoutMode === 'stacked' ? [4, 0, 0, 4] : [0, 4, 4, 0]}
                maxBarSize={layoutMode === 'stacked' ? 28 : 18}
              />
              <Bar
                dataKey="remainingPrincipal"
                name="Remaining principal"
                stackId={layoutMode === 'stacked' ? 'principal' : undefined}
                fill={remainingBarColor}
                radius={[0, 4, 4, 0]}
                maxBarSize={layoutMode === 'stacked' ? 28 : 18}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </section>
  );
}
