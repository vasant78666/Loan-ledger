import {
  AlertCircle,
  CalendarClock,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Pencil,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import type { Loan, LoanMetrics } from '../types/loan';
import { formatINR, formatShortDate, getOrdinalDay } from '../utils/loanMath';
import { AmortizationTable } from './AmortizationTable';

interface LoanCardProps {
  loan: Loan;
  metrics: LoanMetrics;
  isExpanded: boolean;
  onToggleExpand: (loanId: string) => void;
  onMarkEmiPaid: (loanId: string) => void;
  onUndoLastEmi: (loanId: string) => void;
  onEdit: (loan: Loan) => void;
  onDelete: (loan: Loan) => void;
}

export function LoanCard({
  loan,
  metrics,
  isExpanded,
  onToggleExpand,
  onMarkEmiPaid,
  onUndoLastEmi,
  onEdit,
  onDelete,
}: LoanCardProps) {
  const { status } = metrics;
  const isPaidOff = status.kind === 'paid_off';
  const isOverdue = status.kind === 'overdue';
  const isDueSoon = status.kind === 'due_today' || status.kind === 'upcoming';

  // Full perimeter hairline border shift for attention states (never a thick left accent bar)
  const cardBorderClass = isOverdue
    ? 'border-red-300 dark:border-red-800/80'
    : isDueSoon
      ? 'border-amber-300 dark:border-amber-700/80'
      : 'border-slate-200 dark:border-slate-800';

  const statusTextClass = isOverdue
    ? 'text-red-700 dark:text-red-400'
    : isDueSoon
      ? 'text-amber-700 dark:text-amber-400'
      : isPaidOff
        ? 'text-emerald-700 dark:text-emerald-400'
        : 'text-slate-600 dark:text-slate-400';

  const StatusIcon = isOverdue
    ? AlertCircle
    : isDueSoon
      ? CalendarClock
      : isPaidOff
        ? CheckCircle2
        : CalendarClock;

  const progressBarColor = isPaidOff
    ? 'bg-emerald-600 dark:bg-emerald-400'
    : isOverdue
      ? 'bg-red-600 dark:bg-red-400'
      : 'bg-teal-700 dark:bg-teal-400';

  return (
    <article
      className={`bg-white dark:bg-slate-900 border ${cardBorderClass} rounded-xl p-5 lg:p-6 transition-colors duration-150`}
    >
      {/* Card Header */}
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <h3 className="text-lg font-semibold tracking-tight text-slate-900 dark:text-slate-50 truncate">
              {loan.name}
            </h3>
            <span
              className={`inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap ${statusTextClass}`}
            >
              <StatusIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              {status.label}
            </span>
          </div>

          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <span className="tabular-nums-mono">
              {formatINR(loan.principal)} principal
            </span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums-mono">{loan.annualRate.toFixed(2)}% ROI</span>
            <span aria-hidden="true">·</span>
            <span>{loan.tenureMonths} mo tenure</span>
            <span aria-hidden="true">·</span>
            <span>Due {getOrdinalDay(loan.dueDay)} monthly</span>
          </p>
        </div>

        {/* Edit / Delete Actions */}
        <div className="flex items-center gap-2 shrink-0 self-start">
          <button
            type="button"
            onClick={() => onEdit(loan)}
            className="inline-flex items-center justify-center gap-1.5 min-h-[38px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            aria-label={`Edit ${loan.name}`}
          >
            <Pencil className="w-3.5 h-3.5 shrink-0" />
            Edit
          </button>
          <button
            type="button"
            onClick={() => onDelete(loan)}
            className="inline-flex items-center justify-center gap-1.5 min-h-[38px] px-3 rounded-lg border border-red-200 dark:border-red-900/70 text-xs font-medium text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            aria-label={`Delete ${loan.name}`}
          >
            <Trash2 className="w-3.5 h-3.5 shrink-0" />
            Delete
          </button>
        </div>
      </div>

      {/* Key Metrics Row (no nested card borders) */}
      <div className="mt-5 grid grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-4">
        <div>
          <p className="text-xs text-slate-500 dark:text-slate-400">Monthly EMI</p>
          <p className="mt-1 text-base lg:text-lg font-semibold text-slate-900 dark:text-slate-50 tabular-nums-mono">
            {isPaidOff ? formatINR(0) : formatINR(metrics.monthlyEmi)}
          </p>
        </div>

        <div>
          <p className="text-xs text-slate-500 dark:text-slate-400">Remaining principal</p>
          <p className="mt-1 text-base lg:text-lg font-semibold text-slate-900 dark:text-slate-50 tabular-nums-mono">
            {formatINR(metrics.remainingPrincipal)}
          </p>
        </div>

        <div>
          <p className="text-xs text-slate-500 dark:text-slate-400">Remaining interest</p>
          <p className="mt-1 text-base lg:text-lg font-semibold text-slate-900 dark:text-slate-50 tabular-nums-mono">
            {formatINR(metrics.remainingInterest)}
          </p>
        </div>

        <div>
          <p className="text-xs text-slate-500 dark:text-slate-400">Remaining EMIs</p>
          <p className="mt-1 text-base lg:text-lg font-semibold text-slate-900 dark:text-slate-50 tabular-nums-mono">
            {metrics.remainingEmis}{' '}
            <span className="text-xs font-normal font-sans text-slate-500 dark:text-slate-400">
              of {loan.tenureMonths}
            </span>
          </p>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="mt-5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs mb-2">
          <span className="font-medium text-slate-700 dark:text-slate-300 tabular-nums-sans">
            {metrics.paidPercent.toFixed(1)}% principal paid off
          </span>
          <span className="text-slate-500 dark:text-slate-400 tabular-nums-mono">
            {formatINR(metrics.paidPrincipal)} paid
            <span className="mx-1.5 font-sans" aria-hidden="true">
              ·
            </span>
            {loan.paidEmis} EMIs done
          </span>
        </div>
        <div
          className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden"
          role="progressbar"
          aria-valuenow={Math.round(metrics.paidPercent)}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={`${loan.name} repayment progress`}
        >
          <div
            className={`h-full rounded-full transition-all duration-300 ease-out ${progressBarColor}`}
            style={{ width: `${metrics.paidPercent}%` }}
          />
        </div>
      </div>

      {/* Action Footer */}
      <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800/80 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          {!isPaidOff ? (
            <button
              type="button"
              onClick={() => onMarkEmiPaid(loan.id)}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 min-h-[40px] rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-slate-950 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Check className="w-3.5 h-3.5 shrink-0" />
              Mark EMI paid
            </button>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400 min-h-[40px]">
              <CheckCircle2 className="w-4 h-4" />
              Loan fully repaid
            </span>
          )}

          {loan.paidEmis > 0 && (
            <button
              type="button"
              onClick={() => onUndoLastEmi(loan.id)}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 min-h-[40px] rounded-lg text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              title="Revert the most recently marked EMI payment"
            >
              <RotateCcw className="w-3.5 h-3.5 shrink-0" />
              Undo last
            </button>
          )}

          {!isPaidOff && (
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Next due: <span className="font-medium text-slate-700 dark:text-slate-300">{formatShortDate(loan.nextDueDate)}</span>
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() => onToggleExpand(loan.id)}
          aria-expanded={isExpanded}
          className="inline-flex items-center justify-center sm:justify-end gap-1.5 px-3 py-2 min-h-[40px] rounded-lg text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {isExpanded ? 'Hide schedule' : 'Amortization schedule'}
          {isExpanded ? (
            <ChevronUp className="w-4 h-4 shrink-0" />
          ) : (
            <ChevronDown className="w-4 h-4 shrink-0" />
          )}
        </button>
      </div>

      {/* Expandable Amortization Schedule */}
      {isExpanded && (
        <AmortizationTable schedule={metrics.schedule} loanName={loan.name} />
      )}
    </article>
  );
}
