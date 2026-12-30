import type { PortfolioSummary } from '../types/loan';
import { formatINR } from '../utils/loanMath';

interface SummaryCardsProps {
  summary: PortfolioSummary;
}

export function SummaryCards({ summary }: SummaryCardsProps) {
  const activeSubtitle =
    summary.activeLoansCount === 0
      ? 'No active balances remaining'
      : `Across ${summary.activeLoansCount} active ${summary.activeLoansCount === 1 ? 'loan' : 'loans'}${
          summary.weightedAvgRate > 0 ? ` · ${summary.weightedAvgRate.toFixed(2)}% avg ROI` : ''
        }`;

  const attentionParts: string[] = [];
  if (summary.overdueCount > 0) {
    attentionParts.push(`${summary.overdueCount} overdue`);
  }
  if (summary.upcomingCount > 0) {
    attentionParts.push(`${summary.upcomingCount} due soon`);
  }
  const emiSubtitle =
    attentionParts.length > 0
      ? attentionParts.join(' · ')
      : summary.activeLoansCount > 0
        ? 'All upcoming EMIs on schedule'
        : 'Monthly outflow cleared';

  return (
    <section
      id="overview"
      aria-label="Portfolio summary"
      className="grid grid-cols-1 md:grid-cols-3 gap-4 lg:gap-5 scroll-mt-24"
    >
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 lg:p-6">
        <p className="text-sm font-medium text-slate-600 dark:text-slate-400">
          Total remaining principal
        </p>
        <p className="mt-2.5 text-2xl lg:text-3xl font-semibold tracking-tight text-slate-900 dark:text-slate-50 tabular-nums-mono">
          {formatINR(summary.totalRemainingPrincipal)}
        </p>
        <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
          <span className="truncate">{activeSubtitle}</span>
          <span className="tabular-nums-mono font-medium text-teal-700 dark:text-teal-400 shrink-0">
            {summary.overallPaidPercent.toFixed(1)}% paid
          </span>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 lg:p-6">
        <p className="text-sm font-medium text-slate-600 dark:text-slate-400">
          Total monthly EMI
        </p>
        <p className="mt-2.5 text-2xl lg:text-3xl font-semibold tracking-tight text-slate-900 dark:text-slate-50 tabular-nums-mono">
          {formatINR(summary.totalMonthlyEmi)}
        </p>
        <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-3 text-xs">
          <span
            className={
              summary.overdueCount > 0
                ? 'font-medium text-red-600 dark:text-red-400 truncate'
                : summary.upcomingCount > 0
                  ? 'font-medium text-amber-700 dark:text-amber-400 truncate'
                  : 'text-slate-500 dark:text-slate-400 truncate'
            }
          >
            {emiSubtitle}
          </span>
          {summary.paidOffLoansCount > 0 && (
            <span className="text-slate-500 dark:text-slate-400 shrink-0">
              {summary.paidOffLoansCount} paid off
            </span>
          )}
        </div>
      </div>

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 lg:p-6">
        <p className="text-sm font-medium text-slate-600 dark:text-slate-400">
          Total remaining interest
        </p>
        <p className="mt-2.5 text-2xl lg:text-3xl font-semibold tracking-tight text-slate-900 dark:text-slate-50 tabular-nums-mono">
          {formatINR(summary.totalRemainingInterest)}
        </p>
        <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
          <span className="truncate">
            of {formatINR(summary.totalInterest)} total lifetime interest
          </span>
        </div>
      </div>
    </section>
  );
}
