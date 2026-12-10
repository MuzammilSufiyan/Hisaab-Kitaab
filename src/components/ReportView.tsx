import { useMemo, useState } from 'react';
import { Download, ArrowUpRight, ArrowDownRight } from 'lucide-react';
import {
  AppSettings,
  CustomCategoryItem,
  Expense,
  ExpenseCategory,
  PaymentMethod,
  ReportPeriod,
  SavingSession,
} from '../types/finance';
import {
  daysBetween,
  formatCurrency,
  formatCurrencyExact,
  formatHumanDate,
  getDayChipParts,
  getSessionTotal,
  resolveExpenseCategory,
  shiftDate,
  toLocalDateString,
} from '../utils/format';
import { exportExpensesToCsv } from '../utils/storage';
import { CategoryIcon } from './CategoryIcon';

interface ReportViewProps {
  expenses: Expense[];
  expenseCategories: CustomCategoryItem[];
  savingSessions: SavingSession[];
  settings: AppSettings;
  onSelectDateFromReport: (date: string) => void;
}

const PERIOD_OPTIONS: { id: ReportPeriod; label: string }[] = [
  { id: 'week', label: 'Last 7 Days' },
  { id: 'month', label: 'This Month' },
  { id: 'thirty', label: '30 Days' },
  { id: 'all', label: 'All Time' },
];

