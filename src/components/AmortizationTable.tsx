import { useMemo, useState } from 'react';
import type { AmortizationRow } from '../types/loan';
import { formatINR, formatShortDate } from '../utils/loanMath';

interface AmortizationTableProps {
  schedule: AmortizationRow[];
  loanName: string;
}

type ScheduleFilter = 'all' | 'remaining' | 'paid';

export function AmortizationTable({ schedule, loanName }: AmortizationTableProps) {
  const [filter, setFilter] = useState<ScheduleFilter>('all');

  const counts = useMemo(() => {
    let paid = 0;
    for (const row of schedule) {
      if (row.isPaid) paid += 1;
    }
    return {
      all: schedule.length,
      paid,
      remaining: schedule.length - paid,
    };
  }, [schedule]);

  const rows = useMemo(() => {
    if (filter === 'paid') return schedule.filter((r) => r.isPaid);
    if (filter === 'remaining') return schedule.filter((r) => !r.isPaid);
    return schedule;
  }, [schedule, filter]);

  const firstUnpaidMonth = useMemo(() => {
    const next = schedule.find((r) => !r.isPaid);
    return next ? next.month : null;
  }, [schedule]);

  return (
    <div className="pt-4 mt-4 border-t border-slate-200 dark:border-slate-800">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-3">
        <div>
          <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Amortization schedule
          </h4>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Month-by-month reducing balance breakdown for {loanName}
          </p>
        </div>

        <div
          role="group"
          aria-label="Filter schedule months"
          className="inline-flex items-center p-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 self-start sm:self-auto"
        >
          {(
            [
              { id: 'all', label: `All (${counts.all})` },
              { id: 'remaining', label: `Remaining (${counts.remaining})` },
              { id: 'paid', label: `Paid (${counts.paid})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                filter === tab.id
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-50 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {rows.length === 0 ? (
        <p className="py-6 text-center text-xs text-slate-500 dark:text-slate-400">
          {filter === 'paid'
            ? 'No EMIs marked as paid yet.'
            : 'All scheduled EMIs for this loan have been paid.'}
        </p>
      ) : (
        <div className="overflow-x-auto max-h-[340px] overflow-y-auto border-t border-b border-slate-200 dark:border-slate-800">
          <table className="w-full text-xs text-left border-collapse min-w-[600px]">
            <thead className="sticky top-0 z-10 bg-slate-50 dark:bg-slate-800/95 text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700">
              <tr>
                <th className="py-2.5 px-3 font-medium whitespace-nowrap">Month</th>
                <th className="py-2.5 px-3 font-medium whitespace-nowrap">Due Date</th>
                <th className="py-2.5 px-3 font-medium text-right whitespace-nowrap">EMI</th>
                <th className="py-2.5 px-3 font-medium text-right whitespace-nowrap">Principal</th>
                <th className="py-2.5 px-3 font-medium text-right whitespace-nowrap">Interest</th>
                <th className="py-2.5 px-3 font-medium text-right whitespace-nowrap">Balance</th>
                <th className="py-2.5 px-3 font-medium text-right whitespace-nowrap">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {rows.map((row) => {
                const isNext = row.month === firstUnpaidMonth;
                return (
                  <tr
                    key={row.month}
                    className={
                      isNext
                        ? 'bg-teal-50/70 dark:bg-teal-950/35 hover:bg-teal-50 dark:hover:bg-teal-950/50'
                        : row.isPaid
                          ? 'text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/40'
                          : 'text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/40'
                    }
                  >
                    <td className="py-2 px-3 tabular-nums-mono font-medium whitespace-nowrap">
                      #{row.month}
                    </td>
                    <td className="py-2 px-3 whitespace-nowrap">
                      {formatShortDate(row.dueDate)}
                    </td>
                    <td className="py-2 px-3 text-right tabular-nums-mono whitespace-nowrap">
                      {formatINR(row.emi)}
                    </td>
                    <td className="py-2 px-3 text-right tabular-nums-mono text-teal-700 dark:text-teal-400 whitespace-nowrap">
                      {formatINR(row.principal)}
                    </td>
                    <td className="py-2 px-3 text-right tabular-nums-mono text-slate-600 dark:text-slate-300 whitespace-nowrap">
                      {formatINR(row.interest)}
                    </td>
                    <td className="py-2 px-3 text-right tabular-nums-mono font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap">
                      {formatINR(row.closingBalance)}
                    </td>
                    <td className="py-2 px-3 text-right whitespace-nowrap">
                      {row.isPaid ? (
                        <span className="text-emerald-700 dark:text-emerald-400 font-medium">
                          Paid
                        </span>
                      ) : isNext ? (
                        <span className="text-teal-700 dark:text-teal-300 font-semibold">
                          Next due
                        </span>
                      ) : (
                        <span className="text-slate-400 dark:text-slate-500">
                          Upcoming
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
