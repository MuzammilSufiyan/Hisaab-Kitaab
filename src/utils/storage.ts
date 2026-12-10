import {
  AppSettings,
  AppState,
  CategoryColorKey,
  CategoryIconKey,
  CustomCategoryItem,
  DayKind,
  Expense,
  ExpenseCategory,
  LoanDirection,
  LoanRecord,
  LoanRepayment,
  PaymentMethod,
  SavingEntry,
  SavingSession,
  SavingSessionKind,
  SavingSessionStatus,
  TimeCategory,
  TimeLog,
} from '../types/finance';
import {
  CATEGORY_COLOR_PALETTES,
  CATEGORY_ICON_OPTIONS,
  DEFAULT_EXPENSE_CATEGORIES,
  DEFAULT_TIME_CATEGORIES,
  deriveShortLabel,
  getEffectiveDayKind,
  resolveExpenseCategory,
  resolveTimeCategory,
  shiftDate,
  toLocalDateString,
} from './format';
import { exportTextFile } from './widgetBridge';

const STORAGE_KEY = 'tally_expense_tracker_v1';
const BACKUP_STORAGE_KEY = 'tally_expense_tracker_backup_v1';
const PRE_MIGRATION_STORAGE_KEY = 'tally_expense_tracker_pre_migration_v1';
const CORRUPT_STORAGE_KEY = 'tally_expense_tracker_corrupt_raw_v1';
const CURRENT_SCHEMA_VERSION = 5;

const DEFAULT_SETTINGS: AppSettings = {
  currencySymbol: '$',
  dailyBudget: 65,
  monthlyBudget: 1800,
};

const VALID_DEFAULT_CATEGORIES = new Set<string>(
  DEFAULT_EXPENSE_CATEGORIES.map((c) => c.id)
);
const VALID_METHODS = new Set<PaymentMethod>(['Card', 'Cash', 'Transfer']);
const VALID_SESSION_STATUSES = new Set<SavingSessionStatus>(['active', 'completed', 'paused']);
const VALID_SESSION_KINDS = new Set<SavingSessionKind>(['challenge', 'goal', 'sprint']);
const VALID_LOAN_DIRECTIONS = new Set<LoanDirection>(['lent', 'borrowed']);
const VALID_DAY_KINDS = new Set<DayKind>(['weekday', 'weekend', 'holiday']);
const VALID_DEFAULT_TIME_CATEGORIES = new Set<string>(
  DEFAULT_TIME_CATEGORIES.map((c) => c.id)
);
const VALID_COLOR_KEYS = new Set<string>(Object.keys(CATEGORY_COLOR_PALETTES));
const VALID_ICON_KEYS = new Set<string>(CATEGORY_ICON_OPTIONS.map((i) => i.key));