export function ReportView({
  expenses,
  expenseCategories,
  savingSessions,
  settings,
  onSelectDateFromReport,
}: ReportViewProps) {
  const todayStr = toLocalDateString();
  const [period, setPeriod] = useState<ReportPeriod>('week');
  const [hoveredDay, setHoveredDay] = useState<string | null>(null);
  const [expandedCategory, setExpandedCategory] = useState<ExpenseCategory | null>(null);
  const [csvStatus, setCsvStatus] = useState<'idle' | 'exporting' | 'done'>('idle');

  const handleExportCsv = async () => {
    setCsvStatus('exporting');
    try {
      await exportExpensesToCsv(periodExpenses, settings.currencySymbol, expenseCategories);
      setCsvStatus('done');
      window.setTimeout(() => setCsvStatus('idle'), 2000);
    } catch {
      setCsvStatus('idle');
    }
  };

  const dateBounds = useMemo(() => {
    if (period === 'week') {
      return { start: shiftDate(todayStr, -6), end: todayStr };
    }
    if (period === 'month') {
      return { start: `${todayStr.slice(0, 7)}-01`, end: todayStr };
    }
    if (period === 'thirty') {
      return { start: shiftDate(todayStr, -29), end: todayStr };
    }
    // All time
    const allDates = expenses.map((e) => e.date).sort();
    const start = allDates[0] || shiftDate(todayStr, -13);
    return { start, end: todayStr };
  }, [period, todayStr, expenses]);

  const periodExpenses = useMemo(() => {
    return expenses.filter(
      (e) => e.date >= dateBounds.start && e.date <= dateBounds.end
    );
  }, [expenses, dateBounds]);

  const totalSpent = useMemo(
    () => periodExpenses.reduce((sum, e) => sum + e.amount, 0),
    [periodExpenses]
  );

  const windowDayCount = Math.max(1, daysBetween(dateBounds.start, dateBounds.end) + 1);
  const dailyAverage = totalSpent / windowDayCount;

  // Daily totals for chart
  const dailySeries = useMemo(() => {
    const map: Record<string, { total: number; count: number }> = {};
    for (const e of periodExpenses) {
      if (!map[e.date]) map[e.date] = { total: 0, count: 0 };
      map[e.date].total += e.amount;
      map[e.date].count += 1;
    }

    // Build contiguous days up to 14 or 30 bars depending on period
    const span = daysBetween(dateBounds.start, dateBounds.end) + 1;
    const chartSpan = Math.min(Math.max(span, 7), 30);
    const chartStart = shiftDate(dateBounds.end, -(chartSpan - 1));
    const days: { date: string; total: number; count: number }[] = [];
    for (let i = 0; i < chartSpan; i++) {
      const d = shiftDate(chartStart, i);
      days.push({
        date: d,
        total: map[d]?.total || 0,
        count: map[d]?.count || 0,
      });
    }
    return days;
  }, [periodExpenses, dateBounds]);

  const peakDay = useMemo(() => {
    const map: Record<string, number> = {};
    for (const e of periodExpenses) {
      map[e.date] = (map[e.date] || 0) + e.amount;
    }
    let bestDate = '';
    let bestVal = 0;
    for (const [d, val] of Object.entries(map)) {
      if (val > bestVal) {
        bestVal = val;
        bestDate = d;
      }
    }
    return { date: bestDate, amount: bestVal };
  }, [periodExpenses]);

  const periodSaved = useMemo(() => {
    return savingSessions.reduce((sum, session) => {
      const inRange = session.entries.filter(
        (entry) => entry.date >= dateBounds.start && entry.date <= dateBounds.end
      );
      return sum + getSessionTotal(inRange);
    }, 0);
  }, [savingSessions, dateBounds]);

  const totalAllTimeSaved = useMemo(() => {
    return savingSessions.reduce((sum, s) => sum + getSessionTotal(s.entries), 0);
  }, [savingSessions]);

  const categoryBreakdown = useMemo(() => {
    const map: Record<string, { total: number; count: number }> = {};
    for (const e of periodExpenses) {
      if (!map[e.category]) map[e.category] = { total: 0, count: 0 };
      map[e.category].total += e.amount;
      map[e.category].count += 1;
    }
    return Object.entries(map)
      .map(([catId, data]) => ({
        category: catId as ExpenseCategory,
        total: data.total,
        count: data.count,
        share: totalSpent > 0 ? (data.total / totalSpent) * 100 : 0,
      }))
      .sort((a, b) => b.total - a.total);
  }, [periodExpenses, totalSpent]);

  const methodBreakdown = useMemo(() => {
    const map: Record<PaymentMethod, { total: number; count: number }> = {
      Card: { total: 0, count: 0 },
      Cash: { total: 0, count: 0 },
      Transfer: { total: 0, count: 0 },
    };
    for (const e of periodExpenses) {
      map[e.method].total += e.amount;
      map[e.method].count += 1;
    }
    return (Object.keys(map) as PaymentMethod[]).map((m) => ({
      method: m,
      total: map[m].total,
      count: map[m].count,
      share: totalSpent > 0 ? (map[m].total / totalSpent) * 100 : 0,
    }));
  }, [periodExpenses, totalSpent]);

  const maxChartVal = useMemo(() => {
    const maxData = Math.max(...dailySeries.map((d) => d.total), 0);
    return Math.max(maxData, settings.dailyBudget * 1.1, 20);
  }, [dailySeries, settings.dailyBudget]);

  const activePoint =
    dailySeries.find((d) => d.date === hoveredDay) ||
    dailySeries[dailySeries.length - 1];

  const budgetLineBottomPct =
    maxChartVal > 0
      ? Math.min(96, Math.round((settings.dailyBudget / maxChartVal) * 100))
      : 0;

  return (
    <div className="space-y-5">
      {/* Period Selector & CSV Export */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 min-w-0 w-full">
        <div
          className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-xl overflow-x-auto no-scrollbar max-w-full w-full sm:w-auto"
          role="tablist"
          aria-label="Report period"
        >
          {PERIOD_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              role="tab"
              aria-selected={period === opt.id}
              onClick={() => setPeriod(opt.id)}
              className={`min-h-[38px] px-3.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-all ${
                period === opt.id
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => void handleExportCsv()}
          disabled={periodExpenses.length === 0 || csvStatus === 'exporting'}
          className="min-h-[42px] px-4 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-45 disabled:cursor-not-allowed inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 transition-colors"
        >
          <Download className="w-3.5 h-3.5" />
          <span>
            {csvStatus === 'exporting'
              ? 'Exporting…'
              : csvStatus === 'done'
              ? 'Exported'
              : `Export CSV (${periodExpenses.length})`}
          </span>
        </button>
      </div>

      {/* 4-Card KPI Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4">
          <p className="text-xs text-slate-500">Total spent</p>
          <p className="mt-1.5 text-xl sm:text-2xl font-bold font-mono tabular-nums text-slate-900">
            {formatCurrency(totalSpent, settings.currencySymbol)}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {periodExpenses.length} {periodExpenses.length === 1 ? 'transaction' : 'transactions'}
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-4">
          <p className="text-xs text-slate-500">Daily average</p>
          <p className="mt-1.5 text-xl sm:text-2xl font-bold font-mono tabular-nums text-slate-900">
            {formatCurrency(dailyAverage, settings.currencySymbol)}
          </p>
          <div className="mt-1 flex items-center gap-1 text-xs">
            {dailyAverage <= settings.dailyBudget ? (
              <>
                <ArrowDownRight className="w-3.5 h-3.5 text-teal-700 shrink-0" />
                <span className="text-teal-700 font-medium">Within limit</span>
              </>
            ) : (
              <>
                <ArrowUpRight className="w-3.5 h-3.5 text-rose-700 shrink-0" />
                <span className="text-rose-700 font-medium">Above limit</span>
              </>
            )}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-4">
          <p className="text-xs text-slate-500">Peak day</p>
          <p className="mt-1.5 text-xl sm:text-2xl font-bold font-mono tabular-nums text-slate-900">
            {peakDay.amount > 0
              ? formatCurrency(peakDay.amount, settings.currencySymbol)
              : `${settings.currencySymbol}0`}
          </p>
          <p className="mt-1 text-xs text-slate-500 truncate">
            {peakDay.date ? formatHumanDate(peakDay.date, todayStr) : 'No spend recorded'}
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-4">
          <p className="text-xs text-slate-500">Saved in period</p>
          <p className="mt-1.5 text-xl sm:text-2xl font-bold font-mono tabular-nums text-teal-700">
            {formatCurrency(periodSaved, settings.currencySymbol)}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {formatCurrency(totalAllTimeSaved, settings.currencySymbol)} total saved
          </p>
        </div>
      </div>

      {/* Daily Trend Bar Chart */}
      <section
        aria-label="Daily spending trend"
        data-tour="report-trend"
        className="bg-white rounded-2xl border border-slate-200/80 p-5"
      >
        <div className="flex flex-wrap items-start justify-between gap-2 mb-5">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">Daily spending trend</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Tap or hover a bar to inspect · dashed line marks {formatCurrency(settings.dailyBudget, settings.currencySymbol)} daily cap
            </p>
          </div>
          {activePoint && (
            <button
              type="button"
              onClick={() => onSelectDateFromReport(activePoint.date)}
              className="text-right rounded-xl px-3 py-1.5 bg-slate-50 hover:bg-slate-100 border border-slate-200/70 transition-colors"
            >
              <p className="text-xs font-medium text-slate-700">
                {formatHumanDate(activePoint.date, todayStr)} · {activePoint.count} entries
              </p>
              <p className="text-sm font-bold font-mono tabular-nums text-slate-900">
                {formatCurrencyExact(activePoint.total, settings.currencySymbol)}
              </p>
            </button>
          )}
        </div>

        <div className="h-44 pt-3 pb-6 border-b border-slate-100">
          <div className="relative h-full flex items-end gap-1 sm:gap-1.5">
            {/* Daily budget threshold line */}
            {settings.dailyBudget > 0 && (
              <div
                className="absolute left-0 right-0 border-t border-dashed border-amber-600/60 pointer-events-none z-10"
                style={{ bottom: `${budgetLineBottomPct}%` }}
              />
            )}

            {dailySeries.map((day, idx) => {
              const heightPct =
                maxChartVal > 0
                  ? day.total === 0
                    ? 2
                    : Math.max(4, Math.round((day.total / maxChartVal) * 100))
                  : 2;
              const isOver = settings.dailyBudget > 0 && day.total > settings.dailyBudget;
              const isActive = activePoint?.date === day.date;
              const parts = getDayChipParts(day.date);
              const showLabel =
                dailySeries.length <= 10 ||
                idx === 0 ||
                idx === dailySeries.length - 1 ||
                idx % 5 === 0;

              return (
                <button
                  key={day.date}
                  type="button"
                  onMouseEnter={() => setHoveredDay(day.date)}
                  onFocus={() => setHoveredDay(day.date)}
                  onClick={() => setHoveredDay(day.date)}
                  aria-label={`${day.date}: ${formatCurrencyExact(day.total, settings.currencySymbol)}`}
                  className="flex-1 h-full flex flex-col justify-end items-center group relative focus:outline-none"
                >
                  <div className="w-full flex-1 flex items-end justify-center px-0.5">
                    <div
                      className={`w-full max-w-[26px] rounded-t-md transition-all duration-200 ${
                        day.total === 0
                          ? 'bg-slate-100'
                          : isOver
                          ? isActive
                            ? 'bg-rose-700'
                            : 'bg-rose-600/80 group-hover:bg-rose-700'
                          : isActive
                          ? 'bg-teal-700'
                          : 'bg-teal-700/75 group-hover:bg-teal-700'
                      }`}
                      style={{ height: `${heightPct}%` }}
                    />
                  </div>
                  <span
                    className={`absolute -bottom-5 text-[10px] tabular-nums whitespace-nowrap ${
                      isActive ? 'font-semibold text-slate-900' : 'text-slate-400'
                    }`}
                  >
                    {showLabel ? (dailySeries.length <= 7 ? parts.weekday : parts.dayNum) : ''}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Bottom 2-Column Split: Categories + Payment Methods */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Category Breakdown */}
        <section
          aria-label="Spending by category"
          className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/80 p-5"
        >
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-slate-900">Category breakdown</h3>
            <span className="text-xs text-slate-500">Tap row to inspect</span>
          </div>

          {categoryBreakdown.length === 0 ? (
            <p className="text-xs text-slate-500 py-8 text-center">
              No expenses recorded in this period.
            </p>
          ) : (
            <div className="space-y-2.5">
              {categoryBreakdown.map((item) => {
                const cat = resolveExpenseCategory(item.category, expenseCategories);
                const isExpanded = expandedCategory === item.category;
                const catExpenses = isExpanded
                  ? periodExpenses
                      .filter((e) => e.category === item.category)
                      .sort((a, b) => b.date.localeCompare(a.date))
                      .slice(0, 5)
                  : [];

                return (
                  <div key={item.category} className="rounded-xl border border-slate-100 overflow-hidden">
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedCategory(isExpanded ? null : item.category)
                      }
                      className="w-full p-3 text-left hover:bg-slate-50/70 transition-colors"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div
                            className={`w-8 h-8 rounded-lg ${cat.bgTintClass} ${cat.textClass} flex items-center justify-center shrink-0`}
                          >
                            <CategoryIcon category={item.category} icon={cat.icon} className="w-4 h-4" />
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-slate-900 truncate">
                              {cat.label}
                            </p>
                            <p className="text-xs text-slate-500 tabular-nums">
                              {item.count} {item.count === 1 ? 'entry' : 'entries'} ·{' '}
                              {item.share.toFixed(1)}%
                            </p>
                          </div>
                        </div>

                        <span className="text-sm font-semibold font-mono tabular-nums text-slate-900 shrink-0">
                          {formatCurrencyExact(item.total, settings.currencySymbol)}
                        </span>
                      </div>

                      <div className="mt-2.5 h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${cat.barClass}`}
                          style={{ width: `${Math.max(2, Math.round(item.share))}%` }}
                        />
                      </div>
                    </button>

                    {isExpanded && (
                      <div className="border-t border-slate-100 bg-slate-50/60 px-3 py-2 divide-y divide-slate-100">
                        {catExpenses.map((exp) => (
                          <button
                            key={exp.id}
                            type="button"
                            onClick={() => onSelectDateFromReport(exp.date)}
                            className="w-full py-2 flex items-center justify-between gap-2 text-left text-xs hover:text-teal-700"
                          >
                            <span className="text-slate-700 truncate">
                              {exp.title} · {formatHumanDate(exp.date, todayStr)}
                            </span>
                            <span className="font-mono tabular-nums font-medium text-slate-900 shrink-0">
                              {formatCurrencyExact(exp.amount, settings.currencySymbol)}
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Payment Method & Net Balance Card */}
        <section
          aria-label="Payment methods and savings ratio"
          className="lg:col-span-5 space-y-4"
        >
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5">
            <h3 className="text-sm font-semibold text-slate-900 mb-4">Payment methods</h3>
            <div className="space-y-3.5">
              {methodBreakdown.map((m) => (
                <div key={m.method}>
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="font-medium text-slate-700">
                      {m.method} · {m.count} {m.count === 1 ? 'use' : 'uses'}
                    </span>
                    <span className="font-mono tabular-nums font-semibold text-slate-900">
                      {formatCurrencyExact(m.total, settings.currencySymbol)} ({m.share.toFixed(0)}%)
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-slate-800"
                      style={{ width: `${Math.round(m.share)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 p-5">
            <h3 className="text-sm font-semibold text-slate-900">Spending vs. Saving</h3>
            <p className="text-xs text-slate-500 mt-1">
              Balance between outflows and saving session deposits in this window.
            </p>
            <div className="mt-4 space-y-2.5 text-xs">
              <div className="flex items-center justify-between py-2 border-b border-slate-100">
                <span className="text-slate-600">Expenses</span>
                <span className="font-mono tabular-nums font-semibold text-slate-900">
                  {formatCurrencyExact(totalSpent, settings.currencySymbol)}
                </span>
              </div>
              <div className="flex items-center justify-between py-2 border-b border-slate-100">
                <span className="text-slate-600">Saving deposits</span>
                <span className="font-mono tabular-nums font-semibold text-teal-700">
                  +{formatCurrencyExact(periodSaved, settings.currencySymbol)}
                </span>
              </div>
              <div className="flex items-center justify-between pt-1">
                <span className="font-medium text-slate-800">Savings rate vs. spend</span>
                <span className="font-mono tabular-nums font-bold text-slate-900">
                  {totalSpent + periodSaved > 0
                    ? `${Math.round((periodSaved / (totalSpent + periodSaved)) * 100)}%`
                    : '0%'}
                </span>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
