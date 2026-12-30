import type { BackupPayload, Loan } from '../types/loan';
import { addMonthsWithDueDay, getDefaultNextDueDate, getTodayISO, toISODate } from './loanMath';

export const LOANS_STORAGE_KEY = 'rupeeledger_loans_v1';
export const THEME_STORAGE_KEY = 'rupeeledger_theme_v1';

export type ThemeMode = 'light' | 'dark';

export function createSampleLoans(): Loan[] {
  const today = new Date();
  const todayLocal = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const todayISO = toISODate(todayLocal);

  // Overdue by 4 days
  const overdueDate = new Date(todayLocal.getFullYear(), todayLocal.getMonth(), todayLocal.getDate() - 4);
  const overdueISO = toISODate(overdueDate);

  // Due in 3 days
  const upcomingDate = new Date(todayLocal.getFullYear(), todayLocal.getMonth(), todayLocal.getDate() + 3);
  const upcomingISO = toISODate(upcomingDate);

  // Scheduled in 18 days
  const scheduledDate = new Date(todayLocal.getFullYear(), todayLocal.getMonth(), todayLocal.getDate() + 18);
  const scheduledISO = toISODate(scheduledDate);

  return [
    {
      id: 'loan-home-01',
      name: 'HDFC Home Loan',
      principal: 4500000,
      annualRate: 8.75,
      tenureMonths: 240,
      paidEmis: 42,
      dueDay: upcomingDate.getDate(),
      nextDueDate: upcomingISO,
      lastPaidDate: addMonthsWithDueDay(upcomingISO, -1, upcomingDate.getDate()),
      createdAt: '2023-06-01',
      updatedAt: todayISO,
    },
    {
      id: 'loan-car-02',
      name: 'ICICI Auto Loan',
      principal: 950000,
      annualRate: 9.2,
      tenureMonths: 60,
      paidEmis: 27,
      dueDay: overdueDate.getDate(),
      nextDueDate: overdueISO,
      lastPaidDate: addMonthsWithDueDay(overdueISO, -1, overdueDate.getDate()),
      createdAt: '2024-09-10',
      updatedAt: todayISO,
    },
    {
      id: 'loan-edu-03',
      name: 'SBI Education Loan',
      principal: 1200000,
      annualRate: 8.15,
      tenureMonths: 84,
      paidEmis: 51,
      dueDay: scheduledDate.getDate(),
      nextDueDate: scheduledISO,
      lastPaidDate: addMonthsWithDueDay(scheduledISO, -1, scheduledDate.getDate()),
      createdAt: '2022-09-15',
      updatedAt: todayISO,
    },
    {
      id: 'loan-personal-04',
      name: 'Axis Personal Loan',
      principal: 350000,
      annualRate: 11.4,
      tenureMonths: 36,
      paidEmis: 18,
      dueDay: Math.min(28, scheduledDate.getDate()),
      nextDueDate: addMonthsWithDueDay(todayISO, 1, Math.min(28, scheduledDate.getDate())),
      lastPaidDate: todayISO,
      createdAt: '2025-06-05',
      updatedAt: todayISO,
    },
  ];
}

function isValidISODate(value: unknown): value is string {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value);
}

export function normalizeLoan(raw: unknown, fallbackIndex = 0): Loan | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;

  const name = typeof obj.name === 'string' ? obj.name.trim() : '';
  const principal = Number(obj.principal);
  const annualRate = Number(obj.annualRate);
  const tenureMonths = Math.round(Number(obj.tenureMonths));
  const paidEmisRaw = Number(obj.paidEmis);
  const dueDayRaw = Number(obj.dueDay);

  if (!name) return null;
  if (!Number.isFinite(principal) || principal <= 0) return null;
  if (!Number.isFinite(annualRate) || annualRate < 0 || annualRate > 100) return null;
  if (!Number.isFinite(tenureMonths) || tenureMonths < 1 || tenureMonths > 600) return null;

  const paidEmis = Number.isFinite(paidEmisRaw)
    ? Math.max(0, Math.min(tenureMonths, Math.round(paidEmisRaw)))
    : 0;
  const dueDay = Number.isFinite(dueDayRaw)
    ? Math.max(1, Math.min(31, Math.round(dueDayRaw)))
    : 5;

  const nextDueDate = isValidISODate(obj.nextDueDate)
    ? obj.nextDueDate
    : getDefaultNextDueDate(dueDay);

  const todayISO = getTodayISO();
  const id =
    typeof obj.id === 'string' && obj.id.trim()
      ? obj.id.trim()
      : `loan-${Date.now()}-${fallbackIndex}-${Math.random().toString(36).slice(2, 7)}`;

  return {
    id,
    name,
    principal,
    annualRate,
    tenureMonths,
    paidEmis,
    dueDay,
    nextDueDate,
    lastPaidDate: isValidISODate(obj.lastPaidDate) ? obj.lastPaidDate : undefined,
    createdAt: isValidISODate(obj.createdAt) ? obj.createdAt : todayISO,
    updatedAt: isValidISODate(obj.updatedAt) ? obj.updatedAt : todayISO,
  };
}