export function createSeedState(): AppState {
  const today = toLocalDateString();
  const now = Date.now();

  const expenses: Expense[] = [
    {
      id: 'exp-1',
      title: 'Pour-over coffee & croissant',
      amount: 8.5,
      category: 'food',
      method: 'Card',
      date: today,
      time: '08:35',
      createdAt: now - 3600 * 1000 * 5,
    },
    {
      id: 'exp-2',
      title: 'Metro transit pass top-up',
      amount: 14.0,
      category: 'transport',
      method: 'Card',
      date: today,
      time: '09:15',
      createdAt: now - 3600 * 1000 * 4,
    },
    {
      id: 'exp-3',
      title: 'Fresh produce & oat milk',
      amount: 24.8,
      category: 'groceries',
      method: 'Card',
      date: today,
      time: '13:10',
      createdAt: now - 3600 * 1000 * 2,
    },
    {
      id: 'exp-4',
      title: 'Neighborhood ramen bowl',
      amount: 17.5,
      category: 'food',
      method: 'Cash',
      date: shiftDate(today, -1),
      time: '19:20',
      createdAt: now - 86400 * 1000,
    },
    {
      id: 'exp-5',
      title: 'Pharmacy vitamins',
      amount: 21.0,
      category: 'health',
      method: 'Card',
      date: shiftDate(today, -1),
      time: '16:05',
      createdAt: now - 86400 * 1000 - 5000,
    },
    {
      id: 'exp-6',
      title: 'Weekly market basket',
      amount: 58.4,
      category: 'groceries',
      method: 'Card',
      date: shiftDate(today, -2),
      time: '11:40',
      createdAt: now - 86400 * 1000 * 2,
    },
    {
      id: 'exp-7',
      title: 'Indie cinema ticket',
      amount: 16.0,
      category: 'leisure',
      method: 'Card',
      date: shiftDate(today, -2),
      time: '20:00',
      createdAt: now - 86400 * 1000 * 2 - 5000,
    },
    {
      id: 'exp-8',
      title: 'Fiber internet monthly bill',
      amount: 54.0,
      category: 'bills',
      method: 'Transfer',
      date: shiftDate(today, -3),
      time: '10:00',
      createdAt: now - 86400 * 1000 * 3,
    },
    {
      id: 'exp-9',
      title: 'Evening cab ride home',
      amount: 19.25,
      category: 'transport',
      method: 'Card',
      date: shiftDate(today, -4),
      time: '22:15',
      createdAt: now - 86400 * 1000 * 4,
    },
    {
      id: 'exp-10',
      title: 'Desk lamp & notebook',
      amount: 34.9,
      category: 'shopping',
      method: 'Card',
      date: shiftDate(today, -5),
      time: '15:30',
      createdAt: now - 86400 * 1000 * 5,
    },
    {
      id: 'exp-11',
      title: 'Bistro lunch with team',
      amount: 26.5,
      category: 'food',
      method: 'Card',
      date: shiftDate(today, -6),
      time: '12:50',
      createdAt: now - 86400 * 1000 * 6,
    },
    {
      id: 'exp-12',
      title: 'Electricity utility bill',
      amount: 72.0,
      category: 'bills',
      method: 'Transfer',
      date: shiftDate(today, -8),
      time: '09:30',
      createdAt: now - 86400 * 1000 * 8,
    },
    {
      id: 'exp-13',
      title: 'Running socks & water bottle',
      amount: 29.0,
      category: 'health',
      method: 'Card',
      date: shiftDate(today, -10),
      time: '17:45',
      createdAt: now - 86400 * 1000 * 10,
    },
    {
      id: 'exp-14',
      title: 'Supermarket pantry restock',
      amount: 64.2,
      category: 'groceries',
      method: 'Card',
      date: shiftDate(today, -12),
      time: '18:10',
      createdAt: now - 86400 * 1000 * 12,
    },
  ];

  const savingSessions: SavingSession[] = [
    {
      id: 'sav-1',
      name: 'No-Impulse Sprint',
      description: 'Redirect skipped delivery fees and impulse buys into a 14-day sprint.',
      targetAmount: 300,
      startDate: shiftDate(today, -9),
      endDate: shiftDate(today, 5),
      status: 'active',
      kind: 'sprint',
      entries: [
        {
          id: 'se-1',
          amount: 65,
          note: 'Skipped weekend online cart',
          date: shiftDate(today, -8),
          createdAt: now - 86400 * 1000 * 8,
        },
        {
          id: 'se-2',
          amount: 45,
          note: 'Cooked dinner 3 nights in a row',
          date: shiftDate(today, -5),
          createdAt: now - 86400 * 1000 * 5,
        },
        {
          id: 'se-3',
          amount: 50,
          note: 'Mid-sprint budget surplus',
          date: shiftDate(today, -2),
          createdAt: now - 86400 * 1000 * 2,
        },
        {
          id: 'se-4',
          amount: 25,
          note: 'Walked instead of rideshare',
          date: today,
          createdAt: now - 3600 * 1000 * 3,
        },
      ],
    },
    {
      id: 'sav-2',
      name: 'Kyoto Spring Trip',
      description: 'Dedicated travel session for rail pass, stays, and food.',
      targetAmount: 1500,
      startDate: shiftDate(today, -45),
      endDate: shiftDate(today, 75),
      status: 'active',
      kind: 'goal',
      entries: [
        {
          id: 'se-5',
          amount: 400,
          note: 'Monthly paycheck transfer',
          date: shiftDate(today, -32),
          createdAt: now - 86400 * 1000 * 32,
        },
        {
          id: 'se-6',
          amount: 290,
          note: 'Freelance side project payout',
          date: shiftDate(today, -16),
          createdAt: now - 86400 * 1000 * 16,
        },
        {
          id: 'se-7',
          amount: 150,
          note: 'Weekly automated set-aside',
          date: shiftDate(today, -3),
          createdAt: now - 86400 * 1000 * 3,
        },
      ],
    },
    {
      id: 'sav-3',
      name: 'Home Coffee Challenge',
      description: 'Save $6 each weekday by brewing coffee and packing lunch.',
      targetAmount: 180,
      startDate: shiftDate(today, -14),
      endDate: shiftDate(today, 16),
      status: 'active',
      kind: 'challenge',
      entries: [
        {
          id: 'se-8',
          amount: 36,
          note: 'Week 1 weekday brews',
          date: shiftDate(today, -7),
          createdAt: now - 86400 * 1000 * 7,
        },
        {
          id: 'se-9',
          amount: 42,
          note: 'Week 2 packed lunches',
          date: shiftDate(today, -1),
          createdAt: now - 86400 * 1000,
        },
      ],
    },
    {
      id: 'sav-4',
      name: 'Rainy Day Cushion',
      description: 'Completed 30-day starter reserve session.',
      targetAmount: 500,
      startDate: shiftDate(today, -60),
      endDate: shiftDate(today, -30),
      status: 'completed',
      kind: 'goal',
      entries: [
        {
          id: 'se-10',
          amount: 250,
          note: 'Initial reserve deposit',
          date: shiftDate(today, -58),
          createdAt: now - 86400 * 1000 * 58,
        },
        {
          id: 'se-11',
          amount: 250,
          note: 'Final milestone deposit',
          date: shiftDate(today, -31),
          createdAt: now - 86400 * 1000 * 31,
        },
      ],
    },
  ];

  const loans: LoanRecord[] = [
    {
      id: 'loan-1',
      person: 'Aarav Mehta',
      direction: 'lent',
      amount: 120,
      note: 'Dinner split & concert tickets',
      date: shiftDate(today, -6),
      dueDate: shiftDate(today, 8),
      method: 'Transfer',
      repayments: [
        {
          id: 'lr-1',
          amount: 45,
          note: 'First transfer',
          date: shiftDate(today, -2),
          createdAt: now - 86400 * 1000 * 2,
        },
      ],
      createdAt: now - 86400 * 1000 * 6,
    },
    {
      id: 'loan-2',
      person: 'Sara Khan',
      direction: 'borrowed',
      amount: 60,
      note: 'Cash for cab & pharmacy',
      date: shiftDate(today, -3),
      dueDate: shiftDate(today, 4),
      method: 'Cash',
      repayments: [],
      createdAt: now - 86400 * 1000 * 3,
    },
    {
      id: 'loan-3',
      person: 'Rohan Patel',
      direction: 'lent',
      amount: 85,
      note: 'Train booking share',
      date: shiftDate(today, -14),
      dueDate: shiftDate(today, -5),
      method: 'Card',
      repayments: [
        {
          id: 'lr-2',
          amount: 85,
          note: 'Settled in full',
          date: shiftDate(today, -5),
          createdAt: now - 86400 * 1000 * 5,
        },
      ],
      createdAt: now - 86400 * 1000 * 14,
    },
  ];

  // Build realistic sample time logs anchored to actual weekday, weekend, and holiday dates
  const recentDates = Array.from({ length: 10 }, (_, idx) => shiftDate(today, -idx));
  const findRecentDate = (isWeekend: boolean, skipDate?: string) =>
    recentDates.find((d) => {
      if (d === skipDate) return false;
      const [yy, mm, dd] = d.split('-').map(Number);
      const dow = new Date(yy, mm - 1, dd).getDay();
      return isWeekend ? dow === 0 || dow === 6 : dow >= 1 && dow <= 5;
    }) || today;

  const weekdayOne = findRecentDate(false);
  const weekdayTwo = findRecentDate(false, weekdayOne);
  const holidayDate = findRecentDate(false, weekdayTwo === weekdayOne ? undefined : weekdayTwo);
  const weekendOne = findRecentDate(true);

  const dayTypeOverrides: Record<string, DayKind> = {
    [holidayDate]: 'holiday',
  };

  const timeLogs: TimeLog[] = [
    {
      id: 'tl-1',
      title: 'Deep work sprint',
      category: 'work',
      minutes: 270,
      date: weekdayOne,
      startTime: '09:30',
      note: 'Core tasks and meetings',
      createdAt: now - 3600 * 1000 * 6,
    },
    {
      id: 'tl-2',
      title: 'Morning walk & stretch',
      category: 'health',
      minutes: 45,
      date: weekdayOne,
      startTime: '07:00',
      note: 'Outdoor brisk walk',
      createdAt: now - 3600 * 1000 * 8,
    },
    {
      id: 'tl-3',
      title: 'Evening reading',
      category: 'learning',
      minutes: 50,
      date: weekdayOne,
      startTime: '21:00',
      note: 'Non-fiction chapter',
      createdAt: now - 3600 * 1000 * 2,
    },
    {
      id: 'tl-4',
      title: 'Night sleep',
      category: 'rest',
      minutes: 420,
      date: weekdayOne,
      startTime: '23:00',
      note: '7 hours sleep',
      createdAt: now - 3600 * 1000 * 9,
    },
    {
      id: 'tl-5',
      title: 'Office & project review',
      category: 'work',
      minutes: 450,
      date: weekdayTwo,
      startTime: '09:00',
      note: 'Full weekday shift',
      createdAt: now - 86400 * 1000 * 2,
    },
    {
      id: 'tl-6',
      title: 'Prayer & quiet reflection',
      category: 'prayer',
      minutes: 45,
      date: weekdayTwo,
      startTime: '06:00',
      note: 'Morning & evening routine',
      createdAt: now - 86400 * 1000 * 2 - 5000,
    },
    {
      id: 'tl-7',
      title: 'Family brunch & outing',
      category: 'family',
      minutes: 210,
      date: weekendOne,
      startTime: '10:30',
      note: 'Quality time with family',
      createdAt: now - 86400 * 1000 * 3,
    },
    {
      id: 'tl-8',
      title: 'Weekly grocery & home chores',
      category: 'chores',
      minutes: 120,
      date: weekendOne,
      startTime: '15:00',
      note: 'Pantry restock and laundry',
      createdAt: now - 86400 * 1000 * 3 - 4000,
    },
    {
      id: 'tl-9',
      title: 'Weekend sleep-in',
      category: 'rest',
      minutes: 510,
      date: weekendOne,
      startTime: '23:30',
      note: '8.5 hours rest',
      createdAt: now - 86400 * 1000 * 3 - 8000,
    },
    {
      id: 'tl-10',
      title: 'Holiday visit & lunch',
      category: 'family',
      minutes: 240,
      date: holidayDate,
      startTime: '12:00',
      note: 'Public holiday gathering',
      createdAt: now - 86400 * 1000 * 5,
    },
    {
      id: 'tl-11',
      title: 'Movie & unwind',
      category: 'leisure',
      minutes: 150,
      date: holidayDate,
      startTime: '19:30',
      note: 'Evening relaxation',
      createdAt: now - 86400 * 1000 * 5 - 3000,
    },
    {
      id: 'tl-12',
      title: 'Holiday rest',
      category: 'rest',
      minutes: 480,
      date: holidayDate,
      startTime: '23:00',
      note: '8 hours sleep',
      createdAt: now - 86400 * 1000 * 5 - 6000,
    },
  ];

  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    expenses,
    savingSessions,
    loans,
    timeLogs,
    dayTypeOverrides,
    expenseCategories: DEFAULT_EXPENSE_CATEGORIES.map((c) => ({ ...c })),
    timeCategories: DEFAULT_TIME_CATEGORIES.map((c) => ({ ...c })),
    settings: { ...DEFAULT_SETTINGS },
  };
}

