import { Capacitor, registerPlugin } from '@capacitor/core';
import {
  AppSettings,
  CustomCategoryItem,
  Expense,
  ExpenseCategory,
  PaymentMethod,
  TimeCategory,
  TimeLog,
} from '../types/finance';
import {
  CATEGORIES,
  TIME_CATEGORIES,
  resolveExpenseCategory,
  resolveTimeCategory,
  toLocalDateString,
} from './format';

interface RawWidgetExpense {
  id?: string;
  title?: string;
  amount?: number;
  category?: string;
  method?: string;
  date?: string;
  time?: string;
  createdAt?: number;
}

interface RawWidgetTimeLog {
  id?: string;
  title?: string;
  category?: string;
  minutes?: number;
  date?: string;
  startTime?: string;
  note?: string;
  createdAt?: number;
}

interface WidgetCategoryEntry {
  id: string;
  label: string;
}

interface HisabWidgetPlugin {
  consumePendingExpenses(): Promise<{ expenses?: RawWidgetExpense[] }>;
  consumePendingTimeLogs(): Promise<{ timeLogs?: RawWidgetTimeLog[] }>;
  syncSummary(payload: {
    todayDate: string;
    todayTotal: number;
    currencySymbol: string;
    dailyBudget: number;
    expenseCategories?: WidgetCategoryEntry[];
    timeCategories?: WidgetCategoryEntry[];
  }): Promise<void>;
  shareFile(payload: {
    filename: string;
    content: string;
    mimeType: string;
  }): Promise<void>;
}

const HisabWidget = registerPlugin<HisabWidgetPlugin>('HisabWidget');

const VALID_METHODS: PaymentMethod[] = ['Card', 'Cash', 'Transfer'];

function sanitizeCategory(raw?: string): ExpenseCategory {
  if (raw && raw.trim()) {
    return raw.trim();
  }
  return 'other';
}

function sanitizeTimeCategory(raw?: string): TimeCategory {
  if (raw && raw.trim()) {
    return raw.trim();
  }
  return 'work';
}

function sanitizeMethod(raw?: string): PaymentMethod {
  if (raw && VALID_METHODS.includes(raw as PaymentMethod)) {
    return raw as PaymentMethod;
  }
  return 'Card';
}

export async function consumeWidgetExpenses(
  expenseCategories?: CustomCategoryItem[]
): Promise<Expense[]> {
  if (!Capacitor.isNativePlatform()) {
    return [];
  }
  try {
    const res = await HisabWidget.consumePendingExpenses();
    const rawList = Array.isArray(res?.expenses) ? res.expenses : [];
    const today = toLocalDateString();
    const cleaned: Expense[] = [];

    for (const item of rawList) {
      const amount = Number(item.amount);
      if (!Number.isFinite(amount) || amount <= 0) continue;
      const category = sanitizeCategory(item.category);
      const fallbackLabel =
        category in CATEGORIES
          ? CATEGORIES[category as keyof typeof CATEGORIES].label
          : resolveExpenseCategory(category, expenseCategories).label;
      cleaned.push({
        id:
          typeof item.id === 'string' && item.id.trim()
            ? item.id
            : `wgt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        title:
          typeof item.title === 'string' && item.title.trim()
            ? item.title.trim()
            : fallbackLabel,
        amount: Math.round(amount * 100) / 100,
        category,
        method: sanitizeMethod(item.method),
        date: typeof item.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(item.date) ? item.date : today,
        time: typeof item.time === 'string' && /^\d{2}:\d{2}$/.test(item.time) ? item.time : '12:00',
        createdAt: typeof item.createdAt === 'number' ? item.createdAt : Date.now(),
      });
    }
    return cleaned;
  } catch {
    return [];
  }
}

export async function consumeWidgetTimeLogs(
  timeCategories?: CustomCategoryItem[]
): Promise<TimeLog[]> {
  if (!Capacitor.isNativePlatform()) {
    return [];
  }
  try {
    const res = await HisabWidget.consumePendingTimeLogs();
    const rawList = Array.isArray(res?.timeLogs) ? res.timeLogs : [];
    const today = toLocalDateString();
    const cleaned: TimeLog[] = [];

    for (const item of rawList) {
      const minutes = Math.round(Number(item.minutes));
      if (!Number.isFinite(minutes) || minutes <= 0 || minutes > 1440) continue;
      const category = sanitizeTimeCategory(item.category);
      const fallbackLabel =
        category in TIME_CATEGORIES
          ? TIME_CATEGORIES[category as keyof typeof TIME_CATEGORIES].label
          : resolveTimeCategory(category, timeCategories).label;
      cleaned.push({
        id:
          typeof item.id === 'string' && item.id.trim()
            ? item.id
            : `wgt-tl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        title:
          typeof item.title === 'string' && item.title.trim()
            ? item.title.trim()
            : fallbackLabel,
        category,
        minutes,
        date: typeof item.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(item.date) ? item.date : today,
        startTime:
          typeof item.startTime === 'string' && /^\d{2}:\d{2}$/.test(item.startTime)
            ? item.startTime
            : '12:00',
        note: typeof item.note === 'string' ? item.note.trim() : '',
        createdAt: typeof item.createdAt === 'number' ? item.createdAt : Date.now(),
      });
    }
    return cleaned;
  } catch {
    return [];
  }
}

export async function syncWidgetSummary(
  expenses: Expense[],
  settings: AppSettings,
  expenseCategories?: CustomCategoryItem[],
  timeCategories?: CustomCategoryItem[]
): Promise<void> {
  if (!Capacitor.isNativePlatform()) {
    return;
  }
  try {
    const todayDate = toLocalDateString();
    const todayTotal = expenses
      .filter((e) => e.date === todayDate)
      .reduce((sum, e) => sum + e.amount, 0);

    const activeExpenseCats = expenseCategories
      ?.filter((c) => !c.hidden)
      .map((c) => ({ id: c.id, label: c.label }));
    const activeTimeCats = timeCategories
      ?.filter((c) => !c.hidden)
      .map((c) => ({ id: c.id, label: c.label }));

    await HisabWidget.syncSummary({
      todayDate,
      todayTotal: Math.round(todayTotal * 100) / 100,
      currencySymbol: settings.currencySymbol,
      dailyBudget: settings.dailyBudget,
      expenseCategories: activeExpenseCats,
      timeCategories: activeTimeCats,
    });
  } catch {
    // Ignore if widget plugin is unavailable
  }
}

export async function exportTextFile(
  filename: string,
  content: string,
  mimeType: string
): Promise<void> {
  if (Capacitor.isNativePlatform()) {
    try {
      await HisabWidget.shareFile({ filename, content, mimeType });
      return;
    } catch {
      // Fall back to web download below if native share fails
    }
  }

  const blob = new Blob([content], { type: `${mimeType};charset=utf-8;` });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
