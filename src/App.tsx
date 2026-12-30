import { type ChangeEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Download,
  Moon,
  Plus,
  RotateCcw,
  Search,
  Sun,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type {
  Loan,
  LoanFilterMode,
  LoanFormValues,
  LoanMetrics,
  LoanSortMode,
} from './types/loan';
import {
  addMonthsWithDueDay,
  calculateLoanMetrics,
  calculatePortfolioSummary,
  formatShortDate,
  getTodayISO,
} from './utils/loanMath';
import {
  type ThemeMode,
  applyThemeClass,
  createSampleLoans,
  exportLoansAsJson,
  generateLoanId,
  loadLoansFromStorage,
  loadThemeFromStorage,
  parseImportedLoansJson,
  saveLoansToStorage,
  saveThemeToStorage,
} from './utils/storage';
import { SummaryCards } from './components/SummaryCards';
import { PrincipalChart } from './components/PrincipalChart';
import { LoanCard } from './components/LoanCard';
import { LoanFormModal } from './components/LoanFormModal';
import {
  ClearAllLoansDialog,
  DeleteLoanDialog,
  ImportBackupDialog,
} from './components/ConfirmDialogs';

interface ToastState {
  id: number;
  message: string;
  tone: 'neutral' | 'success' | 'error';
  undoAction?: () => void;
}

export default function App() {
  const [loans, setLoans] = useState<Loan[]>(() => loadLoansFromStorage());
  const [theme, setTheme] = useState<ThemeMode>(() => loadThemeFromStorage());
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});
  const [filterMode, setFilterMode] = useState<LoanFilterMode>('all');
  const [sortMode, setSortMode] = useState<LoanSortMode>('due_date');
  const [searchQuery, setSearchQuery] = useState('');

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingLoan, setEditingLoan] = useState<Loan | null>(null);
  const [deletingLoan, setDeletingLoan] = useState<Loan | null>(null);
  const [isClearAllOpen, setIsClearAllOpen] = useState(false);
  const [pendingImport, setPendingImport] = useState<{
    loans: Loan[];
    skipped: number;
    filename: string;
  } | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const toastTimerRef = useRef<number | null>(null);

  const todayISO = useMemo(() => getTodayISO(), []);

  useEffect(() => {
    saveLoansToStorage(loans);
  }, [loans]);

  useEffect(() => {
    applyThemeClass(theme);
    saveThemeToStorage(theme);
  }, [theme]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const showToast = useCallback(
    (
      message: string,
      tone: ToastState['tone'] = 'neutral',
      undoAction?: () => void
    ) => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
      const id = Date.now();
      setToast({ id, message, tone, undoAction });
      toastTimerRef.current = window.setTimeout(() => {
        setToast((prev) => (prev && prev.id === id ? null : prev));
      }, undoAction ? 6000 : 3800);
    },
    []
  );

  const metricsMap = useMemo<Record<string, LoanMetrics>>(() => {
    const map: Record<string, LoanMetrics> = {};
    for (const loan of loans) {
      map[loan.id] = calculateLoanMetrics(loan, todayISO);
    }
    return map;
  }, [loans, todayISO]);

  const summary = useMemo(
    () => calculatePortfolioSummary(loans, metricsMap),
    [loans, metricsMap]
  );

  const filterCounts = useMemo(() => {
    let active = 0;
    let attention = 0;
    let paidOff = 0;
    for (const loan of loans) {
      const m = metricsMap[loan.id];
      if (!m) continue;
      if (m.remainingEmis === 0) {
        paidOff += 1;
      } else {
        active += 1;
        if (
          m.status.kind === 'overdue' ||
          m.status.kind === 'due_today' ||
          m.status.kind === 'upcoming'
        ) {
          attention += 1;
        }
      }
    }
    return { all: loans.length, active, attention, paidOff };
  }, [loans, metricsMap]);

  const filteredLoans = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const matches = loans.filter((loan) => {
      const m = metricsMap[loan.id];
      if (!m) return false;

      if (q && !loan.name.toLowerCase().includes(q)) {
        return false;
      }

      if (filterMode === 'active') return m.remainingEmis > 0;
      if (filterMode === 'paid_off') return m.remainingEmis === 0;
      if (filterMode === 'attention') {
        return (
          m.remainingEmis > 0 &&
          (m.status.kind === 'overdue' ||
            m.status.kind === 'due_today' ||
            m.status.kind === 'upcoming')
        );
      }
      return true;
    });

    return [...matches].sort((a, b) => {
      const ma = metricsMap[a.id];
      const mb = metricsMap[b.id];
      if (!ma || !mb) return 0;

      if (sortMode === 'due_date') {
        const aDone = ma.remainingEmis === 0;
        const bDone = mb.remainingEmis === 0;
        if (aDone !== bDone) return aDone ? 1 : -1;
        return a.nextDueDate.localeCompare(b.nextDueDate);
      }
      if (sortMode === 'remaining_principal') {
        return mb.remainingPrincipal - ma.remainingPrincipal;
      }
      if (sortMode === 'interest_rate') {
        return b.annualRate - a.annualRate;
      }
      if (sortMode === 'progress') {
        return mb.paidPercent - ma.paidPercent;
      }
      return a.name.localeCompare(b.name);
    });
  }, [loans, metricsMap, searchQuery, filterMode, sortMode]);

  const handleOpenAddModal = () => {
    setEditingLoan(null);
    setIsFormOpen(true);
  };

  const handleOpenEditModal = (loan: Loan) => {
    setEditingLoan(loan);
    setIsFormOpen(true);
  };

  const handleSaveLoan = (values: LoanFormValues, existingId: string | null) => {
    const nowISO = getTodayISO();
    if (existingId) {
      setLoans((prev) =>
        prev.map((loan) =>
          loan.id === existingId
            ? {
                ...loan,
                ...values,
                updatedAt: nowISO,
              }
            : loan
        )
      );
      showToast(`Saved changes to ${values.name}.`, 'success');
    } else {
      const newLoan: Loan = {
        id: generateLoanId(),
        ...values,
        createdAt: nowISO,
        updatedAt: nowISO,
      };
      setLoans((prev) => [newLoan, ...prev]);
      showToast(`Added ${values.name}.`, 'success');
    }
    setIsFormOpen(false);
    setEditingLoan(null);
  };

  const handleConfirmDelete = (loanId: string) => {
    const target = loans.find((l) => l.id === loanId);
    setLoans((prev) => prev.filter((l) => l.id !== loanId));
    setExpandedIds((prev) => {
      if (!prev[loanId]) return prev;
      const next = { ...prev };
      delete next[loanId];
      return next;
    });
    setDeletingLoan(null);
    if (target) {
      showToast(`Deleted ${target.name}.`, 'neutral', () => {
        setLoans((prev) => [target, ...prev]);
      });
    }
  };

  const handleConfirmClearAll = () => {
    const previousLoans = loans;
    setLoans([]);
    setExpandedIds({});
    setIsClearAllOpen(false);
    setFilterMode('all');
    setSearchQuery('');
    if (previousLoans.length > 0) {
      showToast(
        `Removed all ${previousLoans.length} ${previousLoans.length === 1 ? 'loan' : 'loans'}.`,
        'neutral',
        () => {
          setLoans(previousLoans);
        }
      );
    }
  };

  const handleMarkEmiPaid = (loanId: string) => {
    const previousSnapshot = loans.find((l) => l.id === loanId);
    if (!previousSnapshot || previousSnapshot.paidEmis >= previousSnapshot.tenureMonths) {
      return;
    }

    const updatedPaidEmis = previousSnapshot.paidEmis + 1;
    const updatedDueDate = addMonthsWithDueDay(
      previousSnapshot.nextDueDate,
      1,
      previousSnapshot.dueDay
    );
    const nowISO = getTodayISO();

    setLoans((prev) =>
      prev.map((loan) =>
        loan.id === loanId
          ? {
              ...loan,
              paidEmis: updatedPaidEmis,
              nextDueDate: updatedDueDate,
              lastPaidDate: nowISO,
              updatedAt: nowISO,
            }
          : loan
      )
    );

    const remaining = previousSnapshot.tenureMonths - updatedPaidEmis;
    const msg =
      remaining === 0
        ? `${previousSnapshot.name} marked fully paid off.`
        : `Marked EMI #${updatedPaidEmis} paid for ${previousSnapshot.name}.`;

    showToast(msg, 'success', () => {
      setLoans((prev) => prev.map((l) => (l.id === loanId ? previousSnapshot : l)));
    });
  };

  const handleUndoLastEmi = (loanId: string) => {
    const target = loans.find((l) => l.id === loanId);
    if (!target || target.paidEmis <= 0) return;

    const revertedPaidEmis = target.paidEmis - 1;
    const revertedDueDate = addMonthsWithDueDay(target.nextDueDate, -1, target.dueDay);

    setLoans((prev) =>
      prev.map((loan) =>
        loan.id === loanId
          ? {
              ...loan,
              paidEmis: revertedPaidEmis,
              nextDueDate: revertedDueDate,
              updatedAt: getTodayISO(),
            }
          : loan
      )
    );
    showToast(`Reverted EMI #${target.paidEmis} for ${target.name}.`, 'neutral');
  };

  const handleToggleExpand = (loanId: string) => {
    setExpandedIds((prev) => ({ ...prev, [loanId]: !prev[loanId] }));
  };

  const handleToggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  const handleExportJson = () => {
    const filename = exportLoansAsJson(loans);
    showToast(`Exported backup to ${filename}.`, 'success');
  };

  const handleImportClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      const result = parseImportedLoansJson(content);
      if (result.error) {
        showToast(result.error, 'error');
        return;
      }
      setPendingImport({
        loans: result.loans,
        skipped: result.skipped,
        filename: file.name,
      });
    };
    reader.onerror = () => {
      showToast('Could not read the selected file.', 'error');
    };
    reader.readAsText(file);
  };

  const handleImportReplace = () => {
    if (!pendingImport) return;
    setLoans(pendingImport.loans);
    setExpandedIds({});
    showToast(
      `Restored ${pendingImport.loans.length} ${
        pendingImport.loans.length === 1 ? 'loan' : 'loans'
      } from backup.`,
      'success'
    );
    setPendingImport(null);
  };

  const handleImportMerge = () => {
    if (!pendingImport) return;
    setLoans((prev) => {
      const byId = new Map<string, Loan>();
      for (const existing of prev) {
        byId.set(existing.id, existing);
      }
      for (const incoming of pendingImport.loans) {
        byId.set(incoming.id, incoming);
      }
      return Array.from(byId.values());
    });
    showToast(
      `Merged ${pendingImport.loans.length} ${
        pendingImport.loans.length === 1 ? 'loan' : 'loans'
      } into your saved list.`,
      'success'
    );
    setPendingImport(null);
  };

  const handleLoadSampleData = () => {
    const samples = createSampleLoans();
    setLoans(samples);
    setFilterMode('all');
    setSearchQuery('');
    showToast('Loaded sample Indian loan portfolio.', 'success');
  };

  const filterTabs: Array<{ id: LoanFilterMode; label: string; count: number }> = [
    { id: 'all', label: 'All', count: filterCounts.all },
    { id: 'active', label: 'Active', count: filterCounts.active },
    { id: 'attention', label: 'Due soon', count: filterCounts.attention },
    { id: 'paid_off', label: 'Paid off', count: filterCounts.paidOff },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-[#0B1120] text-slate-900 dark:text-slate-100 transition-colors duration-200">
      {/* Hidden file input for JSON import */}
      <input
        ref={fileInputRef}
        type="file"
        accept="application/json,.json"
        className="hidden"
        onChange={handleFileChange}
        aria-hidden="true"
      />

      {/* Top Bar Contract: Zone 1 Brand | Zone 2 Nav Links | Zone 3 1 Primary Action */}
      <header className="sticky top-0 z-30 bg-white/95 dark:bg-[#0B1120]/95 backdrop-blur-sm border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          <a
            href="#overview"
            className="text-lg font-bold tracking-tight text-slate-900 dark:text-slate-50 whitespace-nowrap shrink-0"
          >
            RupeeLedger
          </a>

          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-400"
          >
            <a
              href="#overview"
              className="hover:text-slate-900 dark:hover:text-slate-100 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Overview
            </a>
            <a
              href="#breakdown"
              className="hover:text-slate-900 dark:hover:text-slate-100 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Breakdown
            </a>
            <a
              href="#loans"
              className="hover:text-slate-900 dark:hover:text-slate-100 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Loans
            </a>
            <a
              href="#backup"
              className="hover:text-slate-900 dark:hover:text-slate-100 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Backup
            </a>
          </nav>

          <button
            type="button"
            onClick={handleOpenAddModal}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 min-h-[40px] rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-slate-950 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4 shrink-0" />
            Add loan
          </button>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8 space-y-6 lg:space-y-8">
        {/* Workspace Toolbar: Heading + Theme Toggle + Export/Import JSON */}
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl lg:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-50 [text-wrap:balance]">
              Loan portfolio
            </h1>
            <p className="mt-1 text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              {formatShortDate(todayISO)}
              <span className="mx-1.5" aria-hidden="true">
                ·
              </span>
              Saved automatically on this device
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleToggleTheme}
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
              className="inline-flex items-center justify-center gap-2 px-3 py-2 min-h-[40px] rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {theme === 'dark' ? (
                <>
                  <Sun className="w-3.5 h-3.5 shrink-0" />
                  Light mode
                </>
              ) : (
                <>
                  <Moon className="w-3.5 h-3.5 shrink-0" />
                  Dark mode
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleExportJson}
              className="inline-flex items-center justify-center gap-2 px-3 py-2 min-h-[40px] rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 shrink-0" />
              Export JSON
            </button>

            <button
              type="button"
              onClick={handleImportClick}
              className="inline-flex items-center justify-center gap-2 px-3 py-2 min-h-[40px] rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5 shrink-0" />
              Import JSON
            </button>
          </div>
        </div>

        {/* Summary Dashboard Cards */}
        <SummaryCards summary={summary} />

        {/* Paid vs Remaining Principal Bar Chart */}
        <PrincipalChart loans={loans} metricsMap={metricsMap} theme={theme} />

        {/* Loans Section */}
        <section id="loans" aria-label="Saved loans" className="scroll-mt-24 space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
            {/* Filter Tabs */}
            <div className="overflow-x-auto pb-1 lg:pb-0">
              <div
                role="tablist"
                aria-label="Filter loans by status"
                className="inline-flex items-center p-1 rounded-lg bg-slate-200/70 dark:bg-slate-800/90 gap-0.5"
              >
                {filterTabs.map((tab) => {
                  const isActive = filterMode === tab.id;
                  return (
                    <button
                      key={tab.id}
                      role="tab"
                      type="button"
                      aria-selected={isActive}
                      onClick={() => setFilterMode(tab.id)}
                      className={`px-3 py-1.5 min-h-[34px] text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        isActive
                          ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-50 shadow-xs'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                      }`}
                    >
                      {tab.label} ({tab.count})
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Search & Sort Controls */}
            <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
              <div className="relative flex-1 sm:w-56">
                <Search
                  className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search loans..."
                  aria-label="Search loans"
                  className="w-full pl-9 pr-3 py-2 min-h-[40px] text-xs sm:text-sm rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-teal-600 dark:focus:border-teal-400 focus:outline-none"
                />
              </div>

              <select
                value={sortMode}
                onChange={(e) => setSortMode(e.target.value as LoanSortMode)}
                aria-label="Sort loans"
                className="px-3 py-2 min-h-[40px] text-xs sm:text-sm rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 focus:border-teal-600 dark:focus:border-teal-400 focus:outline-none cursor-pointer"
              >
                <option value="due_date">Sort: Next due date</option>
                <option value="remaining_principal">Sort: Remaining principal</option>
                <option value="interest_rate">Sort: Highest ROI %</option>
                <option value="progress">Sort: % paid off</option>
                <option value="name">Sort: Name (A–Z)</option>
              </select>
            </div>
          </div>

          {/* Loans List or Empty State */}
          {loans.length === 0 ? (
            <div className="bg-white dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-700 rounded-xl px-6 py-14 text-center">
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                No loans saved yet
              </h3>
              <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                Add your home, vehicle, education, or personal loan to track EMIs, reducing
                balance interest, and payoff progress offline on this device.
              </p>
              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={handleOpenAddModal}
                  className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[42px] rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-slate-950 text-sm font-semibold transition-colors cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  Add your first loan
                </button>
                <button
                  type="button"
                  onClick={handleLoadSampleData}
                  className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[42px] rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 text-sm font-medium transition-colors cursor-pointer"
                >
                  Load sample loans
                </button>
              </div>
            </div>
          ) : filteredLoans.length === 0 ? (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-6 py-12 text-center">
              <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
                No loans match your current filter.
              </p>
              <button
                type="button"
                onClick={() => {
                  setFilterMode('all');
                  setSearchQuery('');
                }}
                className="mt-3 px-4 py-2 rounded-lg text-xs font-medium text-teal-700 dark:text-teal-400 hover:bg-teal-50 dark:hover:bg-teal-950/40 transition-colors cursor-pointer"
              >
                Clear filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4">
              {filteredLoans.map((loan) => {
                const metrics = metricsMap[loan.id];
                if (!metrics) return null;
                return (
                  <LoanCard
                    key={loan.id}
                    loan={loan}
                    metrics={metrics}
                    isExpanded={Boolean(expandedIds[loan.id])}
                    onToggleExpand={handleToggleExpand}
                    onMarkEmiPaid={handleMarkEmiPaid}
                    onUndoLastEmi={handleUndoLastEmi}
                    onEdit={handleOpenEditModal}
                    onDelete={setDeletingLoan}
                  />
                );
              })}
            </div>
          )}
        </section>

        {/* Local Backup & Restore Section */}
        <section
          id="backup"
          aria-label="Local backup and restore"
          className="scroll-mt-24 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 lg:p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
        >
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
              On-device storage &amp; JSON backup
            </h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 max-w-xl">
              Your loans, paid EMIs, and edits are saved automatically in this browser&apos;s
              local storage. Export a JSON copy before switching devices or clearing browser data.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleExportJson}
              className="inline-flex items-center gap-2 px-3.5 py-2 min-h-[40px] rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Export backup
            </button>
            <button
              type="button"
              onClick={handleImportClick}
              className="inline-flex items-center gap-2 px-3.5 py-2 min-h-[40px] rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              Restore backup
            </button>
            {loans.length > 0 && (
              <button
                type="button"
                onClick={() => setIsClearAllOpen(true)}
                className="inline-flex items-center gap-2 px-3.5 py-2 min-h-[40px] rounded-lg border border-red-200 dark:border-red-900/70 text-xs font-medium text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Remove all
              </button>
            )}
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 dark:border-slate-800 mt-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
          <span>RupeeLedger</span>
          <span>Reducing-balance EMI math · Data stays on your device</span>
        </div>
      </footer>

      {/* Modals */}
      <LoanFormModal
        isOpen={isFormOpen}
        editingLoan={editingLoan}
        onClose={() => {
          setIsFormOpen(false);
          setEditingLoan(null);
        }}
        onSave={handleSaveLoan}
        onDelete={(loan) => {
          setIsFormOpen(false);
          setEditingLoan(null);
          setDeletingLoan(loan);
        }}
      />

      <DeleteLoanDialog
        loan={deletingLoan}
        onCancel={() => setDeletingLoan(null)}
        onConfirm={handleConfirmDelete}
      />

      <ClearAllLoansDialog
        isOpen={isClearAllOpen}
        count={loans.length}
        onCancel={() => setIsClearAllOpen(false)}
        onConfirm={handleConfirmClearAll}
      />

      <ImportBackupDialog
        pendingImport={pendingImport}
        existingCount={loans.length}
        onCancel={() => setPendingImport(null)}
        onReplace={handleImportReplace}
        onMerge={handleImportMerge}
      />

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-5 right-4 sm:right-6 z-50 max-w-sm flex items-center gap-3 px-4 py-3 rounded-lg border shadow-lg text-xs font-medium ${
            toast.tone === 'error'
              ? 'bg-red-50 dark:bg-red-950 border-red-200 dark:border-red-800 text-red-800 dark:text-red-200'
              : toast.tone === 'success'
                ? 'bg-slate-900 dark:bg-slate-100 border-slate-800 dark:border-slate-200 text-white dark:text-slate-900'
                : 'bg-slate-900 dark:bg-slate-100 border-slate-800 dark:border-slate-200 text-white dark:text-slate-900'
          }`}
        >
          <span className="flex-1">{toast.message}</span>
          {toast.undoAction && (
            <button
              type="button"
              onClick={() => {
                toast.undoAction?.();
                setToast(null);
              }}
              className="inline-flex items-center gap-1 underline underline-offset-2 opacity-90 hover:opacity-100 shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              Undo
            </button>
          )}
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="Dismiss notification"
            className="opacity-70 hover:opacity-100 shrink-0 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