function normalizeCategoryList(
  raw: unknown,
  defaults: CustomCategoryItem[],
  fallbackIcon: CategoryIconKey,
  fallbackColor: CategoryColorKey
): CustomCategoryItem[] {
  if (!Array.isArray(raw) || raw.length === 0) {
    return defaults.map((d) => ({ ...d }));
  }

  const defaultById = new Map(defaults.map((d) => [d.id, d]));
  const seen = new Set<string>();
  const normalized: CustomCategoryItem[] = [];

  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const obj = item as Partial<CustomCategoryItem>;
    const id = typeof obj.id === 'string' ? obj.id.trim() : '';
    if (!id || seen.has(id)) continue;
    seen.add(id);

    const def = defaultById.get(id);
    const label =
      typeof obj.label === 'string' && obj.label.trim()
        ? obj.label.trim().slice(0, 32)
        : def?.label || 'Category';
    const shortLabel =
      typeof obj.shortLabel === 'string' && obj.shortLabel.trim()
        ? obj.shortLabel.trim().slice(0, 14)
        : deriveShortLabel(label);
    const icon: CategoryIconKey =
      typeof obj.icon === 'string' && VALID_ICON_KEYS.has(obj.icon)
        ? (obj.icon as CategoryIconKey)
        : def?.icon || fallbackIcon;
    const color: CategoryColorKey =
      typeof obj.color === 'string' && VALID_COLOR_KEYS.has(obj.color)
        ? (obj.color as CategoryColorKey)
        : def?.color || fallbackColor;

    normalized.push({
      id,
      label,
      shortLabel,
      icon,
      color,
      hidden: Boolean(obj.hidden),
      isDefault: Boolean(def || obj.isDefault),
    });
  }

  if (normalized.length === 0) {
    return defaults.map((d) => ({ ...d }));
  }

  // Ensure at least one category remains visible
  if (!normalized.some((c) => !c.hidden)) {
    normalized[0] = { ...normalized[0], hidden: false };
  }

  return normalized;
}

