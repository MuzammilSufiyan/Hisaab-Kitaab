export type ExpenseCategory =
  | 'food'
  | 'groceries'
  | 'transport'
  | 'bills'
  | 'shopping'
  | 'health'
  | 'leisure'
  | 'charity'
  | 'other';

export type PaymentMethod = 'Card' | 'Cash' | 'Transfer';

export interface Expense {
  id: string;
  title: string;
  amount: number;
  category: ExpenseCategory;
  method: PaymentMethod;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
  createdAt: number;
}

export interface SavingEntry {
  id: string;
  amount: number; // positive = deposit, negative = withdrawal
  note: string;
  date: string; // YYYY-MM-DD
  createdAt: number;
}

export type SavingSessionStatus = 'active' | 'completed' | 'paused';
export type SavingSessionKind = 'challenge' | 'goal' | 'sprint';

export interface SavingSession {
  id: string;
  name: string;
  description: string;
  targetAmount: number;
  startDate: string; // YYYY-MM-DD
  endDate: string | null; // YYYY-MM-DD or null for open-ended
  status: SavingSessionStatus;
  kind: SavingSessionKind;
  entries: SavingEntry[];
}

export interface AppSettings {
  currencySymbol: string;
  dailyBudget: number;
  monthlyBudget: number;
}

export interface AppState {
  schemaVersion?: number;
  expenses: Expense[];
  savingSessions: SavingSession[];
  settings: AppSettings;
}

export type ActiveTab = 'daily' | 'report' | 'savings';
export type ReportPeriod = 'week' | 'month' | 'thirty' | 'all';
