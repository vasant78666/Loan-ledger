import { type FormEvent, useEffect, useMemo, useState } from 'react';
import { Trash2, X } from 'lucide-react';
import type { Loan, LoanFormValues } from '../types/loan';
import {
  computeMonthlyEmi,
  formatINR,
  getDefaultNextDueDate,
} from '../utils/loanMath';

interface LoanFormModalProps {
  isOpen: boolean;
  editingLoan: Loan | null;
  onClose: () => void;
  onSave: (values: LoanFormValues, existingId: string | null) => void;
  onDelete?: (loan: Loan) => void;
}

interface FieldErrors {
  name?: string;
  principal?: string;
  annualRate?: string;
  tenureMonths?: string;
  paidEmis?: string;
  dueDay?: string;
  nextDueDate?: string;
}

export function LoanFormModal({
  isOpen,
  editingLoan,
  onClose,
  onSave,
  onDelete,
}: LoanFormModalProps) {
  const [name, setName] = useState('');
  const [principal, setPrincipal] = useState('');
  const [annualRate, setAnnualRate] = useState('');
  const [tenureMonths, setTenureMonths] = useState('');
  const [paidEmis, setPaidEmis] = useState('0');
  const [dueDay, setDueDay] = useState('5');
  const [nextDueDate, setNextDueDate] = useState(() => getDefaultNextDueDate(5));
  const [dateManuallyEdited, setDateManuallyEdited] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});

  useEffect(() => {
    if (!isOpen) return;

    if (editingLoan) {
      setName(editingLoan.name);
      setPrincipal(String(editingLoan.principal));
      setAnnualRate(String(editingLoan.annualRate));
      setTenureMonths(String(editingLoan.tenureMonths));
      setPaidEmis(String(editingLoan.paidEmis));
      setDueDay(String(editingLoan.dueDay));
      setNextDueDate(editingLoan.nextDueDate);
      setDateManuallyEdited(true);
    } else {
      const defaultDay = 5;
      setName('');
      setPrincipal('');
      setAnnualRate('');
      setTenureMonths('');
      setPaidEmis('0');
      setDueDay(String(defaultDay));
      setNextDueDate(getDefaultNextDueDate(defaultDay));
      setDateManuallyEdited(false);
    }
    setErrors({});
  }, [isOpen, editingLoan]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  const preview = useMemo(() => {
    const p = Number(principal);
    const r = Number(annualRate);
    const n = Math.round(Number(tenureMonths));
    if (!Number.isFinite(p) || p <= 0 || !Number.isFinite(n) || n < 1 || !Number.isFinite(r) || r < 0) {
      return null;
    }
    const emi = computeMonthlyEmi(p, r, n);
    const totalPayable = emi * n;
    const totalInterest = Math.max(0, totalPayable - p);
    return { emi, totalPayable, totalInterest };
  }, [principal, annualRate, tenureMonths]);

  if (!isOpen) return null;

  const handleDueDayChange = (raw: string) => {
    setDueDay(raw);
    const parsed = Math.round(Number(raw));
    if (!dateManuallyEdited && Number.isFinite(parsed) && parsed >= 1 && parsed <= 31) {
      setNextDueDate(getDefaultNextDueDate(parsed));
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const nextErrors: FieldErrors = {};

    const trimmedName = name.trim();
    const p = Number(principal);
    const r = Number(annualRate);
    const n = Number(tenureMonths);
    const paid = Number(paidEmis);
    const day = Number(dueDay);

    if (!trimmedName) {
      nextErrors.name = 'Enter a name for this loan.';
    }
    if (!Number.isFinite(p) || p <= 0) {
      nextErrors.principal = 'Enter a principal amount greater than ₹0.';
    }
    if (!Number.isFinite(r) || r < 0 || r > 100) {
      nextErrors.annualRate = 'Enter an annual interest rate between 0% and 100%.';
    }
    if (!Number.isFinite(n) || !Number.isInteger(n) || n < 1 || n > 600) {
      nextErrors.tenureMonths = 'Enter a whole number of months (1–600).';
    }
    if (!Number.isFinite(paid) || !Number.isInteger(paid) || paid < 0) {
      nextErrors.paidEmis = 'Enter a non-negative whole number.';
    } else if (Number.isInteger(n) && n >= 1 && paid > n) {
      nextErrors.paidEmis = `Cannot exceed total tenure (${n} months).`;
    }
    if (!Number.isFinite(day) || !Number.isInteger(day) || day < 1 || day > 31) {
      nextErrors.dueDay = 'Enter a day of the month from 1 to 31.';
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(nextDueDate)) {
      nextErrors.nextDueDate = 'Select a valid due date.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    onSave(
      {
        name: trimmedName,
        principal: p,
        annualRate: r,
        tenureMonths: Math.round(n),
        paidEmis: Math.round(paid),
        dueDay: Math.round(day),
        nextDueDate,
      },
      editingLoan ? editingLoan.id : null
    );
  };

  const inputBaseClass =
    'w-full px-3 py-2.5 text-sm rounded-lg border bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 border-slate-300 dark:border-slate-700 focus:border-teal-600 dark:focus:border-teal-400 focus:outline-none transition-colors';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="loan-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg max-h-[92vh] overflow-y-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xl p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h2
              id="loan-modal-title"
              className="text-lg font-semibold text-slate-900 dark:text-slate-50"
            >
              {editingLoan ? 'Edit loan' : 'Add loan'}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Calculated automatically using the reducing balance formula.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 -m-1 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
          <div>
            <label
              htmlFor="loan-name"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
            >
              Loan name
            </label>
            <input
              id="loan-name"
              type="text"
              placeholder="e.g., HDFC Home Loan"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
              }}
              className={inputBaseClass}
              autoFocus
            />
            {errors.name && (
              <p className="mt-1 text-xs text-red-600 dark:text-red-400">{errors.name}</p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="loan-principal"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Principal amount (₹)
              </label>
              <input
                id="loan-principal"
                type="number"
                min="1"
                step="any"
                placeholder="e.g., 1500000"
                value={principal}
                onChange={(e) => {
                  setPrincipal(e.target.value);
                  if (errors.principal) setErrors((prev) => ({ ...prev, principal: undefined }));
                }}
                className={`${inputBaseClass} tabular-nums-mono`}
              />
              {errors.principal && (
                <p className="mt-1 text-xs text-red-600 dark:text-red-400">{errors.principal}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="loan-rate"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Annual interest rate (ROI %)
              </label>
              <input
                id="loan-rate"
                type="number"
                min="0"
                max="100"
                step="0.01"
                placeholder="e.g., 8.75"
                value={annualRate}
                onChange={(e) => {
                  setAnnualRate(e.target.value);
                  if (errors.annualRate) setErrors((prev) => ({ ...prev, annualRate: undefined }));
                }}
                className={`${inputBaseClass} tabular-nums-mono`}
              />
              {errors.annualRate && (
                <p className="mt-1 text-xs text-red-600 dark:text-red-400">{errors.annualRate}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="loan-tenure"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Total tenure (months)
              </label>
              <input
                id="loan-tenure"
                type="number"
                min="1"
                max="600"
                step="1"
                placeholder="e.g., 120"
                value={tenureMonths}
                onChange={(e) => {
                  setTenureMonths(e.target.value);
                  if (errors.tenureMonths) {
                    setErrors((prev) => ({ ...prev, tenureMonths: undefined }));
                  }
                }}
                className={`${inputBaseClass} tabular-nums-mono`}
              />
              {errors.tenureMonths && (
                <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                  {errors.tenureMonths}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="loan-paid-emis"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Paid EMIs count
              </label>
              <input
                id="loan-paid-emis"
                type="number"
                min="0"
                step="1"
                placeholder="0"
                value={paidEmis}
                onChange={(e) => {
                  setPaidEmis(e.target.value);
                  if (errors.paidEmis) setErrors((prev) => ({ ...prev, paidEmis: undefined }));
                }}
                className={`${inputBaseClass} tabular-nums-mono`}
              />
              {errors.paidEmis && (
                <p className="mt-1 text-xs text-red-600 dark:text-red-400">{errors.paidEmis}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="loan-due-day"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Monthly EMI due day (1–31)
              </label>
              <input
                id="loan-due-day"
                type="number"
                min="1"
                max="31"
                step="1"
                value={dueDay}
                onChange={(e) => {
                  handleDueDayChange(e.target.value);
                  if (errors.dueDay) setErrors((prev) => ({ ...prev, dueDay: undefined }));
                }}
                className={`${inputBaseClass} tabular-nums-mono`}
              />
              {errors.dueDay && (
                <p className="mt-1 text-xs text-red-600 dark:text-red-400">{errors.dueDay}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="loan-next-due-date"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Next EMI due date
              </label>
              <input
                id="loan-next-due-date"
                type="date"
                value={nextDueDate}
                onChange={(e) => {
                  setNextDueDate(e.target.value);
                  setDateManuallyEdited(true);
                  if (errors.nextDueDate) {
                    setErrors((prev) => ({ ...prev, nextDueDate: undefined }));
                  }
                }}
                className={`${inputBaseClass} tabular-nums-mono`}
              />
              {errors.nextDueDate && (
                <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                  {errors.nextDueDate}
                </p>
              )}
            </div>
          </div>

          {/* Live Reducing-Balance Preview */}
          {preview && (
            <div className="pt-4 mt-2 border-t border-slate-100 dark:border-slate-800 grid grid-cols-3 gap-3 text-xs">
              <div>
                <p className="text-slate-500 dark:text-slate-400">Estimated EMI</p>
                <p className="mt-1 text-sm font-semibold text-teal-700 dark:text-teal-400 tabular-nums-mono">
                  {formatINR(preview.emi)}
                </p>
              </div>
              <div>
                <p className="text-slate-500 dark:text-slate-400">Total interest</p>
                <p className="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100 tabular-nums-mono">
                  {formatINR(preview.totalInterest)}
                </p>
              </div>
              <div>
                <p className="text-slate-500 dark:text-slate-400">Total payable</p>
                <p className="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100 tabular-nums-mono">
                  {formatINR(preview.totalPayable)}
                </p>
              </div>
            </div>
          )}

          <div className="pt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 dark:border-slate-800">
            <div>
              {editingLoan && onDelete && (
                <button
                  type="button"
                  onClick={() => onDelete(editingLoan)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-lg text-sm font-medium text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors cursor-pointer"
                >
                  <Trash2 className="w-4 h-4 shrink-0" />
                  Delete loan
                </button>
              )}
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 min-h-[40px] rounded-lg text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 min-h-[40px] rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-slate-950 text-sm font-semibold transition-colors cursor-pointer"
              >
                {editingLoan ? 'Save changes' : 'Add loan'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