function normalizeExpense(
  raw: unknown,
  fallbackIndex: number,
  validCategoryIds: Set<string>
): Expense | null {
  if (!raw || typeof raw !== 'object') return null;
  const item = raw as Partial<Expense>;
  const amount = Number(item.amount);
  if (!Number.isFinite(amount) || amount < 0) return null;

  const today = toLocalDateString();
  const category: ExpenseCategory =
    typeof item.category === 'string' &&
    item.category.trim() &&
    (validCategoryIds.has(item.category) || VALID_DEFAULT_CATEGORIES.has(item.category))
      ? item.category.trim()
      : 'other';
  const method: PaymentMethod =
    typeof item.method === 'string' && VALID_METHODS.has(item.method as PaymentMethod)
      ? (item.method as PaymentMethod)
      : 'Card';

  return {
    id: typeof item.id === 'string' && item.id ? item.id : `exp-migrated-${Date.now()}-${fallbackIndex}`,
    title: typeof item.title === 'string' && item.title.trim() ? item.title : 'Expense',
    amount,
    category,
    method,
    date: typeof item.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(item.date) ? item.date : today,
    time: typeof item.time === 'string' && /^\d{2}:\d{2}$/.test(item.time) ? item.time : '12:00',
    createdAt:
      typeof item.createdAt === 'number' && Number.isFinite(item.createdAt)
        ? item.createdAt
        : Date.now(),
  };
}

