import type {
  AmortizationRow,
  Loan,
  LoanMetrics,
  LoanStatusInfo,
  PortfolioSummary,
} from '../types/loan';

const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

const inrDecimalFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const shortDateFormatter = new Intl.DateTimeFormat('en-IN', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});

const monthYearFormatter = new Intl.DateTimeFormat('en-IN', {
  month: 'short',
  year: 'numeric',
});

export function formatINR(value: number, showDecimals = false): string {
  const safe = Number.isFinite(value) ? value : 0;
  return showDecimals ? inrDecimalFormatter.format(safe) : inrFormatter.format(Math.round(safe));
}

export function formatINRCompact(value: number): string {
  const safe = Number.isFinite(value) ? value : 0;
  const abs = Math.abs(safe);
  const sign = safe < 0 ? '-' : '';
  if (abs >= 1e7) {
    return `${sign}₹${(abs / 1e7).toFixed(abs >= 1e8 ? 1 : 2).replace(/\.00$/, '')}Cr`;
  }
  if (abs >= 1e5) {
    return `${sign}₹${(abs / 1e5).toFixed(abs >= 1e6 ? 1 : 2).replace(/\.00$/, '')}L`;
  }
  if (abs >= 1e3) {
    return `${sign}₹${(abs / 1e3).toFixed(0)}k`;
  }
  return `${sign}₹${Math.round(abs)}`;
}

export function getDaysInMonth(year: number, monthIndexZeroBased: number): number {
  return new Date(year, monthIndexZeroBased + 1, 0).getDate();
}

export function toISODate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getTodayISO(): string {
  const now = new Date();
  return toISODate(new Date(now.getFullYear(), now.getMonth(), now.getDate()));
}

export function parseISODate(iso: string): Date {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!match) {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate());
  }
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  return new Date(year, month, day);
}

export function addMonthsWithDueDay(isoDate: string, deltaMonths: number, dueDay: number): string {
  const base = parseISODate(isoDate);
  const targetTotalMonths = base.getFullYear() * 12 + base.getMonth() + deltaMonths;
  const targetYear = Math.floor(targetTotalMonths / 12);
  const targetMonth = ((targetTotalMonths % 12) + 12) % 12;
  const clampedDueDay = Math.max(1, Math.min(31, Math.round(dueDay)));
  const maxDay = getDaysInMonth(targetYear, targetMonth);
  const targetDay = Math.min(clampedDueDay, maxDay);
  return toISODate(new Date(targetYear, targetMonth, targetDay));
}

export function getDefaultNextDueDate(dueDay: number, referenceDate?: Date): string {
  const now = referenceDate ?? new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const clampedDueDay = Math.max(1, Math.min(31, Math.round(dueDay)));

  const thisMonthMax = getDaysInMonth(today.getFullYear(), today.getMonth());
  const thisMonthCandidate = new Date(
    today.getFullYear(),
    today.getMonth(),
    Math.min(clampedDueDay, thisMonthMax)
  );

  if (thisMonthCandidate.getTime() >= today.getTime()) {
    return toISODate(thisMonthCandidate);
  }

  return addMonthsWithDueDay(toISODate(today), 1, clampedDueDay);
}

export function getDaysDifferenceFromToday(targetISO: string, todayISO = getTodayISO()): number {
  const target = parseISODate(targetISO);
  const today = parseISODate(todayISO);
  const msPerDay = 86_400_000;
  return Math.round((target.getTime() - today.getTime()) / msPerDay);
}

export function formatShortDate(iso: string): string {
  return shortDateFormatter.format(parseISODate(iso));
}

export function formatMonthYear(iso: string): string {
  return monthYearFormatter.format(parseISODate(iso));
}

export function getOrdinalDay(day: number): string {
  const d = Math.max(1, Math.min(31, Math.round(day)));
  if (d >= 11 && d <= 13) return `${d}th`;
  switch (d % 10) {
    case 1:
      return `${d}st`;
    case 2:
      return `${d}nd`;
    case 3:
      return `${d}rd`;
    default:
      return `${d}th`;
  }
}

export function computeMonthlyEmi(principal: number, annualRate: number, tenureMonths: number): number {
  const P = Math.max(0, Number.isFinite(principal) ? principal : 0);
  const N = Math.max(1, Math.round(Number.isFinite(tenureMonths) ? tenureMonths : 1));
  const rate = Math.max(0, Number.isFinite(annualRate) ? annualRate : 0);

  if (P === 0) return 0;
  const r = rate / 12 / 100;
  if (r === 0) {
    return P / N;
  }
  const factor = Math.pow(1 + r, N);
  return (P * r * factor) / (factor - 1);
}

export function getLoanStatus(remainingEmis: number, nextDueDate: string, todayISO = getTodayISO()): LoanStatusInfo {
  if (remainingEmis <= 0) {
    return {
      kind: 'paid_off',
      label: 'Paid off',
      daysUntilDue: null,
    };
  }

  const diff = getDaysDifferenceFromToday(nextDueDate, todayISO);

  if (diff < 0) {
    const overdueDays = Math.abs(diff);
    return {
      kind: 'overdue',
      label: overdueDays === 1 ? 'Overdue by 1 day' : `Overdue by ${overdueDays} days`,
      daysUntilDue: diff,
    };
  }

  if (diff === 0) {
    return {
      kind: 'due_today',
      label: 'Due today',
      daysUntilDue: 0,
    };
  }

  if (diff <= 7) {
    return {
      kind: 'upcoming',
      label: diff === 1 ? 'Due tomorrow' : `Due in ${diff} days`,
      daysUntilDue: diff,
    };
  }

  return {
    kind: 'scheduled',
    label: `Due ${formatShortDate(nextDueDate)}`,
    daysUntilDue: diff,
  };
}

