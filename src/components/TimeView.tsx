import { useMemo, useState } from 'react';
import {
  Plus,
  Search,
  Calendar,
  Clock,
  Download,
  ChevronRight,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import {
  CustomCategoryItem,
  DayKind,
  TimeCategory,
  TimeLog,
} from '../types/finance';
import {
  DAY_KIND_LABELS,
  formatDuration,
  formatHoursDecimal,
  formatHumanDate,
  getDayChipParts,
  getDefaultDayKind,
  getEffectiveDayKind,
  resolveTimeCategory,
  shiftDate,
  toLocalDateString,
  toResolvedCategoryMeta,
} from '../utils/format';
import { exportTimeLogsToCsv } from '../utils/storage';
import { ProgressRing } from './ProgressRing';
import { TimeCategoryIcon } from './TimeCategoryIcon';

type TimeSubTab = 'daily' | 'routine';
type RoutineFilter = 'compare' | DayKind;

interface TimeViewProps {
  timeLogs: TimeLog[];
  timeCategories: CustomCategoryItem[];
  dayTypeOverrides: Record<string, DayKind>;
  selectedDate: string;
  onSelectDate: (date: string) => void;
  onSetDayKind: (date: string, kind: DayKind) => void;
  onOpenAdd: () => void;
  onEditLog: (log: TimeLog) => void;
}

const DAY_KINDS: DayKind[] = ['weekday', 'weekend', 'holiday'];

export function TimeView({
  timeLogs,
  timeCategories,
  dayTypeOverrides,
  selectedDate,
  onSelectDate,
  onSetDayKind,
  onOpenAdd,
  onEditLog,
}: TimeViewProps) {
  const todayStr = toLocalDateString();
  const [subTab, setSubTab] = useState<TimeSubTab>('daily');
  const [categoryFilter, setCategoryFilter] = useState<'all' | TimeCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [routineFilter, setRoutineFilter] = useState<RoutineFilter>('compare');
  const [csvStatus, setCsvStatus] = useState<'idle' | 'exporting' | 'done'>('idle');

  // 7-day ribbon ending at today (or anchored around selectedDate if further)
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

  const minutesByDate = useMemo(() => {
    const map: Record<string, number> = {};
    for (const log of timeLogs) {
      map[log.date] = (map[log.date] || 0) + log.minutes;
    }
    return map;
  }, [timeLogs]);

  const dayLogs = useMemo(() => {
    return timeLogs
      .filter((log) => log.date === selectedDate)
      .sort((a, b) => b.startTime.localeCompare(a.startTime) || b.createdAt - a.createdAt);
  }, [timeLogs, selectedDate]);

  const filteredDayLogs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return dayLogs.filter((log) => {
      if (categoryFilter !== 'all' && log.category !== categoryFilter) return false;
      const catMeta = resolveTimeCategory(log.category, timeCategories);
      if (
        q &&
        !log.title.toLowerCase().includes(q) &&
        !log.note.toLowerCase().includes(q) &&
        !catMeta.label.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [dayLogs, categoryFilter, searchQuery, timeCategories]);

  const dayTotalMinutes = useMemo(
    () => dayLogs.reduce((sum, l) => sum + l.minutes, 0),
    [dayLogs]
  );

  const selectedDayKind = getEffectiveDayKind(selectedDate, dayTypeOverrides);
  const calendarDefaultKind = getDefaultDayKind(selectedDate);
  const unloggedMinutes = Math.max(0, 1440 - dayTotalMinutes);
  const isOver24h = dayTotalMinutes > 1440;
  const dayRatio = dayTotalMinutes / 1440;

  // Routine analytics across Weekdays, Weekends, and Holidays
  const routineAnalysis = useMemo(() => {
    const daySets: Record<DayKind, Set<string>> = {
      weekday: new Set(),
      weekend: new Set(),
      holiday: new Set(),
    };

    const totalMinutesByKind: Record<DayKind, number> = {
      weekday: 0,
      weekend: 0,
      holiday: 0,
    };

    const categoryMinutesByKind: Record<DayKind, Record<string, number>> = {
      weekday: {},
      weekend: {},
      holiday: {},
    };

    const allCategoryIds = new Set<string>(timeCategories.map((c) => c.id));
    for (const log of timeLogs) {
      allCategoryIds.add(log.category);
      const kind = getEffectiveDayKind(log.date, dayTypeOverrides);
      daySets[kind].add(log.date);
      totalMinutesByKind[kind] += log.minutes;
      categoryMinutesByKind[kind][log.category] =
        (categoryMinutesByKind[kind][log.category] || 0) + log.minutes;
    }

    const orderedCategories = [
      ...timeCategories.map(toResolvedCategoryMeta),
      ...Array.from(allCategoryIds)
        .filter((id) => !timeCategories.some((c) => c.id === id))
        .map((id) => resolveTimeCategory(id, timeCategories)),
    ];

    const statsByKind = DAY_KINDS.reduce((acc, kind) => {
      const dayCount = daySets[kind].size;
      const totalMinutes = totalMinutesByKind[kind];
      const avgMinutesPerDay = dayCount > 0 ? Math.round(totalMinutes / dayCount) : 0;

      let topCategory: TimeCategory | null = null;
      let topMinutes = 0;
      for (const cat of orderedCategories) {
        const val = categoryMinutesByKind[kind][cat.id] || 0;
        if (val > topMinutes) {
          topMinutes = val;
          topCategory = cat.id;
        }
      }

      acc[kind] = {
        dayCount,
        totalMinutes,
        avgMinutesPerDay,
        topCategory,
        topAvgMinutes: dayCount > 0 && topMinutes > 0 ? Math.round(topMinutes / dayCount) : 0,
      };
      return acc;
    }, {} as Record<DayKind, { dayCount: number; totalMinutes: number; avgMinutesPerDay: number; topCategory: TimeCategory | null; topAvgMinutes: number }>);

    // Per-category comparison rows (average minutes per tracked day of each kind)
    const categoryRows = orderedCategories
      .map((cat) => {
        const wTotal = categoryMinutesByKind.weekday[cat.id] || 0;
        const wkTotal = categoryMinutesByKind.weekend[cat.id] || 0;
        const hTotal = categoryMinutesByKind.holiday[cat.id] || 0;

        const weekdayAvg =
          daySets.weekday.size > 0 ? Math.round(wTotal / daySets.weekday.size) : 0;
        const weekendAvg =
          daySets.weekend.size > 0 ? Math.round(wkTotal / daySets.weekend.size) : 0;
        const holidayAvg =
          daySets.holiday.size > 0 ? Math.round(hTotal / daySets.holiday.size) : 0;
        const totalAcrossAll = wTotal + wkTotal + hTotal;

        return {
          meta: cat,
          weekdayAvg,
          weekendAvg,
          holidayAvg,
          totalByKind: {
            weekday: wTotal,
            weekend: wkTotal,
            holiday: hTotal,
          },
          totalAcrossAll,
        };
      })
      .filter((row) => row.totalAcrossAll > 0)
      .sort((a, b) => {
        if (routineFilter === 'compare') {
          return (
            Math.max(b.weekdayAvg, b.weekendAvg, b.holidayAvg) -
            Math.max(a.weekdayAvg, a.weekendAvg, a.holidayAvg)
          );
        }
        return b.totalByKind[routineFilter] - a.totalByKind[routineFilter];
      });

    const maxCategoryAvg = Math.max(
      1,
      ...categoryRows.map((r) =>
        routineFilter === 'compare'
          ? Math.max(r.weekdayAvg, r.weekendAvg, r.holidayAvg)
          : daySets[routineFilter].size > 0
          ? Math.round(r.totalByKind[routineFilter] / daySets[routineFilter].size)
          : 0
      )
    );

    // Tracked days list sorted newest first
    const byDateMap: Record<string, { total: number; count: number; topCategory: TimeCategory }> = {};
    const catMaxPerDate: Record<string, Record<string, number>> = {};
    for (const log of timeLogs) {
      if (!byDateMap[log.date]) {
        byDateMap[log.date] = { total: 0, count: 0, topCategory: log.category };
        catMaxPerDate[log.date] = {};
      }
      byDateMap[log.date].total += log.minutes;
      byDateMap[log.date].count += 1;
      catMaxPerDate[log.date][log.category] =
        (catMaxPerDate[log.date][log.category] || 0) + log.minutes;
    }

    const recentDays = Object.entries(byDateMap)
      .map(([date, info]) => {
        const kind = getEffectiveDayKind(date, dayTypeOverrides);
        let bestCat: TimeCategory = info.topCategory;
        let bestMins = 0;
        for (const [catId, mins] of Object.entries(catMaxPerDate[date])) {
          if (mins > bestMins) {
            bestMins = mins;
            bestCat = catId as TimeCategory;
          }
        }
        return {
          date,
          kind,
          total: info.total,
          count: info.count,
          topCategory: bestCat,
        };
      })
      .filter((d) => routineFilter === 'compare' || d.kind === routineFilter)
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, 14);

    return {
      statsByKind,
      categoryRows,
      maxCategoryAvg,
      recentDays,
    };
  }, [timeLogs, timeCategories, dayTypeOverrides, routineFilter]);

  const handleExportCsv = async () => {
    setCsvStatus('exporting');
    try {
      await exportTimeLogsToCsv(timeLogs, dayTypeOverrides, timeCategories);
      setCsvStatus('done');
      window.setTimeout(() => setCsvStatus('idle'), 2000);
    } catch {
      setCsvStatus('idle');
    }
  };

  return (
    <div className="space-y-4 md:space-y-5 w-full max-w-full">
      {/* Sub-navigation: Daily Log vs Routine Analysis */}
      <div
        data-tour="time-hero"
        className="flex flex-col sm:flex-row sm:items-center justify-between gap-3"
      >
        <div
          className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-xl w-full sm:w-auto"
          role="tablist"
          aria-label="Time management view mode"
        >
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'daily'}
            onClick={() => setSubTab('daily')}
            className={`flex-1 sm:flex-initial min-h-[40px] px-4 rounded-lg text-xs font-medium whitespace-nowrap transition-all ${
              subTab === 'daily'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Daily time log
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'routine'}
            onClick={() => setSubTab('routine')}
            className={`flex-1 sm:flex-initial min-h-[40px] px-4 rounded-lg text-xs font-medium whitespace-nowrap transition-all ${
              subTab === 'routine'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Routine analysis
          </button>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {subTab === 'routine' && (
            <button
              type="button"
              onClick={() => void handleExportCsv()}
              disabled={timeLogs.length === 0 || csvStatus === 'exporting'}
              className="min-h-[42px] px-3.5 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-45 disabled:cursor-not-allowed inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              <span>
                {csvStatus === 'exporting'
                  ? 'Exporting…'
                  : csvStatus === 'done'
                  ? 'Exported'
                  : `Export CSV (${timeLogs.length})`}
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={onOpenAdd}
            className="flex-1 sm:flex-initial min-h-[42px] px-4 rounded-xl bg-teal-700 text-white text-xs font-semibold hover:bg-teal-800 active:scale-[0.98] inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-all"
          >
            <Plus className="w-4 h-4 shrink-0" />
            <span>Log time</span>
          </button>
        </div>
      </div>

      {subTab === 'daily' ? (
        <>
          {/* Top Grid: Summary + Date Scroller */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
            <section
              aria-label="Daily time summary"
              className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5 flex flex-col justify-between gap-4"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-xs text-slate-500">
                    <span>{formatHumanDate(selectedDate, todayStr)}</span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {dayLogs.length} {dayLogs.length === 1 ? 'activity' : 'activities'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-medium text-teal-800">
                      {DAY_KIND_LABELS[selectedDayKind]}
                    </span>
                  </div>

                  <div className="mt-1 flex items-baseline gap-2 flex-wrap">
                    <span className="text-2xl sm:text-4xl font-bold tracking-tight font-mono tabular-nums text-slate-900">
                      {formatDuration(dayTotalMinutes)}
                    </span>
                    <span className="text-xs sm:text-sm text-slate-500 font-mono tabular-nums">
                      / 24h day
                    </span>
                  </div>

                  <div className="mt-2 flex items-center gap-1.5 text-xs sm:text-sm">
                    {isOver24h ? (
                      <>
                        <AlertCircle className="w-4 h-4 text-rose-700 shrink-0" />
                        <span className="text-rose-700 font-medium tabular-nums">
                          {formatDuration(dayTotalMinutes - 1440)} over 24 hours
                        </span>
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="w-4 h-4 text-teal-700 shrink-0" />
                        <span className="text-slate-600 tabular-nums">
                          <span className="font-semibold text-slate-900 font-mono">
                            {formatDuration(unloggedMinutes)}
                          </span>{' '}
                          unlogged today
                        </span>
                      </>
                    )}
                  </div>
                </div>

                <ProgressRing
                  progress={dayRatio}
                  size={84}
                  strokeWidth={7}
                  strokeColor={isOver24h ? '#BE123C' : '#0F766E'}
                  label={`${Math.round(dayRatio * 100)}% of 24 hours logged`}
                />
              </div>

              {/* Day Classification Switcher (Weekday / Weekend / Holiday) */}
              <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <span className="text-xs text-slate-500">
                  Day routine tag
                  {selectedDayKind !== calendarDefaultKind ? ' (custom)' : ''}
                </span>
                <div
                  className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-xl"
                  role="group"
                  aria-label="Classify this date as weekday, weekend, or holiday"
                >
                  {DAY_KINDS.map((kind) => {
                    const active = selectedDayKind === kind;
                    return (
                      <button
                        key={kind}
                        type="button"
                        onClick={() => onSetDayKind(selectedDate, kind)}
                        aria-pressed={active}
                        className={`min-h-[36px] px-3 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                          active
                            ? 'bg-slate-900 text-white'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {DAY_KIND_LABELS[kind]}
                      </button>
                    );
                  })}
                </div>
              </div>
            </section>

            {/* 7-Day Scroller */}
            <section
              aria-label="Select date for time logs"
              className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5 flex flex-col justify-between"
            >
              <div className="flex items-center justify-between gap-2 mb-3">
                <h2 className="text-xs font-semibold text-slate-500 tracking-wide">
                  Recent days
                </h2>
                <label className="relative inline-flex items-center gap-1.5 text-xs font-medium text-teal-700 hover:text-teal-800 cursor-pointer min-h-[36px] px-2.5 rounded-lg hover:bg-teal-50 transition-colors">
                  <Calendar className="w-3.5 h-3.5" />
                  <span>Jump to date</span>
                  <input
                    type="date"
                    value={selectedDate}
                    onChange={(e) => {
                      if (e.target.value) onSelectDate(e.target.value);
                    }}
                    aria-label="Choose date for time management"
                    className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                  />
                </label>
              </div>

              <div className="grid grid-cols-7 gap-1.5">
                {dateRibbon.map((dateStr) => {
                  const { weekday, dayNum } = getDayChipParts(dateStr);
                  const active = dateStr === selectedDate;
                  const kind = getEffectiveDayKind(dateStr, dayTypeOverrides);
                  const hasLogs = (minutesByDate[dateStr] || 0) > 0;
                  const shortKind = kind === 'holiday' ? 'Hol' : kind === 'weekend' ? 'Wkd' : '';
                  return (
                    <button
                      key={dateStr}
                      type="button"
                      onClick={() => onSelectDate(dateStr)}
                      className={`min-h-[68px] rounded-xl flex flex-col items-center justify-center gap-0.5 transition-all ${
                        active
                          ? 'bg-slate-900 text-white shadow-sm'
                          : 'bg-slate-50 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <span
                        className={`text-[11px] font-medium ${
                          active ? 'text-slate-300' : 'text-slate-400'
                        }`}
                      >
                        {weekday}
                      </span>
                      <span className="text-sm font-bold font-mono tabular-nums">{dayNum}</span>
                      <span
                        className={`text-[10px] font-medium leading-none ${
                          active
                            ? 'text-teal-300'
                            : kind === 'holiday'
                            ? 'text-indigo-700'
                            : hasLogs
                            ? 'text-teal-700'
                            : 'text-slate-400'
                        }`}
                      >
                        {shortKind || (hasLogs ? formatHoursDecimal(minutesByDate[dateStr]) : '—')}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          </div>

          {/* Search & Category Filter */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
              <button
                type="button"
                onClick={() => setCategoryFilter('all')}
                className={`min-h-[38px] px-3.5 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                  categoryFilter === 'all'
                    ? 'bg-slate-900 text-white'
                    : 'bg-white border border-slate-200 text-slate-600 hover:text-slate-900'
                }`}
              >
                All ({dayLogs.length})
              </button>
              {timeCategories.map((rawCat) => {
                const cat = toResolvedCategoryMeta(rawCat);
                const count = dayLogs.filter((l) => l.category === cat.id).length;
                if ((count === 0 && categoryFilter !== cat.id) || (cat.hidden && count === 0)) {
                  return null;
                }
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCategoryFilter(cat.id)}
                    className={`min-h-[38px] px-3.5 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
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
                placeholder="Search activities..."
                aria-label="Search activities"
                className="w-full min-h-[38px] pl-9 pr-3 rounded-xl border border-slate-200 bg-white text-xs text-slate-800 placeholder:text-slate-400 focus:border-teal-700 focus:outline-none"
              />
            </div>
          </div>

          {/* Daily Time Logs List */}
          <section
            aria-label="Time logs for selected day"
            className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden"
          >
            {filteredDayLogs.length === 0 ? (
              <div className="px-6 py-12 text-center">
                <Clock className="w-8 h-8 text-slate-300 mx-auto" />
                <p className="mt-2.5 text-sm font-medium text-slate-700">
                  {dayLogs.length === 0
                    ? `No time logged for ${formatHumanDate(selectedDate, todayStr)}`
                    : 'No matching activities'}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {dayLogs.length === 0
                    ? 'Record work, family, study, fitness, or rest blocks to compare weekday, weekend, and holiday routines.'
                    : 'Try clearing the search or selecting All categories.'}
                </p>
                {dayLogs.length === 0 && (
                  <button
                    type="button"
                    onClick={onOpenAdd}
                    className="mt-4 min-h-[44px] px-4 rounded-xl bg-teal-700 text-white text-xs font-semibold hover:bg-teal-800 inline-flex items-center gap-1.5"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Log time</span>
                  </button>
                )}
              </div>
            ) : (
              <ul className="divide-y divide-slate-100">
                {filteredDayLogs.map((log) => {
                  const meta = resolveTimeCategory(log.category, timeCategories);
                  return (
                    <li key={log.id}>
                      <button
                        type="button"
                        onClick={() => onEditLog(log)}
                        className="w-full min-h-[64px] px-4 sm:px-5 py-3 flex items-center justify-between gap-3 text-left hover:bg-slate-50/90 transition-colors"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className={`w-9 h-9 rounded-full ${meta.bgTintClass} ${meta.textClass} flex items-center justify-center shrink-0`}
                          >
                            <TimeCategoryIcon category={log.category} icon={meta.icon} className="w-4 h-4" />
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-slate-900 truncate">
                              {log.title}
                            </p>
                            <div className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-500 truncate">
                              <span className="font-mono tabular-nums">{log.startTime}</span>
                              <span aria-hidden="true">·</span>
                              <span>{meta.label}</span>
                              {log.note && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span className="truncate">{log.note}</span>
                                </>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <span className="text-sm font-bold font-mono tabular-nums text-slate-900">
                            {formatDuration(log.minutes)}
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
        </>
      ) : (
        <>
          {/* 3-Card Routine Comparison: Weekdays vs Weekends vs Holidays */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {DAY_KINDS.map((kind) => {
              const stat = routineAnalysis.statsByKind[kind];
              const topMeta = stat.topCategory
                ? resolveTimeCategory(stat.topCategory, timeCategories)
                : null;
              return (
                <div
                  key={kind}
                  className="bg-white rounded-2xl border border-slate-200/80 p-4 flex flex-col justify-between"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-700">
                      {DAY_KIND_LABELS[kind]} routine
                    </span>
                    <span className="text-xs text-slate-500 tabular-nums">
                      {stat.dayCount} {stat.dayCount === 1 ? 'day' : 'days'}
                    </span>
                  </div>

                  <div className="mt-2 flex items-baseline gap-2">
                    <span className="text-2xl font-bold font-mono tabular-nums text-slate-900">
                      {stat.dayCount > 0 ? formatDuration(stat.avgMinutesPerDay) : '0m'}
                    </span>
                    <span className="text-xs text-slate-500">/ day avg</span>
                  </div>

                  <p className="mt-2 text-xs text-slate-500 truncate">
                    {topMeta ? (
                      <>
                        Top:{' '}
                        <span className="font-medium text-slate-800">{topMeta.label}</span>{' '}
                        <span className="font-mono tabular-nums">
                          ({formatDuration(stat.topAvgMinutes)}/day)
                        </span>
                      </>
                    ) : (
                      'No days logged yet'
                    )}
                  </p>
                </div>
              );
            })}
          </div>

          {/* Routine Breakdown by Activity Category */}
          <section
            aria-label="Weekday, weekend, and holiday routine breakdown"
            className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5 space-y-4"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">
                  Average daily hours by routine
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Compare how your daily hours shift across weekdays, weekends, and holidays
                </p>
              </div>

              <div
                className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-xl overflow-x-auto no-scrollbar max-w-full"
                role="tablist"
                aria-label="Routine day type filter"
              >
                {(
                  [
                    { id: 'compare', label: 'Compare all' },
                    { id: 'weekday', label: 'Weekdays' },
                    { id: 'weekend', label: 'Weekends' },
                    { id: 'holiday', label: 'Holidays' },
                  ] as { id: RoutineFilter; label: string }[]
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    role="tab"
                    aria-selected={routineFilter === opt.id}
                    onClick={() => setRoutineFilter(opt.id)}
                    className={`min-h-[36px] px-3 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                      routineFilter === opt.id
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {routineFilter === 'compare' && (
              <div className="flex items-center gap-4 text-xs text-slate-600 flex-wrap">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-xs bg-teal-700" aria-hidden="true" />
                  <span>Weekday avg</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-xs bg-amber-600" aria-hidden="true" />
                  <span>Weekend avg</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-xs bg-indigo-600" aria-hidden="true" />
                  <span>Holiday avg</span>
                </span>
              </div>
            )}

            {routineAnalysis.categoryRows.length === 0 ? (
              <div className="py-10 text-center">
                <Clock className="w-8 h-8 text-slate-300 mx-auto" />
                <p className="mt-2 text-sm font-medium text-slate-700">
                  No time logs recorded yet
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Add time blocks in Daily time log to see your routine breakdown.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {routineAnalysis.categoryRows.map((row) => {
                  const singleAvg =
                    routineFilter === 'compare'
                      ? 0
                      : routineAnalysis.statsByKind[routineFilter].dayCount > 0
                      ? Math.round(
                          row.totalByKind[routineFilter] /
                            routineAnalysis.statsByKind[routineFilter].dayCount
                        )
                      : 0;

                  if (routineFilter !== 'compare' && singleAvg === 0) return null;

                  return (
                    <div key={row.meta.id} className="space-y-1.5">
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div
                            className={`w-7 h-7 rounded-full ${row.meta.bgTintClass} ${row.meta.textClass} flex items-center justify-center shrink-0`}
                          >
                            <TimeCategoryIcon category={row.meta.id} icon={row.meta.icon} className="w-3.5 h-3.5" />
                          </div>
                          <span className="text-xs sm:text-sm font-semibold text-slate-900 truncate">
                            {row.meta.label}
                          </span>
                        </div>
                        {routineFilter !== 'compare' && (
                          <span className="text-xs font-mono font-semibold tabular-nums text-slate-800 shrink-0">
                            {formatDuration(singleAvg)}/day · {formatDuration(row.totalByKind[routineFilter])} total
                          </span>
                        )}
                      </div>

                      {routineFilter === 'compare' ? (
                        <div className="space-y-1.5 pl-9">
                          {[
                            { label: 'Weekday', val: row.weekdayAvg, bar: 'bg-teal-700' },
                            { label: 'Weekend', val: row.weekendAvg, bar: 'bg-amber-600' },
                            { label: 'Holiday', val: row.holidayAvg, bar: 'bg-indigo-600' },
                          ].map((series) => {
                            const pct = Math.round(
                              (series.val / routineAnalysis.maxCategoryAvg) * 100
                            );
                            return (
                              <div key={series.label} className="flex items-center gap-2.5">
                                <span className="w-14 text-[11px] text-slate-500 shrink-0">
                                  {series.label}
                                </span>
                                <div className="flex-1 h-2 rounded-full bg-slate-100 overflow-hidden">
                                  <div
                                    className={`h-full rounded-full ${series.bar} transition-all`}
                                    style={{ width: `${series.val > 0 ? Math.max(4, pct) : 0}%` }}
                                  />
                                </div>
                                <span className="w-14 text-right text-[11px] font-mono tabular-nums text-slate-700 shrink-0">
                                  {series.val > 0 ? formatDuration(series.val) : '—'}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      ) : (
                        <div className="pl-9">
                          <div className="h-2.5 rounded-full bg-slate-100 overflow-hidden">
                            <div
                              className={`h-full rounded-full ${row.meta.barClass} transition-all`}
                              style={{
                                width: `${Math.max(
                                  4,
                                  Math.round((singleAvg / routineAnalysis.maxCategoryAvg) * 100)
                                )}%`,
                              }}
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Tracked Days History */}
          {routineAnalysis.recentDays.length > 0 && (
            <section
              aria-label="Recent tracked days"
              className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden"
            >
              <div className="px-4 sm:px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
                <h2 className="text-sm font-semibold text-slate-900">
                  Tracked days history
                </h2>
                <span className="text-xs text-slate-500">Tap any day to inspect or edit</span>
              </div>
              <ul className="divide-y divide-slate-100">
                {routineAnalysis.recentDays.map((day) => {
                  const topMeta = resolveTimeCategory(day.topCategory, timeCategories);
                  return (
                    <li key={day.date}>
                      <button
                        type="button"
                        onClick={() => {
                          onSelectDate(day.date);
                          setSubTab('daily');
                        }}
                        className="w-full min-h-[56px] px-4 sm:px-5 py-2.5 flex items-center justify-between gap-3 text-left hover:bg-slate-50 transition-colors"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-slate-900 truncate">
                            {formatHumanDate(day.date, todayStr)}
                          </p>
                          <div className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-500 truncate">
                            <span className="font-medium text-teal-800">
                              {DAY_KIND_LABELS[day.kind]}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>
                              {day.count} {day.count === 1 ? 'entry' : 'entries'}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="truncate">Top: {topMeta.shortLabel}</span>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <span className="text-sm font-bold font-mono tabular-nums text-slate-900">
                            {formatDuration(day.total)}
                          </span>
                          <ChevronRight className="w-4 h-4 text-slate-300" />
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}
        </>
      )}
    </div>
  );
}