function normalizeSavingEntry(raw: unknown, fallbackIndex: number): SavingEntry | null {
  if (!raw || typeof raw !== 'object') return null;
  const item = raw as Partial<SavingEntry>;
  const amount = Number(item.amount);
  if (!Number.isFinite(amount)) return null;

  return {
    id: typeof item.id === 'string' && item.id ? item.id : `se-migrated-${Date.now()}-${fallbackIndex}`,
    amount,
    note: typeof item.note === 'string' ? item.note : '',
    date:
      typeof item.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(item.date)
        ? item.date
        : toLocalDateString(),
    createdAt:
      typeof item.createdAt === 'number' && Number.isFinite(item.createdAt)
        ? item.createdAt
        : Date.now(),
  };
}

function normalizeSavingSession(raw: unknown, fallbackIndex: number): SavingSession | null {
  if (!raw || typeof raw !== 'object') return null;
  const item = raw as Partial<SavingSession>;
  const targetAmount = Number(item.targetAmount);
  const entries = Array.isArray(item.entries)
    ? item.entries
        .map((entry, idx) => normalizeSavingEntry(entry, idx))
        .filter((entry): entry is SavingEntry => entry !== null)
    : [];

  const status: SavingSessionStatus =
    typeof item.status === 'string' && VALID_SESSION_STATUSES.has(item.status as SavingSessionStatus)
      ? (item.status as SavingSessionStatus)
      : 'active';

  const kind: SavingSessionKind =
    typeof item.kind === 'string' && VALID_SESSION_KINDS.has(item.kind as SavingSessionKind)
      ? (item.kind as SavingSessionKind)
      : 'goal';

  return {
    id: typeof item.id === 'string' && item.id ? item.id : `sav-migrated-${Date.now()}-${fallbackIndex}`,
    name: typeof item.name === 'string' && item.name.trim() ? item.name : 'Saving session',
    description: typeof item.description === 'string' ? item.description : '',
    targetAmount: Number.isFinite(targetAmount) && targetAmount > 0 ? targetAmount : 100,
    startDate:
      typeof item.startDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(item.startDate)
        ? item.startDate
        : toLocalDateString(),
    endDate:
      typeof item.endDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(item.endDate)
        ? item.endDate
        : null,
    status,
    kind,
    entries,
  };
}

