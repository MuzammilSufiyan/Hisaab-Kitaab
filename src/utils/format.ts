import { DayKind, ExpenseCategory, TimeCategory } from '../types/finance';

export interface CategoryMeta {
  id: ExpenseCategory;
  label: string;
  shortLabel: string;
  accentHex: string;
  bgTintClass: string;
  textClass: string;
  barClass: string;
}

export const CATEGORIES: Record<ExpenseCategory, CategoryMeta> = {
  food: {
    id: 'food',
    label: 'Food & Dining',
    shortLabel: 'Dining',
    accentHex: '#0F766E',
    bgTintClass: 'bg-teal-50',
    textClass: 'text-teal-700',
    barClass: 'bg-teal-700',
  },
  groceries: {
    id: 'groceries',
    label: 'Groceries',
    shortLabel: 'Groceries',
    accentHex: '#15803D',
    bgTintClass: 'bg-emerald-50',
    textClass: 'text-emerald-700',
    barClass: 'bg-emerald-700',
  },
  transport: {
    id: 'transport',
    label: 'Transport',
    shortLabel: 'Transit',
    accentHex: '#0369A1',
    bgTintClass: 'bg-sky-50',
    textClass: 'text-sky-700',
    barClass: 'bg-sky-700',
  },
  bills: {
    id: 'bills',
    label: 'Bills & Utilities',
    shortLabel: 'Bills',
    accentHex: '#475569',
    bgTintClass: 'bg-slate-100',
    textClass: 'text-slate-700',
    barClass: 'bg-slate-600',
  },
  shopping: {
    id: 'shopping',
    label: 'Shopping',
    shortLabel: 'Shop',
    accentHex: '#B45309',
    bgTintClass: 'bg-amber-50',
    textClass: 'text-amber-700',
    barClass: 'bg-amber-600',
  },
  health: {
    id: 'health',
    label: 'Health & Care',
    shortLabel: 'Health',
    accentHex: '#BE123C',
    bgTintClass: 'bg-rose-50',
    textClass: 'text-rose-700',
    barClass: 'bg-rose-600',
  },
  leisure: {
    id: 'leisure',
    label: 'Leisure',
    shortLabel: 'Leisure',
    accentHex: '#4338CA',
    bgTintClass: 'bg-indigo-50',
    textClass: 'text-indigo-700',
    barClass: 'bg-indigo-600',
  },
  charity: {
    id: 'charity',
    label: 'Charity & Giving',
    shortLabel: 'Charity',
    accentHex: '#0D9488',
    bgTintClass: 'bg-teal-50',
    textClass: 'text-teal-700',
    barClass: 'bg-teal-600',
  },
  other: {
    id: 'other',
    label: 'Other',
    shortLabel: 'Other',
    accentHex: '#64748B',
    bgTintClass: 'bg-slate-100',
    textClass: 'text-slate-600',
    barClass: 'bg-slate-500',
  },
};

export const CATEGORY_LIST: CategoryMeta[] = Object.values(CATEGORIES);

export interface TimeCategoryMeta {
  id: TimeCategory;
  label: string;
  shortLabel: string;
  accentHex: string;
  bgTintClass: string;
  textClass: string;
  barClass: string;
}

export const TIME_CATEGORIES: Record<TimeCategory, TimeCategoryMeta> = {
  work: {
    id: 'work',
    label: 'Work & Focus',
    shortLabel: 'Work',
    accentHex: '#0F766E',
    bgTintClass: 'bg-teal-50',
    textClass: 'text-teal-700',
    barClass: 'bg-teal-700',
  },
  family: {
    id: 'family',
    label: 'Family & Social',
    shortLabel: 'Family',
    accentHex: '#B45309',
    bgTintClass: 'bg-amber-50',
    textClass: 'text-amber-700',
    barClass: 'bg-amber-600',
  },
  health: {
    id: 'health',
    label: 'Fitness & Health',
    shortLabel: 'Fitness',
    accentHex: '#15803D',
    bgTintClass: 'bg-emerald-50',
    textClass: 'text-emerald-700',
    barClass: 'bg-emerald-700',
  },
  learning: {
    id: 'learning',
    label: 'Study & Reading',
    shortLabel: 'Study',
    accentHex: '#0369A1',
    bgTintClass: 'bg-sky-50',
    textClass: 'text-sky-700',
    barClass: 'bg-sky-700',
  },
  prayer: {
    id: 'prayer',
    label: 'Prayer & Reflection',
    shortLabel: 'Prayer',
    accentHex: '#0D9488',
    bgTintClass: 'bg-teal-50',
    textClass: 'text-teal-700',
    barClass: 'bg-teal-600',
  },
  chores: {
    id: 'chores',
    label: 'Errands & Chores',
    shortLabel: 'Chores',
    accentHex: '#475569',
    bgTintClass: 'bg-slate-100',
    textClass: 'text-slate-700',
    barClass: 'bg-slate-600',
  },
  rest: {
    id: 'rest',
    label: 'Sleep & Rest',
    shortLabel: 'Rest',
    accentHex: '#4338CA',
    bgTintClass: 'bg-indigo-50',
    textClass: 'text-indigo-700',
    barClass: 'bg-indigo-600',
  },
  leisure: {
    id: 'leisure',
    label: 'Leisure & Screen',
    shortLabel: 'Leisure',
    accentHex: '#BE123C',
    bgTintClass: 'bg-rose-50',
    textClass: 'text-rose-700',
    barClass: 'bg-rose-600',
  },
};