export function loadLoansFromStorage(): Loan[] {
  try {
    const raw = localStorage.getItem(LOANS_STORAGE_KEY);
    if (raw === null) {
      const seeded = createSampleLoans();
      saveLoansToStorage(seeded);
      return seeded;
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }
    return parsed
      .map((item, idx) => normalizeLoan(item, idx))
      .filter((item): item is Loan => item !== null);
  } catch {
    return [];
  }
}

export function saveLoansToStorage(loans: Loan[]): void {
  try {
    localStorage.setItem(LOANS_STORAGE_KEY, JSON.stringify(loans));
  } catch {
    // Ignore quota or storage errors in restricted browsing modes
  }
}

export function loadThemeFromStorage(): ThemeMode {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'dark' || saved === 'light') {
      return saved;
    }
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

export function saveThemeToStorage(theme: ThemeMode): void {
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Ignore storage errors
  }
}

interface AndroidBridgeInterface {
  saveJsonBackup?: (filename: string, content: string) => void;
  setDarkTheme?: (isDark: boolean) => void;
}

function getAndroidBridge(): AndroidBridgeInterface | undefined {
  return (window as unknown as { AndroidBridge?: AndroidBridgeInterface }).AndroidBridge;
}

export function applyThemeClass(theme: ThemeMode): void {
  const isDark = theme === 'dark';
  if (isDark) {
    document.documentElement.classList.add('dark');
  } else {
    document.documentElement.classList.remove('dark');
  }
  getAndroidBridge()?.setDarkTheme?.(isDark);
}

export function exportLoansAsJson(loans: Loan[]): string {
  const todayISO = getTodayISO();
  const payload: BackupPayload = {
    app: 'RupeeLedger',
    version: 1,
    exportedAt: new Date().toISOString(),
    loans,
  };
  const jsonString = JSON.stringify(payload, null, 2);
  const filename = `rupeeledger-backup-${todayISO}.json`;

  const bridge = getAndroidBridge();
  if (bridge?.saveJsonBackup) {
    bridge.saveJsonBackup(filename, jsonString);
    return filename;
  }

  const blob = new Blob([jsonString], { type: 'application/json' });
  const url = URL.createObjectURL(blob);

  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);

  return filename;
}

export function parseImportedLoansJson(text: string): { loans: Loan[]; skipped: number; error?: string } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return { loans: [], skipped: 0, error: 'This file is not valid JSON.' };
  }

  let rawArray: unknown[] | null = null;
  if (Array.isArray(parsed)) {
    rawArray = parsed;
  } else if (parsed && typeof parsed === 'object' && Array.isArray((parsed as Record<string, unknown>).loans)) {
    rawArray = (parsed as Record<string, unknown>).loans as unknown[];
  }

  if (!rawArray) {
    return {
      loans: [],
      skipped: 0,
      error: 'Expected a RupeeLedger backup file containing a "loans" list.',
    };
  }

  const loans: Loan[] = [];
  let skipped = 0;

  rawArray.forEach((entry, idx) => {
    const normalized = normalizeLoan(entry, idx);
    if (normalized) {
      loans.push(normalized);
    } else {
      skipped += 1;
    }
  });

  if (loans.length === 0) {
    return {
      loans: [],
      skipped,
      error: 'No valid loan records were found in this file.',
    };
  }

  return { loans, skipped };
}

export function generateLoanId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `loan-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}