function normalizeLoanRepayment(raw: unknown, fallbackIndex: number): LoanRepayment | null {
  if (!raw || typeof raw !== 'object') return null;
  const item = raw as Partial<LoanRepayment>;
  const amount = Number(item.amount);
  if (!Number.isFinite(amount) || amount <= 0) return null;

  return {
    id:
      typeof item.id === 'string' && item.id
        ? item.id
        : `lr-migrated-${Date.now()}-${fallbackIndex}`,
    amount,
    note: typeof item.note === 'string' ? item.note : '',
    date:
      typeof item.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(item.date)
        ? item.date
        : toLocalDateString(),
    createdAt:
      typeof item.createdAt === 'number' && Number.isFinite(item.createdAt)
        ? item.createdAt
        : Date.now(),
  };
}

function normalizeLoanRecord(raw: unknown, fallbackIndex: number): LoanRecord | null {
  if (!raw || typeof raw !== 'object') return null;
  const item = raw as Partial<LoanRecord>;
  const amount = Number(item.amount);
  if (!Number.isFinite(amount) || amount <= 0) return null;

  const direction: LoanDirection =
    typeof item.direction === 'string' &&
    VALID_LOAN_DIRECTIONS.has(item.direction as LoanDirection)
      ? (item.direction as LoanDirection)
      : 'lent';

  const method: PaymentMethod =
    typeof item.method === 'string' && VALID_METHODS.has(item.method as PaymentMethod)
      ? (item.method as PaymentMethod)
      : 'Transfer';

  const repayments = Array.isArray(item.repayments)
    ? item.repayments
        .map((r, idx) => normalizeLoanRepayment(r, idx))
        .filter((r): r is LoanRepayment => r !== null)
    : [];

  return {
    id:
      typeof item.id === 'string' && item.id
        ? item.id
        : `loan-migrated-${Date.now()}-${fallbackIndex}`,
    person:
      typeof item.person === 'string' && item.person.trim()
        ? item.person.trim()
        : 'Contact',
    direction,
    amount,
    note: typeof item.note === 'string' ? item.note : '',
    date:
      typeof item.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(item.date)
        ? item.date
        : toLocalDateString(),
    dueDate:
      typeof item.dueDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(item.dueDate)
        ? item.dueDate
        : null,
    method,
    repayments,
    createdAt:
      typeof item.createdAt === 'number' && Number.isFinite(item.createdAt)
        ? item.createdAt
        : Date.now(),
  };
}

function normalizeSettings(raw: unknown): AppSettings {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_SETTINGS };
  const s = raw as Partial<AppSettings>;
  return {
    currencySymbol:
      typeof s.currencySymbol === 'string' && s.currencySymbol.trim()
        ? s.currencySymbol
        : DEFAULT_SETTINGS.currencySymbol,
    dailyBudget:
      typeof s.dailyBudget === 'number' && Number.isFinite(s.dailyBudget) && s.dailyBudget >= 1
        ? s.dailyBudget
        : DEFAULT_SETTINGS.dailyBudget,
    monthlyBudget:
      typeof s.monthlyBudget === 'number' && Number.isFinite(s.monthlyBudget) && s.monthlyBudget >= 1
        ? s.monthlyBudget
        : DEFAULT_SETTINGS.monthlyBudget,
  };
}