export const TIME_CATEGORY_LIST: TimeCategoryMeta[] = Object.values(TIME_CATEGORIES);

export const DAY_KIND_LABELS: Record<DayKind, string> = {
  weekday: 'Weekday',
  weekend: 'Weekend',
  holiday: 'Holiday',
};

export function getDefaultDayKind(dateStr: string): DayKind {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  const dow = dt.getDay();
  return dow === 0 || dow === 6 ? 'weekend' : 'weekday';
}

export function getEffectiveDayKind(
  dateStr: string,
  overrides: Record<string, DayKind>
): DayKind {
  return overrides[dateStr] || getDefaultDayKind(dateStr);
}

export function formatDuration(totalMinutes: number): string {
  const safe = Math.max(0, Math.round(totalMinutes));
  const hrs = Math.floor(safe / 60);
  const mins = safe % 60;
  if (hrs === 0) return `${mins}m`;
  if (mins === 0) return `${hrs}h`;
  return `${hrs}h ${mins}m`;
}

export function formatHoursDecimal(totalMinutes: number): string {
  const hrs = Math.max(0, totalMinutes) / 60;
  return hrs >= 10 ? `${hrs.toFixed(1)}h` : `${hrs.toFixed(1)}h`;
}

export function toLocalDateString(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function shiftDate(baseDateStr: string, offsetDays: number): string {
  const [y, m, d] = baseDateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + offsetDays);
  return toLocalDateString(dt);
}

export function formatCurrency(amount: number, symbol: string, compact = false): string {
  const abs = Math.abs(amount);
  const sign = amount < 0 ? '-' : '';
  if (compact && abs >= 1000) {
    const k = abs / 1000;
    return `${sign}${symbol}${k % 1 === 0 ? k.toFixed(0) : k.toFixed(1)}k`;
  }
  const formatted = abs.toLocaleString('en-US', {
    minimumFractionDigits: abs % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  });
  return `${sign}${symbol}${formatted}`;
}

export function formatCurrencyExact(amount: number, symbol: string): string {
  const abs = Math.abs(amount);
  const sign = amount < 0 ? '-' : '';
  const formatted = abs.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return `${sign}${symbol}${formatted}`;
}

export function formatHumanDate(dateStr: string, todayStr: string): string {
  if (dateStr === todayStr) return 'Today';
  if (dateStr === shiftDate(todayStr, -1)) return 'Yesterday';
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}

export function getDayChipParts(dateStr: string): { weekday: string; dayNum: string; monthShort: string } {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return {
    weekday: dt.toLocaleDateString('en-US', { weekday: 'short' }).slice(0, 2),
    dayNum: String(d),
    monthShort: dt.toLocaleDateString('en-US', { month: 'short' }),
  };
}

export function daysBetween(startStr: string, endStr: string): number {
  const [y1, m1, d1] = startStr.split('-').map(Number);
  const [y2, m2, d2] = endStr.split('-').map(Number);
  const t1 = new Date(y1, m1 - 1, d1).getTime();
  const t2 = new Date(y2, m2 - 1, d2).getTime();
  return Math.round((t2 - t1) / (1000 * 60 * 60 * 24));
}

export function getSessionTotal(entries: { amount: number }[]): number {
  return entries.reduce((sum, entry) => sum + entry.amount, 0);
}

export function getLoanPaidAmount(repayments: { amount: number }[]): number {
  return repayments.reduce((sum, r) => sum + Math.max(0, r.amount), 0);
}

export function getLoanRemaining(loan: { amount: number; repayments: { amount: number }[] }): number {
  const paid = getLoanPaidAmount(loan.repayments);
  return Math.max(0, Math.round((loan.amount - paid) * 100) / 100);
}
