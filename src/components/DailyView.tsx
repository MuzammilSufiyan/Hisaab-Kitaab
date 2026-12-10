import { useMemo, useState } from 'react';
import {
  Plus,
  Search,
  Calendar,
  ChevronRight,
  AlertCircle,
  CheckCircle2,
  Compass,
  X,
} from 'lucide-react';
import {
  AppSettings,
  CustomCategoryItem,
  Expense,
  ExpenseCategory,
} from '../types/finance';
import {
  formatCurrency,
  formatCurrencyExact,
  formatHumanDate,
  getDayChipParts,
  resolveExpenseCategory,
  shiftDate,
  toLocalDateString,
  toResolvedCategoryMeta,
} from '../utils/format';
import { CategoryIcon } from './CategoryIcon';
import { ProgressRing } from './ProgressRing';

interface DailyViewProps {
  expenses: Expense[];
  expenseCategories: CustomCategoryItem[];
  settings: AppSettings;
  selectedDate: string;
  showTourPrompt?: boolean;
  onStartTour?: () => void;
  onDismissTourPrompt?: () => void;
  onSelectDate: (date: string) => void;
  onOpenAdd: () => void;
  onEditExpense: (expense: Expense) => void;
}

export function DailyView({
  expenses,
  expenseCategories,
  settings,
  selectedDate,
  showTourPrompt = false,
  onStartTour,
  onDismissTourPrompt,
  onSelectDate,
  onOpenAdd,
  onEditExpense,
}: DailyViewProps) {
  const todayStr = toLocalDateString();
  const [categoryFilter, setCategoryFilter] = useState<'all' | ExpenseCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Build 7-day ribbon ending at today (or centered around selectedDate if far in past)
  const dateRibbon = useMemo(() => {
    const anchor = selectedDate > todayStr ? selectedDate : todayStr;
    const days: string[] = [];
    for (let i = -6; i <= 0; i++) {
      days.push(shiftDate(anchor, i));
    }
    if (!days.includes(selectedDate)) {
      days[0] = selectedDate;
      days.sort();
    }
    return days;
  }, [selectedDate, todayStr]);

  const spendByDate = useMemo(() => {
    const map: Record<string, number> = {};
    for (const exp of expenses) {
      map[exp.date] = (map[exp.date] || 0) + exp.amount;
    }
    return map;
  }, [expenses]);

  const dayExpenses = useMemo(() => {
    return expenses
      .filter((e) => e.date === selectedDate)
      .sort((a, b) => b.time.localeCompare(a.time) || b.createdAt - a.createdAt);
  }, [expenses, selectedDate]);

  const filteredDayExpenses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return dayExpenses.filter((e) => {
      if (categoryFilter !== 'all' && e.category !== categoryFilter) return false;
      const catMeta = resolveExpenseCategory(e.category, expenseCategories);
      if (q && !e.title.toLowerCase().includes(q) && !catMeta.label.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [dayExpenses, categoryFilter, searchQuery, expenseCategories]);

  const dayTotal = useMemo(
    () => dayExpenses.reduce((sum, e) => sum + e.amount, 0),
    [dayExpenses]
  );

  const monthPrefix = selectedDate.slice(0, 7);
  const monthTotal = useMemo(
    () =>
      expenses
        .filter((e) => e.date.startsWith(monthPrefix))
        .reduce((sum, e) => sum + e.amount, 0),
    [expenses, monthPrefix]
  );

  const dailyRatio = settings.dailyBudget > 0 ? dayTotal / settings.dailyBudget : 0;
  const isOverDaily = settings.dailyBudget > 0 && dayTotal > settings.dailyBudget;
  const remainingDaily = settings.dailyBudget - dayTotal;

  const monthRatio = settings.monthlyBudget > 0 ? monthTotal / settings.monthlyBudget : 0;

  return (
    <div className="space-y-3.5 md:space-y-5 w-full max-w-full">
      {showTourPrompt && onStartTour && (
        <div className="bg-white rounded-2xl border border-slate-200/80 px-3.5 py-2.5 sm:px-4 sm:py-3 flex items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <Compass className="w-4 h-4 text-teal-700 shrink-0" />
            <p className="text-xs text-slate-700 truncate">
              New here? Take a quick guided walkthrough.
            </p>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={onStartTour}
              className="min-h-[38px] px-3 rounded-xl bg-teal-700 text-white text-xs font-semibold hover:bg-teal-800 whitespace-nowrap transition-colors"
            >
              Start tour
            </button>
            {onDismissTourPrompt && (
              <button
                type="button"
                onClick={onDismissTourPrompt}
                aria-label="Dismiss tour prompt"
                className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* Top Grid: Summary + Date Scroller */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Daily Spend Card (includes compact Month-to-Date strip on mobile) */}
        <section
          aria-label="Daily budget summary"
          data-tour="daily-summary"
          className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5 flex flex-col justify-between"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-xs text-slate-500">
                <span>{formatHumanDate(selectedDate, todayStr)}</span>
                <span aria-hidden="true">·</span>
                <span>
                  {dayExpenses.length} {dayExpenses.length === 1 ? 'entry' : 'entries'}
                </span>
              </div>
              <p className="mt-1 text-2xl sm:text-4xl font-bold font-mono tabular-nums tracking-tight text-slate-900">
                {formatCurrencyExact(dayTotal, settings.currencySymbol)}
              </p>
              <div className="mt-1.5 flex items-center gap-1.5 text-xs font-medium">
                {isOverDaily ? (
                  <>
                    <AlertCircle className="w-3.5 h-3.5 text-rose-700 shrink-0" />
                    <span className="text-rose-700 tabular-nums truncate">
                      Over cap by {formatCurrency(Math.abs(remainingDaily), settings.currencySymbol)}
                    </span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5 text-teal-700 shrink-0" />
                    <span className="text-slate-600 tabular-nums truncate">
                      {formatCurrency(Math.max(0, remainingDaily), settings.currencySymbol)} left of{' '}
                      {formatCurrency(settings.dailyBudget, settings.currencySymbol)}
                    </span>
                  </>
                )}
              </div>
            </div>

            <ProgressRing
              progress={dailyRatio}
              size={60}
              strokeWidth={5.5}
              strokeColor={isOverDaily ? '#BE123C' : dailyRatio > 0.85 ? '#B45309' : '#0F766E'}
              label="Daily budget usage"
            />
          </div>

          {/* Compact Month-to-Date inline bar on mobile */}
          <div className="lg:hidden mt-3.5 pt-3 border-t border-slate-100">
            <div className="flex items-center justify-between text-xs text-slate-500 mb-1.5 tabular-nums">
              <span>
                Month: <strong className="font-semibold text-slate-800">{formatCurrency(monthTotal, settings.currencySymbol)}</strong>
              </span>
              <span>
                {Math.round(monthRatio * 100)}% of {formatCurrency(settings.monthlyBudget, settings.currencySymbol)}
              </span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  monthRatio > 1 ? 'bg-rose-700' : monthRatio > 0.85 ? 'bg-amber-600' : 'bg-teal-700'
                }`}
                style={{ width: `${Math.min(100, Math.round(monthRatio * 100))}%` }}
              />
            </div>
          </div>
        </section>

        {/* Month-to-Date Card (desktop split) */}
        <section
          aria-label="Monthly budget pace"
          className="hidden lg:flex lg:col-span-5 bg-white rounded-2xl border border-slate-200/80 p-5 flex-col justify-between gap-3"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs text-slate-500">Month to date</p>
              <p className="mt-1 text-2xl font-bold font-mono tabular-nums text-slate-900">
                {formatCurrency(monthTotal, settings.currencySymbol)}
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenAdd}
              className="inline-flex min-h-[44px] px-4 py-2 rounded-xl bg-teal-700 text-white text-xs font-semibold hover:bg-teal-800 active:scale-[0.98] transition-all items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Add expense</span>
            </button>
          </div>

          <div>
            <div className="flex items-center justify-between text-xs text-slate-500 mb-1.5 tabular-nums">
              <span>{Math.round(monthRatio * 100)}% of monthly cap</span>
              <span>{formatCurrency(settings.monthlyBudget, settings.currencySymbol)}</span>
            </div>
            <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  monthRatio > 1 ? 'bg-rose-700' : monthRatio > 0.85 ? 'bg-amber-600' : 'bg-teal-700'
                }`}
                style={{ width: `${Math.min(100, Math.round(monthRatio * 100))}%` }}
              />
            </div>
          </div>
        </section>
      </div>

      {/* Horizontal Date Scroller + Calendar Jump */}
      <section
        aria-label="Select day"
        data-tour="date-ribbon"
        className="bg-white rounded-2xl border border-slate-200/80 p-2 sm:p-3"
      >
        <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
          <div className="min-w-0 flex-1 grid grid-cols-7 gap-0.5 sm:gap-2">
            {dateRibbon.map((d) => {
              const parts = getDayChipParts(d);
              const isSelected = d === selectedDate;
              const isToday = d === todayStr;
              const hasSpend = (spendByDate[d] || 0) > 0;
              return (
                <button
                  key={d}
                  type="button"
                  onClick={() => onSelectDate(d)}
                  className={`min-w-0 min-h-[54px] rounded-xl flex flex-col items-center justify-center py-1 px-0.5 transition-all ${
                    isSelected
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <span
                    className={`text-[10px] font-medium truncate max-w-full ${
                      isSelected
                        ? 'text-slate-300'
                        : isToday
                        ? 'text-teal-700 font-semibold'
                        : 'text-slate-400'
                    }`}
                  >
                    {parts.weekday}
                  </span>
                  <span className="text-sm font-semibold tabular-nums mt-0.5">{parts.dayNum}</span>
                  <span
                    className={`mt-1 w-1 h-1 rounded-full ${
                      hasSpend
                        ? isSelected
                          ? 'bg-teal-400'
                          : 'bg-teal-700'
                        : 'bg-transparent'
                    }`}
                    aria-hidden="true"
                  />
                </button>
              );
            })}
          </div>

          <label
            className="min-h-[44px] min-w-[40px] sm:min-w-[44px] rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 flex items-center justify-center text-slate-600 cursor-pointer relative shrink-0"
            title="Jump to specific date"
          >
            <Calendar className="w-4 h-4" />
            <input
              type="date"
              aria-label="Jump to date"
              value={selectedDate}
              onChange={(e) => {
                if (e.target.value) onSelectDate(e.target.value);
              }}
              className="absolute inset-0 opacity-0 cursor-pointer"
            />
          </label>
        </div>
      </section>

      {/* Filter & Search Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 sm:gap-3 min-w-0 w-full">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5 sm:pb-0 flex-1 min-w-0 w-full">
          <button
            type="button"
            onClick={() => setCategoryFilter('all')}
            className={`min-h-[38px] px-3 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
              categoryFilter === 'all'
                ? 'bg-slate-900 text-white'
                : 'bg-white border border-slate-200 text-slate-600 hover:text-slate-900'
            }`}
          >
            All ({dayExpenses.length})
          </button>
          {expenseCategories.map((rawCat) => {
            const cat = toResolvedCategoryMeta(rawCat);
            const count = dayExpenses.filter((e) => e.category === cat.id).length;
            if ((count === 0 && categoryFilter !== cat.id) || (cat.hidden && count === 0)) {
              return null;
            }
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategoryFilter(cat.id)}
                className={`min-h-[40px] px-3.5 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                  categoryFilter === cat.id
                    ? 'bg-slate-900 text-white'
                    : 'bg-white border border-slate-200 text-slate-600 hover:text-slate-900'
                }`}
              >
                {cat.shortLabel} ({count})
              </button>
            );
          })}
        </div>

        <div className="relative sm:w-56 shrink-0">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search day entries..."
            aria-label="Search day entries"
            className="w-full min-h-[42px] pl-9 pr-3 rounded-xl border border-slate-200 bg-white text-xs text-slate-800 placeholder:text-slate-400 focus:border-teal-700 focus:outline-none"
          />
        </div>
      </div>

      {/* Expense List */}
      <section aria-label="Day expense entries" className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden">
        {filteredDayExpenses.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm font-medium text-slate-800">
              {dayExpenses.length === 0
                ? `No expenses logged for ${formatHumanDate(selectedDate, todayStr)}`
                : 'No matching entries for this filter'}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {dayExpenses.length === 0
                ? 'Tap below to record your first transaction for this day.'
                : 'Try clearing the search or choosing another category.'}
            </p>
            {dayExpenses.length === 0 ? (
              <button
                type="button"
                onClick={onOpenAdd}
                className="mt-4 inline-flex min-h-[44px] px-5 py-2.5 rounded-xl bg-teal-700 text-white text-xs font-semibold hover:bg-teal-800 transition-colors items-center gap-1.5"
              >
                <Plus className="w-4 h-4" />
                <span>Log expense</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setCategoryFilter('all');
                  setSearchQuery('');
                }}
                className="mt-4 inline-flex min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors"
              >
                Clear filters
              </button>
            )}
          </div>
        ) : (
          <ul className="divide-y divide-slate-100">
            {filteredDayExpenses.map((expense) => {
              const cat = resolveExpenseCategory(expense.category, expenseCategories);
              return (
                <li key={expense.id}>
                  <button
                    type="button"
                    onClick={() => onEditExpense(expense)}
                    className="w-full min-h-[64px] px-4 sm:px-5 py-3 flex items-center gap-3.5 text-left hover:bg-slate-50/80 active:bg-slate-100/70 transition-colors"
                  >
                    <div
                      className={`w-10 h-10 rounded-xl ${cat.bgTintClass} ${cat.textClass} flex items-center justify-center shrink-0`}
                    >
                      <CategoryIcon category={expense.category} icon={cat.icon} className="w-4 h-4" />
                    </div>

                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-slate-900 truncate">{expense.title}</p>
                      <div className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-500 truncate">
                        <span>{cat.label}</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{expense.time}</span>
                        <span aria-hidden="true">·</span>
                        <span>{expense.method}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-sm font-semibold font-mono tabular-nums text-slate-900">
                        {formatCurrencyExact(expense.amount, settings.currencySymbol)}
                      </span>
                      <ChevronRight className="w-4 h-4 text-slate-300" />
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