function normalizeTimeLog(
  raw: unknown,
  fallbackIndex: number,
  validTimeCategoryIds: Set<string>
): TimeLog | null {
  if (!raw || typeof raw !== 'object') return null;
  const item = raw as Partial<TimeLog>;
  const minutes = Number(item.minutes);
  if (!Number.isFinite(minutes) || minutes <= 0) return null;

  const category: TimeCategory =
    typeof item.category === 'string' &&
    item.category.trim() &&
    (validTimeCategoryIds.has(item.category) || VALID_DEFAULT_TIME_CATEGORIES.has(item.category))
      ? item.category.trim()
      : 'work';

  return {
    id:
      typeof item.id === 'string' && item.id
        ? item.id
        : `tl-migrated-${Date.now()}-${fallbackIndex}`,
    title:
      typeof item.title === 'string' && item.title.trim()
        ? item.title.trim()
        : 'Time entry',
    category,
    minutes: Math.min(1440, Math.round(minutes)),
    date:
      typeof item.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(item.date)
        ? item.date
        : toLocalDateString(),
    startTime:
      typeof item.startTime === 'string' && /^\d{2}:\d{2}$/.test(item.startTime)
        ? item.startTime
        : '09:00',
    note: typeof item.note === 'string' ? item.note : '',
    createdAt:
      typeof item.createdAt === 'number' && Number.isFinite(item.createdAt)
        ? item.createdAt
        : Date.now(),
  };
}

function normalizeDayTypeOverrides(raw: unknown): Record<string, DayKind> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const result: Record<string, DayKind> = {};
  for (const [dateKey, val] of Object.entries(raw as Record<string, unknown>)) {
    if (
      /^\d{4}-\d{2}-\d{2}$/.test(dateKey) &&
      typeof val === 'string' &&
      VALID_DAY_KINDS.has(val as DayKind)
    ) {
      result[dateKey] = val as DayKind;
    }
  }
  return result;
}

function normalizeAppState(parsed: unknown): AppState | null {
  if (!parsed || typeof parsed !== 'object') {
    return null;
  }
  const obj = parsed as Partial<AppState>;

  const expenseCategories = normalizeCategoryList(
    obj.expenseCategories,
    DEFAULT_EXPENSE_CATEGORIES,
    'tag',
    'slate'
  );
  const timeCategories = normalizeCategoryList(
    obj.timeCategories,
    DEFAULT_TIME_CATEGORIES,
    'work',
    'teal'
  );

  const validExpenseIds = new Set(expenseCategories.map((c) => c.id));
  const validTimeIds = new Set(timeCategories.map((c) => c.id));

  const expenses = Array.isArray(obj.expenses)
    ? obj.expenses
        .map((item, idx) => normalizeExpense(item, idx, validExpenseIds))
        .filter((item): item is Expense => item !== null)
    : [];

  const savingSessions = Array.isArray(obj.savingSessions)
    ? obj.savingSessions
        .map((item, idx) => normalizeSavingSession(item, idx))
        .filter((item): item is SavingSession => item !== null)
    : [];

  const loans = Array.isArray(obj.loans)
    ? obj.loans
        .map((item, idx) => normalizeLoanRecord(item, idx))
        .filter((item): item is LoanRecord => item !== null)
    : [];

  const timeLogs = Array.isArray(obj.timeLogs)
    ? obj.timeLogs
        .map((item, idx) => normalizeTimeLog(item, idx, validTimeIds))
        .filter((item): item is TimeLog => item !== null)
    : [];

  const dayTypeOverrides = normalizeDayTypeOverrides(obj.dayTypeOverrides);
  const settings = normalizeSettings(obj.settings);
  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    expenses,
    savingSessions,
    loans,
    timeLogs,
    dayTypeOverrides,
    expenseCategories,
    timeCategories,
    settings,
  };
}

function tryRestoreFromBackupKey(): AppState | null {
  try {
    const backupRaw = localStorage.getItem(BACKUP_STORAGE_KEY);
    if (!backupRaw) return null;
    return normalizeAppState(JSON.parse(backupRaw));
  } catch {
    return null;
  }
}

