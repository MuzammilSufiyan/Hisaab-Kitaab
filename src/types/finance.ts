export type DefaultExpenseCategory =
  | 'food'
  | 'groceries'
  | 'transport'
  | 'bills'
  | 'shopping'
  | 'health'
  | 'leisure'
  | 'charity'
  | 'other';

export type ExpenseCategory = string;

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

export type LoanDirection = 'lent' | 'borrowed';

export interface LoanRepayment {
  id: string;
  amount: number;
  note: string;
  date: string; // YYYY-MM-DD
  createdAt: number;
}

export interface LoanRecord {
  id: string;
  person: string;
  direction: LoanDirection;
  amount: number;
  note: string;
  date: string; // YYYY-MM-DD
  dueDate: string | null; // YYYY-MM-DD or null
  method: PaymentMethod;
  repayments: LoanRepayment[];
  createdAt: number;
}

export type DayKind = 'weekday' | 'weekend' | 'holiday';

export type DefaultTimeCategory =
  | 'work'
  | 'family'
  | 'health'
  | 'chores'
  | 'learning'
  | 'prayer'
  | 'rest'
  | 'leisure';

export type TimeCategory = string;

export interface TimeLog {
  id: string;
  title: string;
  category: TimeCategory;
  minutes: number;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  note: string;
  createdAt: number;
}

export type CategoryColorKey =
  | 'teal'
  | 'emerald'
  | 'sky'
  | 'slate'
  | 'amber'
  | 'rose'
  | 'indigo'
  | 'violet';

export type CategoryIconKey =
  | 'utensils'
  | 'coffee'
  | 'groceries'
  | 'transport'
  | 'car'
  | 'bills'
  | 'shopping'
  | 'health'
  | 'fitness'
  | 'leisure'
  | 'charity'
  | 'tag'
  | 'work'
  | 'laptop'
  | 'family'
  | 'learning'
  | 'prayer'
  | 'chores'
  | 'rest'
  | 'travel'
  | 'gift'
  | 'wrench'
  | 'music'
  | 'zap';

export interface CustomCategoryItem {
  id: string;
  label: string;
  shortLabel: string;
  icon: CategoryIconKey;
  color: CategoryColorKey;
  hidden?: boolean;
  isDefault?: boolean;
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
  loans: LoanRecord[];
  timeLogs: TimeLog[];
  dayTypeOverrides: Record<string, DayKind>;
  expenseCategories: CustomCategoryItem[];
  timeCategories: CustomCategoryItem[];
  settings: AppSettings;
}

export type ActiveTab = 'daily' | 'report' | 'savings' | 'loans' | 'time';
export type ReportPeriod = 'week' | 'month' | 'thirty' | 'all';
