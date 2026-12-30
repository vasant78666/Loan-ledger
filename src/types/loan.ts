export interface Loan {
  id: string;
  name: string;
  principal: number;
  annualRate: number;
  tenureMonths: number;
  paidEmis: number;
  dueDay: number;
  nextDueDate: string; // ISO YYYY-MM-DD for the next unpaid EMI
  lastPaidDate?: string; // ISO YYYY-MM-DD
  createdAt: string;
  updatedAt: string;
}

export interface AmortizationRow {
  month: number;
  dueDate: string;
  openingBalance: number;
  emi: number;
  principal: number;
  interest: number;
  closingBalance: number;
  isPaid: boolean;
}

export type LoanStatusKind = 'paid_off' | 'overdue' | 'due_today' | 'upcoming' | 'scheduled';

export interface LoanStatusInfo {
  kind: LoanStatusKind;
  label: string;
  daysUntilDue: number | null;
}

export interface LoanMetrics {
  monthlyEmi: number;
  remainingEmis: number;
  paidPrincipal: number;
  remainingPrincipal: number;
  paidInterest: number;
  remainingInterest: number;
  totalInterest: number;
  totalPayable: number;
  paidPercent: number;
  emiPercent: number;
  status: LoanStatusInfo;
  schedule: AmortizationRow[];
}

export interface PortfolioSummary {
  totalPrincipal: number;
  totalPaidPrincipal: number;
  totalRemainingPrincipal: number;
  totalMonthlyEmi: number;
  totalRemainingInterest: number;
  totalInterest: number;
  activeLoansCount: number;
  paidOffLoansCount: number;
  overdueCount: number;
  upcomingCount: number;
  weightedAvgRate: number;
  overallPaidPercent: number;
}

export type LoanFilterMode = 'all' | 'active' | 'attention' | 'paid_off';
export type LoanSortMode = 'due_date' | 'remaining_principal' | 'interest_rate' | 'progress' | 'name';

export interface BackupPayload {
  app: 'RupeeLedger';
  version: 1;
  exportedAt: string;
  loans: Loan[];
}

export interface LoanFormValues {
  name: string;
  principal: number;
  annualRate: number;
  tenureMonths: number;
  paidEmis: number;
  dueDay: number;
  nextDueDate: string;
}