export function loadAppState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const restored = tryRestoreFromBackupKey();
      if (restored) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(restored));
        return restored;
      }
      const seed = createSeedState();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
      localStorage.setItem(BACKUP_STORAGE_KEY, JSON.stringify(seed));
      return seed;
    }

    const parsed = JSON.parse(raw) as Partial<AppState> | null;
    const migrated = normalizeAppState(parsed);
    if (!migrated) {
      localStorage.setItem(CORRUPT_STORAGE_KEY, raw);
      const restored = tryRestoreFromBackupKey();
      if (restored) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(restored));
        return restored;
      }
      return createSeedState();
    }

    if (parsed?.schemaVersion !== CURRENT_SCHEMA_VERSION) {
      try {
        localStorage.setItem(PRE_MIGRATION_STORAGE_KEY, raw);
      } catch {
        // Ignore quota error for pre-migration safety copy
      }
      const serialized = JSON.stringify(migrated);
      localStorage.setItem(STORAGE_KEY, serialized);
      localStorage.setItem(BACKUP_STORAGE_KEY, serialized);
    }

    return migrated;
  } catch {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) localStorage.setItem(CORRUPT_STORAGE_KEY, raw);
    } catch {
      // Ignore storage error
    }
    const restored = tryRestoreFromBackupKey();
    return restored || createSeedState();
  }
}

export function saveAppState(state: AppState): void {
  try {
    const serialized = JSON.stringify({
      ...state,
      schemaVersion: CURRENT_SCHEMA_VERSION,
    });
    localStorage.setItem(STORAGE_KEY, serialized);
    localStorage.setItem(BACKUP_STORAGE_KEY, serialized);
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function parseBackupJson(rawText: string): AppState | null {
  try {
    const parsed = JSON.parse(rawText) as Partial<AppState> | null;
    if (!parsed || typeof parsed !== 'object') return null;
    const hasRecognizableArray =
      Array.isArray(parsed.expenses) ||
      Array.isArray(parsed.savingSessions) ||
      Array.isArray(parsed.loans) ||
      Array.isArray(parsed.timeLogs);
    if (!hasRecognizableArray) return null;
    return normalizeAppState(parsed);
  } catch {
    return null;
  }
}

export async function exportFullBackup(state: AppState): Promise<void> {
  const payload = JSON.stringify(
    {
      ...state,
      schemaVersion: CURRENT_SCHEMA_VERSION,
      exportedAt: new Date().toISOString(),
    },
    null,
    2
  );
  await exportTextFile(
    `hisab-kitab-backup-${toLocalDateString()}.json`,
    payload,
    'application/json'
  );
}

export function exportExpensesToCsv(
  expenses: Expense[],
  currencySymbol: string,
  expenseCategories?: CustomCategoryItem[]
): Promise<void> {
  const header = ['Date', 'Time', 'Title', 'Category', 'Method', `Amount (${currencySymbol})`];
  const rows = [...expenses]
    .sort((a, b) => (a.date === b.date ? b.time.localeCompare(a.time) : b.date.localeCompare(a.date)))
    .map((e) => {
      const catLabel = resolveExpenseCategory(e.category, expenseCategories).label;
      return [
        e.date,
        e.time,
        `"${e.title.replace(/"/g, '""')}"`,
        `"${catLabel.replace(/"/g, '""')}"`,
        e.method,
        e.amount.toFixed(2),
      ];
    });

  const csvContent = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
  return exportTextFile(
    `hisab-kitab-expenses-${toLocalDateString()}.csv`,
    csvContent,
    'text/csv'
  );
}

export function exportTimeLogsToCsv(
  timeLogs: TimeLog[],
  dayTypeOverrides: Record<string, DayKind>,
  timeCategories?: CustomCategoryItem[]
): Promise<void> {
  const header = ['Date', 'Day Type', 'Start Time', 'Activity', 'Category', 'Minutes', 'Hours', 'Note'];
  const rows = [...timeLogs]
    .sort((a, b) =>
      a.date === b.date
        ? b.startTime.localeCompare(a.startTime)
        : b.date.localeCompare(a.date)
    )
    .map((log) => {
      const catLabel = resolveTimeCategory(log.category, timeCategories).label;
      return [
        log.date,
        getEffectiveDayKind(log.date, dayTypeOverrides),
        log.startTime,
        `"${log.title.replace(/"/g, '""')}"`,
        `"${catLabel.replace(/"/g, '""')}"`,
        String(log.minutes),
        (log.minutes / 60).toFixed(2),
        `"${log.note.replace(/"/g, '""')}"`,
      ];
    });

  const csvContent = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
  return exportTextFile(
    `hisab-kitab-time-routine-${toLocalDateString()}.csv`,
    csvContent,
    'text/csv'
  );
}