export function calculateLoanMetrics(loan: Loan, todayISO = getTodayISO()): LoanMetrics {
  const principal = Math.max(0, Number.isFinite(loan.principal) ? loan.principal : 0);
  const annualRate = Math.max(0, Number.isFinite(loan.annualRate) ? loan.annualRate : 0);
  const tenureMonths = Math.max(1, Math.round(Number.isFinite(loan.tenureMonths) ? loan.tenureMonths : 1));
  const paidEmis = Math.max(0, Math.min(tenureMonths, Math.round(Number.isFinite(loan.paidEmis) ? loan.paidEmis : 0)));
  const dueDay = Math.max(1, Math.min(31, Math.round(Number.isFinite(loan.dueDay) ? loan.dueDay : 5)));
  const monthlyRate = annualRate / 12 / 100;
  const baseEmi = computeMonthlyEmi(principal, annualRate, tenureMonths);

  const schedule: AmortizationRow[] = [];
  let balance = principal;
  let paidPrincipal = 0;
  let paidInterest = 0;
  let totalInterest = 0;

  // Anchor month index: row (paidEmis + 1) lands exactly on loan.nextDueDate.
  // If paid off, anchor row tenureMonths at one month prior to loan.nextDueDate.
  const anchorMonth = paidEmis < tenureMonths ? paidEmis + 1 : tenureMonths + 1;
  const safeNextDueDate = /^\d{4}-\d{2}-\d{2}$/.test(loan.nextDueDate)
    ? loan.nextDueDate
    : getDefaultNextDueDate(dueDay);

  for (let m = 1; m <= tenureMonths; m++) {
    const openingBalance = balance;
    const interest = monthlyRate === 0 ? 0 : openingBalance * monthlyRate;
    const isLast = m === tenureMonths;
    const principalComponent = isLast
      ? openingBalance
      : Math.min(openingBalance, Math.max(0, baseEmi - interest));
    const emiForMonth = principalComponent + interest;
    const closingBalance = Math.max(0, openingBalance - principalComponent);
    const isPaid = m <= paidEmis;
    const rowDueDate = addMonthsWithDueDay(safeNextDueDate, m - anchorMonth, dueDay);

    schedule.push({
      month: m,
      dueDate: rowDueDate,
      openingBalance,
      emi: emiForMonth,
      principal: principalComponent,
      interest,
      closingBalance,
      isPaid,
    });

    totalInterest += interest;
    if (isPaid) {
      paidPrincipal += principalComponent;
      paidInterest += interest;
    }

    balance = closingBalance;
  }

  const remainingEmis = tenureMonths - paidEmis;
  const remainingPrincipal = Math.max(0, principal - paidPrincipal);
  const remainingInterest = Math.max(0, totalInterest - paidInterest);
  const paidPercent = principal > 0 ? Math.min(100, Math.max(0, (paidPrincipal / principal) * 100)) : 100;
  const emiPercent = tenureMonths > 0 ? Math.min(100, Math.max(0, (paidEmis / tenureMonths) * 100)) : 100;
  const status = getLoanStatus(remainingEmis, safeNextDueDate, todayISO);

  return {
    monthlyEmi: baseEmi,
    remainingEmis,
    paidPrincipal,
    remainingPrincipal,
    paidInterest,
    remainingInterest,
    totalInterest,
    totalPayable: principal + totalInterest,
    paidPercent,
    emiPercent,
    status,
    schedule,
  };
}

export function calculatePortfolioSummary(
  loans: Loan[],
  metricsMap: Record<string, LoanMetrics>
): PortfolioSummary {
  let totalPrincipal = 0;
  let totalPaidPrincipal = 0;
  let totalRemainingPrincipal = 0;
  let totalMonthlyEmi = 0;
  let totalRemainingInterest = 0;
  let totalInterest = 0;
  let activeLoansCount = 0;
  let paidOffLoansCount = 0;
  let overdueCount = 0;
  let upcomingCount = 0;
  let weightedRateNumerator = 0;

  for (const loan of loans) {
    const metrics = metricsMap[loan.id];
    if (!metrics) continue;

    totalPrincipal += loan.principal;
    totalPaidPrincipal += metrics.paidPrincipal;
    totalRemainingPrincipal += metrics.remainingPrincipal;
    totalRemainingInterest += metrics.remainingInterest;
    totalInterest += metrics.totalInterest;

    if (metrics.remainingEmis > 0) {
      activeLoansCount += 1;
      totalMonthlyEmi += metrics.monthlyEmi;
      weightedRateNumerator += metrics.remainingPrincipal * loan.annualRate;
      if (metrics.status.kind === 'overdue') {
        overdueCount += 1;
      } else if (metrics.status.kind === 'due_today' || metrics.status.kind === 'upcoming') {
        upcomingCount += 1;
      }
    } else {
      paidOffLoansCount += 1;
    }
  }

  const weightedAvgRate =
    totalRemainingPrincipal > 0 ? weightedRateNumerator / totalRemainingPrincipal : 0;
  const overallPaidPercent =
    totalPrincipal > 0 ? Math.min(100, Math.max(0, (totalPaidPrincipal / totalPrincipal) * 100)) : 0;

  return {
    totalPrincipal,
    totalPaidPrincipal,
    totalRemainingPrincipal,
    totalMonthlyEmi,
    totalRemainingInterest,
    totalInterest,
    activeLoansCount,
    paidOffLoansCount,
    overdueCount,
    upcomingCount,
    weightedAvgRate,
    overallPaidPercent,
  };
}
