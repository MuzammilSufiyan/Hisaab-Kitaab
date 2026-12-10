import {
  CategoryColorKey,
  CategoryIconKey,
  CustomCategoryItem,
  DayKind,
  DefaultExpenseCategory,
  DefaultTimeCategory,
} from '../types/finance';

export interface CategoryColorPalette {
  key: CategoryColorKey;
  label: string;
  accentHex: string;
  bgTintClass: string;
  textClass: string;
  barClass: string;
  swatchClass: string;
}

export const CATEGORY_COLOR_PALETTES: Record<CategoryColorKey, CategoryColorPalette> = {
  teal: {
    key: 'teal',
    label: 'Teal',
    accentHex: '#0F766E',
    bgTintClass: 'bg-teal-50',
    textClass: 'text-teal-700',
    barClass: 'bg-teal-700',
    swatchClass: 'bg-teal-700',
  },
  emerald: {
    key: 'emerald',
    label: 'Emerald',
    accentHex: '#15803D',
    bgTintClass: 'bg-emerald-50',
    textClass: 'text-emerald-700',
    barClass: 'bg-emerald-700',
    swatchClass: 'bg-emerald-700',
  },
  sky: {
    key: 'sky',
    label: 'Sky',
    accentHex: '#0369A1',
    bgTintClass: 'bg-sky-50',
    textClass: 'text-sky-700',
    barClass: 'bg-sky-700',
    swatchClass: 'bg-sky-700',
  },
  slate: {
    key: 'slate',
    label: 'Slate',
    accentHex: '#475569',
    bgTintClass: 'bg-slate-100',
    textClass: 'text-slate-700',
    barClass: 'bg-slate-600',
    swatchClass: 'bg-slate-600',
  },
  amber: {
    key: 'amber',
    label: 'Amber',
    accentHex: '#B45309',
    bgTintClass: 'bg-amber-50',
    textClass: 'text-amber-700',
    barClass: 'bg-amber-600',
    swatchClass: 'bg-amber-600',
  },
  rose: {
    key: 'rose',
    label: 'Rose',
    accentHex: '#BE123C',
    bgTintClass: 'bg-rose-50',
    textClass: 'text-rose-700',
    barClass: 'bg-rose-600',
    swatchClass: 'bg-rose-600',
  },
  indigo: {
    key: 'indigo',
    label: 'Indigo',
    accentHex: '#4338CA',
    bgTintClass: 'bg-indigo-50',
    textClass: 'text-indigo-700',
    barClass: 'bg-indigo-600',
    swatchClass: 'bg-indigo-600',
  },
  violet: {
    key: 'violet',
    label: 'Violet',
    accentHex: '#7C3AED',
    bgTintClass: 'bg-violet-50',
    textClass: 'text-violet-700',
    barClass: 'bg-violet-600',
    swatchClass: 'bg-violet-600',
  },
};

export const CATEGORY_COLOR_LIST: CategoryColorPalette[] = Object.values(CATEGORY_COLOR_PALETTES);

export const CATEGORY_ICON_OPTIONS: { key: CategoryIconKey; label: string }[] = [
  { key: 'utensils', label: 'Dining' },
  { key: 'coffee', label: 'Coffee' },
  { key: 'groceries', label: 'Groceries' },
  { key: 'transport', label: 'Transit' },
  { key: 'car', label: 'Car' },
  { key: 'bills', label: 'Bills' },
  { key: 'shopping', label: 'Shopping' },
  { key: 'health', label: 'Health' },
  { key: 'fitness', label: 'Fitness' },
  { key: 'leisure', label: 'Leisure' },
  { key: 'charity', label: 'Charity' },
  { key: 'work', label: 'Work' },
  { key: 'laptop', label: 'Tech' },
  { key: 'family', label: 'Family' },
  { key: 'learning', label: 'Study' },
  { key: 'prayer', label: 'Prayer' },
  { key: 'chores', label: 'Home' },
  { key: 'rest', label: 'Sleep' },
  { key: 'travel', label: 'Travel' },
  { key: 'gift', label: 'Gift' },
  { key: 'wrench', label: 'Repairs' },
  { key: 'music', label: 'Music' },
  { key: 'zap', label: 'Energy' },
  { key: 'tag', label: 'General' },
];

export const DEFAULT_EXPENSE_CATEGORIES: CustomCategoryItem[] = [
  { id: 'food', label: 'Food & Dining', shortLabel: 'Dining', icon: 'utensils', color: 'teal', isDefault: true },
  { id: 'groceries', label: 'Groceries', shortLabel: 'Groceries', icon: 'groceries', color: 'emerald', isDefault: true },
  { id: 'transport', label: 'Transport', shortLabel: 'Transit', icon: 'transport', color: 'sky', isDefault: true },
  { id: 'bills', label: 'Bills & Utilities', shortLabel: 'Bills', icon: 'bills', color: 'slate', isDefault: true },
  { id: 'shopping', label: 'Shopping', shortLabel: 'Shop', icon: 'shopping', color: 'amber', isDefault: true },
  { id: 'health', label: 'Health & Care', shortLabel: 'Health', icon: 'health', color: 'rose', isDefault: true },
  { id: 'leisure', label: 'Leisure', shortLabel: 'Leisure', icon: 'leisure', color: 'indigo', isDefault: true },
  { id: 'charity', label: 'Charity & Giving', shortLabel: 'Charity', icon: 'charity', color: 'teal', isDefault: true },
  { id: 'other', label: 'Other', shortLabel: 'Other', icon: 'tag', color: 'slate', isDefault: true },
];

