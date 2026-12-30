import { useEffect } from 'react';
import { AlertTriangle, X } from 'lucide-react';
import type { Loan } from '../types/loan';
import { formatINR } from '../utils/loanMath';

interface DeleteLoanDialogProps {
  loan: Loan | null;
  onCancel: () => void;
  onConfirm: (loanId: string) => void;
}

export function DeleteLoanDialog({ loan, onCancel, onConfirm }: DeleteLoanDialogProps) {
  useEffect(() => {
    if (!loan) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [loan, onCancel]);

  if (!loan) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-dialog-title"
      onClick={onCancel}
    >
      <div
        className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xl p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start gap-3">
          <AlertTriangle
            className="w-5 h-5 text-red-600 dark:text-red-400 shrink-0 mt-0.5"
            aria-hidden="true"
          />
          <div className="min-w-0 flex-1">
            <h2
              id="delete-dialog-title"
              className="text-base font-semibold text-slate-900 dark:text-slate-50"
            >
              Delete "{loan.name}"?
            </h2>
            <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
              This removes the{' '}
              <span className="tabular-nums-mono font-medium text-slate-800 dark:text-slate-200">
                {formatINR(loan.principal)}
              </span>{' '}
              loan and its payment history from this device. Export a JSON backup first if you want
              to keep a copy.
            </p>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="p-1.5 -m-1 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            aria-label="Close dialog"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 min-h-[40px] rounded-lg text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => onConfirm(loan.id)}
            className="px-4 py-2 min-h-[40px] rounded-lg bg-red-600 hover:bg-red-700 dark:bg-red-500 dark:hover:bg-red-400 text-white dark:text-slate-950 text-sm font-semibold transition-colors cursor-pointer"
          >
            Delete loan
          </button>
        </div>
      </div>
    </div>
  );
}

interface ImportBackupDialogProps {
  pendingImport: { loans: Loan[]; skipped: number; filename: string } | null;
  existingCount: number;
  onCancel: () => void;
  onReplace: () => void;
  onMerge: () => void;
}

export function ImportBackupDialog({
  pendingImport,
  existingCount,
  onCancel,
  onReplace,
  onMerge,
}: ImportBackupDialogProps) {
  useEffect(() => {
    if (!pendingImport) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [pendingImport, onCancel]);

  if (!pendingImport) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="import-dialog-title"
      onClick={onCancel}
    >
      <div
        className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xl p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2
              id="import-dialog-title"
              className="text-base font-semibold text-slate-900 dark:text-slate-50"
            >
              Restore loans from backup
            </h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 break-all">
              {pendingImport.filename}
            </p>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="p-1.5 -m-1 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            aria-label="Close dialog"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="mt-4 text-sm text-slate-700 dark:text-slate-300">
          Found{' '}
          <strong className="font-semibold tabular-nums-mono">
            {pendingImport.loans.length}
          </strong>{' '}
          valid {pendingImport.loans.length === 1 ? 'loan' : 'loans'}
          {pendingImport.skipped > 0
            ? ` (${pendingImport.skipped} invalid ${pendingImport.skipped === 1 ? 'entry' : 'entries'} skipped)`
            : ''}
          .
          {existingCount > 0
            ? ` You currently have ${existingCount} saved ${existingCount === 1 ? 'loan' : 'loans'} on this device.`
            : ''}
        </p>

        <div className="mt-6 flex flex-col sm:flex-row sm:items-center sm:justify-end gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 min-h-[40px] rounded-lg text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            Cancel
          </button>
          {existingCount > 0 && (
            <button
              type="button"
              onClick={onMerge}
              className="px-4 py-2 min-h-[40px] rounded-lg border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 text-sm font-medium transition-colors cursor-pointer"
            >
              Merge with existing
            </button>
          )}
          <button
            type="button"
            onClick={onReplace}
            className="px-4 py-2 min-h-[40px] rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-slate-950 text-sm font-semibold transition-colors cursor-pointer"
          >
            {existingCount > 0 ? 'Replace existing' : 'Import loans'}
          </button>
        </div>
      </div>
    </div>
  );
}

interface ClearAllLoansDialogProps {
  isOpen: boolean;
  count: number;
  onCancel: () => void;
  onConfirm: () => void;
}

export function ClearAllLoansDialog({
  isOpen,
  count,
  onCancel,
  onConfirm,
}: ClearAllLoansDialogProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onCancel]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="clear-all-dialog-title"
      onClick={onCancel}
    >
      <div
        className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xl p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start gap-3">
          <AlertTriangle
            className="w-5 h-5 text-red-600 dark:text-red-400 shrink-0 mt-0.5"
            aria-hidden="true"
          />
          <div className="min-w-0 flex-1">
            <h2
              id="clear-all-dialog-title"
              className="text-base font-semibold text-slate-900 dark:text-slate-50"
            >
              Remove all {count} {count === 1 ? 'loan' : 'loans'}?
            </h2>
            <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
              This clears every saved loan from this device so you can start fresh. You can undo
              immediately afterward or restore from a JSON backup anytime.
            </p>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="p-1.5 -m-1 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            aria-label="Close dialog"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 min-h-[40px] rounded-lg text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="px-4 py-2 min-h-[40px] rounded-lg bg-red-600 hover:bg-red-700 dark:bg-red-500 dark:hover:bg-red-400 text-white dark:text-slate-950 text-sm font-semibold transition-colors cursor-pointer"
          >
            Remove all loans
          </button>
        </div>
      </div>
    </div>
  );
}