export const DEFAULT_TIME_CATEGORIES: CustomCategoryItem[] = [
  { id: 'work', label: 'Work & Focus', shortLabel: 'Work', icon: 'work', color: 'teal', isDefault: true },
  { id: 'family', label: 'Family & Social', shortLabel: 'Family', icon: 'family', color: 'amber', isDefault: true },
  { id: 'health', label: 'Fitness & Health', shortLabel: 'Fitness', icon: 'fitness', color: 'emerald', isDefault: true },
  { id: 'learning', label: 'Study & Reading', shortLabel: 'Study', icon: 'learning', color: 'sky', isDefault: true },
  { id: 'prayer', label: 'Prayer & Reflection', shortLabel: 'Prayer', icon: 'prayer', color: 'teal', isDefault: true },
  { id: 'chores', label: 'Errands & Chores', shortLabel: 'Chores', icon: 'chores', color: 'slate', isDefault: true },
  { id: 'rest', label: 'Sleep & Rest', shortLabel: 'Rest', icon: 'rest', color: 'indigo', isDefault: true },
  { id: 'leisure', label: 'Leisure & Screen', shortLabel: 'Leisure', icon: 'leisure', color: 'rose', isDefault: true },
];

export interface CategoryMeta {
  id: string;
  label: string;
  shortLabel: string;
  icon: CategoryIconKey;
  color: CategoryColorKey;
  accentHex: string;
  bgTintClass: string;
  textClass: string;
  barClass: string;
  hidden?: boolean;
  isDefault?: boolean;
}

export type TimeCategoryMeta = CategoryMeta;

export function toResolvedCategoryMeta(item: CustomCategoryItem): CategoryMeta {
  const palette = CATEGORY_COLOR_PALETTES[item.color] || CATEGORY_COLOR_PALETTES.slate;
  return {
    id: item.id,
    label: item.label,
    shortLabel: item.shortLabel || item.label.slice(0, 12),
    icon: item.icon,
    color: palette.key,
    accentHex: palette.accentHex,
    bgTintClass: palette.bgTintClass,
    textClass: palette.textClass,
    barClass: palette.barClass,
    hidden: item.hidden,
    isDefault: item.isDefault,
  };
}

export const CATEGORIES: Record<DefaultExpenseCategory, CategoryMeta> = DEFAULT_EXPENSE_CATEGORIES.reduce(
  (acc, item) => {
    acc[item.id as DefaultExpenseCategory] = toResolvedCategoryMeta(item);
    return acc;
  },
  {} as Record<DefaultExpenseCategory, CategoryMeta>
);

export const CATEGORY_LIST: CategoryMeta[] = DEFAULT_EXPENSE_CATEGORIES.map(toResolvedCategoryMeta);

export const TIME_CATEGORIES: Record<DefaultTimeCategory, TimeCategoryMeta> = DEFAULT_TIME_CATEGORIES.reduce(
  (acc, item) => {
    acc[item.id as DefaultTimeCategory] = toResolvedCategoryMeta(item);
    return acc;
  },
  {} as Record<DefaultTimeCategory, TimeCategoryMeta>
);

export const TIME_CATEGORY_LIST: TimeCategoryMeta[] = DEFAULT_TIME_CATEGORIES.map(toResolvedCategoryMeta);

export function resolveExpenseCategory(
  id: string,
  customList?: CustomCategoryItem[]
): CategoryMeta {
  const found = customList?.find((c) => c.id === id);
  if (found) return toResolvedCategoryMeta(found);
  if (id in CATEGORIES) return CATEGORIES[id as DefaultExpenseCategory];
  const fallback = CATEGORY_COLOR_PALETTES.slate;
  return {
    id,
    label: id.replace(/[-_]/g, ' ').replace(/\b\w/g, (m) => m.toUpperCase()) || 'Other',
    shortLabel: id.slice(0, 10) || 'Other',
    icon: 'tag',
    color: 'slate',
    accentHex: fallback.accentHex,
    bgTintClass: fallback.bgTintClass,
    textClass: fallback.textClass,
    barClass: fallback.barClass,
  };
}

export function resolveTimeCategory(
  id: string,
  customList?: CustomCategoryItem[]
): TimeCategoryMeta {
  const found = customList?.find((c) => c.id === id);
  if (found) return toResolvedCategoryMeta(found);
  if (id in TIME_CATEGORIES) return TIME_CATEGORIES[id as DefaultTimeCategory];
  const fallback = CATEGORY_COLOR_PALETTES.teal;
  return {
    id,
    label: id.replace(/[-_]/g, ' ').replace(/\b\w/g, (m) => m.toUpperCase()) || 'Activity',
    shortLabel: id.slice(0, 10) || 'Activity',
    icon: 'work',
    color: 'teal',
    accentHex: fallback.accentHex,
    bgTintClass: fallback.bgTintClass,
    textClass: fallback.textClass,
    barClass: fallback.barClass,
  };
}

export function deriveShortLabel(label: string): string {
  const trimmed = label.trim();
  if (!trimmed) return 'Category';
  const firstPart = trimmed.split(/[&,/]/)[0].trim();
  if (firstPart.length <= 12) return firstPart;
  return firstPart.slice(0, 11).trim();
}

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
