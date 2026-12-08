import { useMemo, useState } from 'react';
import {
  Plus,
  ChevronDown,
  ChevronUp,
  Pause,
  Play,
  CheckCircle2,
  Trash2,
} from 'lucide-react';
import {
  AppSettings,
  SavingSession,
  SavingSessionStatus,
} from '../types/finance';
import {
  daysBetween,
  formatCurrency,
  formatCurrencyExact,
  formatHumanDate,
  getSessionTotal,
  toLocalDateString,
} from '../utils/format';
import { ProgressRing } from './ProgressRing';

interface SavingsViewProps {
  sessions: SavingSession[];
  settings: AppSettings;
  onOpenNewSession: () => void;
  onOpenEntry: (session: SavingSession, mode: 'deposit' | 'withdraw') => void;
  onToggleStatus: (sessionId: string, nextStatus: SavingSessionStatus) => void;
  onDeleteSession: (sessionId: string) => void;
  onDeleteEntry: (sessionId: string, entryId: string) => void;
}

const STATUS_FILTERS: { id: 'all' | SavingSessionStatus; label: string }[] = [
  { id: 'all', label: 'All Sessions' },
  { id: 'active', label: 'Active' },
  { id: 'completed', label: 'Completed' },
  { id: 'paused', label: 'Paused' },
];

export function SavingsView({
  sessions,
  settings,
  onOpenNewSession,
  onOpenEntry,
  onToggleStatus,
  onDeleteSession,
  onDeleteEntry,
}: SavingsViewProps) {
  const todayStr = toLocalDateString();
  const [statusFilter, setStatusFilter] = useState<'all' | SavingSessionStatus>('all');
  const [expandedSessionId, setExpandedSessionId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const summary = useMemo(() => {
    let totalSaved = 0;
    let totalTarget = 0;
    let activeCount = 0;
    let completedCount = 0;

    for (const s of sessions) {
      totalSaved += getSessionTotal(s.entries);
      totalTarget += s.targetAmount;
      if (s.status === 'active') activeCount += 1;
      if (s.status === 'completed') completedCount += 1;
    }

    return { totalSaved, totalTarget, activeCount, completedCount };
  }, [sessions]);

  const filteredSessions = useMemo(() => {
    const list =
      statusFilter === 'all'
        ? sessions
        : sessions.filter((s) => s.status === statusFilter);
    return [...list].sort((a, b) => {
      const order: Record<SavingSessionStatus, number> = {
        active: 0,
        paused: 1,
        completed: 2,
      };
      return order[a.status] - order[b.status];
    });
  }, [sessions, statusFilter]);

  return (
    <div className="space-y-5">
      {/* Savings Overview Hero Card */}
      <section
        aria-label="Saving sessions summary"
        data-tour="savings-hero"
        className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
      >
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500">
            <span>Total across saving sessions</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{summary.activeCount} active</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{summary.completedCount} completed</span>
          </div>
          <p className="mt-1.5 text-2xl sm:text-4xl font-bold font-mono tabular-nums text-teal-700">
            {formatCurrencyExact(summary.totalSaved, settings.currencySymbol)}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            Combined target: {formatCurrency(summary.totalTarget, settings.currencySymbol)}
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenNewSession}
          className="min-h-[44px] px-5 py-2.5 rounded-xl bg-teal-700 text-white text-xs font-semibold hover:bg-teal-800 active:scale-[0.98] transition-all inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>New saving session</span>
        </button>
      </section>

      {/* Filter Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar max-w-full">
        {STATUS_FILTERS.map((f) => {
          const count =
            f.id === 'all'
              ? sessions.length
              : sessions.filter((s) => s.status === f.id).length;
          return (
            <button
              key={f.id}
              type="button"
              onClick={() => setStatusFilter(f.id)}
              className={`min-h-[40px] px-3.5 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                statusFilter === f.id
                  ? 'bg-slate-900 text-white'
                  : 'bg-white border border-slate-200 text-slate-600 hover:text-slate-900'
              }`}
            >
              {f.label} ({count})
            </button>
          );
        })}
      </div>

      {/* Sessions Grid */}
      {filteredSessions.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 px-6 py-12 text-center">
          <p className="text-sm font-medium text-slate-800">No saving sessions in this view</p>
          <p className="mt-1 text-xs text-slate-500">
            Create a focused sprint, habit challenge, or target jar to start building momentum.
          </p>
          <button
            type="button"
            onClick={onOpenNewSession}
            className="mt-4 inline-flex min-h-[44px] px-5 py-2.5 rounded-xl bg-teal-700 text-white text-xs font-semibold hover:bg-teal-800"
          >
            Start saving session
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
          {filteredSessions.map((session) => {
            const saved = getSessionTotal(session.entries);
            const ratio = session.targetAmount > 0 ? saved / session.targetAmount : 0;
            const remaining = Math.max(0, session.targetAmount - saved);
            const daysLeft = session.endDate ? daysBetween(todayStr, session.endDate) : null;
            const dailyPace =
              daysLeft !== null && daysLeft > 0 && remaining > 0
                ? remaining / daysLeft
                : null;
            const isExpanded = expandedSessionId === session.id;
            const isConfirmingDelete = confirmDeleteId === session.id;
            const sortedEntries = [...session.entries].sort(
              (a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt
            );

            const statusText =
              session.status === 'completed'
                ? 'Completed'
                : session.status === 'paused'
                ? 'Paused'
                : 'Active';

            const kindLabel =
              session.kind === 'sprint'
                ? 'Sprint'
                : session.kind === 'challenge'
                ? 'Challenge'
                : 'Goal';

            return (
              <article
                key={session.id}
                className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-4"
              >
                {/* Header & Ring */}
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 text-xs text-slate-500">
                      <span>{kindLabel}</span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={
                          session.status === 'completed'
                            ? 'text-teal-700 font-medium'
                            : session.status === 'paused'
                            ? 'text-amber-700 font-medium'
                            : 'text-slate-700 font-medium'
                        }
                      >
                        {statusText}
                      </span>
                      {daysLeft !== null && session.status === 'active' && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">
                            {daysLeft > 0
                              ? `${daysLeft}d left`
                              : daysLeft === 0
                              ? 'Ends today'
                              : 'Past target date'}
                          </span>
                        </>
                      )}
                    </div>

                    <h3 className="mt-1 text-base font-semibold text-slate-900 truncate">
                      {session.name}
                    </h3>
                    <p className="mt-1 text-xs text-slate-500 line-clamp-2">
                      {session.description}
                    </p>
                  </div>

                  <ProgressRing
                    progress={ratio}
                    size={58}
                    strokeWidth={5.5}
                    strokeColor={
                      session.status === 'completed' || ratio >= 1
                        ? '#0F766E'
                        : session.status === 'paused'
                        ? '#94A3B8'
                        : '#0F766E'
                    }
                    label={`${session.name} progress`}
                  />
                </div>

                {/* Numeric progress */}
                <div>
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-xl font-bold font-mono tabular-nums text-slate-900">
                      {formatCurrency(saved, settings.currencySymbol)}
                    </span>
                    <span className="text-xs text-slate-500 font-mono tabular-nums">
                      of {formatCurrency(session.targetAmount, settings.currencySymbol)} target
                    </span>
                  </div>

                  <div className="mt-2 h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        session.status === 'paused' ? 'bg-slate-400' : 'bg-teal-700'
                      }`}
                      style={{ width: `${Math.min(100, Math.round(ratio * 100))}%` }}
                    />
                  </div>

                  <div className="mt-2 flex items-center justify-between text-xs text-slate-500 tabular-nums">
                    <span>
                      {remaining > 0
                        ? `${formatCurrency(remaining, settings.currencySymbol)} remaining`
                        : 'Target reached'}
                    </span>
                    {dailyPace !== null && session.status === 'active' && (
                      <span>
                        ~{formatCurrency(dailyPace, settings.currencySymbol)}/day pace
                      </span>
                    )}
                  </div>
                </div>

                {/* Action buttons */}
                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => onOpenEntry(session, 'deposit')}
                    className="flex-1 min-h-[44px] px-3 rounded-xl bg-teal-700 text-white text-xs font-semibold hover:bg-teal-800 active:scale-[0.98] transition-all whitespace-nowrap"
                  >
                    + Deposit
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenEntry(session, 'withdraw')}
                    disabled={saved <= 0}
                    className="min-h-[44px] px-3.5 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap"
                  >
                    Withdraw
                  </button>

                  {session.status === 'active' ? (
                    <button
                      type="button"
                      onClick={() => onToggleStatus(session.id, 'paused')}
                      aria-label={`Pause ${session.name}`}
                      title="Pause session"
                      className="min-h-[44px] min-w-[44px] rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 flex items-center justify-center"
                    >
                      <Pause className="w-4 h-4" />
                    </button>
                  ) : session.status === 'paused' ? (
                    <button
                      type="button"
                      onClick={() => onToggleStatus(session.id, 'active')}
                      aria-label={`Resume ${session.name}`}
                      title="Resume session"
                      className="min-h-[44px] min-w-[44px] rounded-xl border border-slate-200 bg-white text-teal-700 hover:bg-teal-50 flex items-center justify-center"
                    >
                      <Play className="w-4 h-4" />
                    </button>
                  ) : null}

                  {session.status !== 'completed' && (
                    <button
                      type="button"
                      onClick={() => onToggleStatus(session.id, 'completed')}
                      aria-label={`Mark ${session.name} completed`}
                      title="Mark completed"
                      className="min-h-[44px] min-w-[44px] rounded-xl border border-slate-200 bg-white text-slate-600 hover:text-teal-700 hover:bg-teal-50 flex items-center justify-center"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                    </button>
                  )}
                </div>

                {/* History & Delete Footer */}
                <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedSessionId(isExpanded ? null : session.id)
                    }
                    className="min-h-[36px] text-xs font-medium text-slate-600 hover:text-slate-900 inline-flex items-center gap-1"
                  >
                    <span>
                      Activity ({session.entries.length})
                    </span>
                    {isExpanded ? (
                      <ChevronUp className="w-3.5 h-3.5" />
                    ) : (
                      <ChevronDown className="w-3.5 h-3.5" />
                    )}
                  </button>

                  {!isConfirmingDelete ? (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(session.id)}
                      className="min-h-[36px] px-2 text-xs text-slate-400 hover:text-rose-700 transition-colors"
                    >
                      Remove
                    </button>
                  ) : (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="min-h-[32px] px-2.5 rounded-lg border border-slate-200 text-xs text-slate-600"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteSession(session.id);
                          setConfirmDeleteId(null);
                        }}
                        className="min-h-[32px] px-2.5 rounded-lg bg-rose-700 text-white text-xs font-medium"
                      >
                        Delete
                      </button>
                    </div>
                  )}
                </div>

                {isExpanded && (
                  <div className="pt-1 space-y-1.5">
                    {sortedEntries.length === 0 ? (
                      <p className="text-xs text-slate-400 py-2">No deposits recorded yet.</p>
                    ) : (
                      <ul className="divide-y divide-slate-100 rounded-xl bg-slate-50/70 px-3">
                        {sortedEntries.map((entry) => (
                          <li
                            key={entry.id}
                            className="py-2.5 flex items-center justify-between gap-2 text-xs"
                          >
                            <div className="min-w-0">
                              <p className="font-medium text-slate-800 truncate">{entry.note}</p>
                              <p className="text-[11px] text-slate-500">
                                {formatHumanDate(entry.date, todayStr)}
                              </p>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <span
                                className={`font-mono tabular-nums font-semibold ${
                                  entry.amount >= 0 ? 'text-teal-700' : 'text-slate-700'
                                }`}
                              >
                                {entry.amount >= 0 ? '+' : ''}
                                {formatCurrencyExact(entry.amount, settings.currencySymbol)}
                              </span>
                              <button
                                type="button"
                                onClick={() => onDeleteEntry(session.id, entry.id)}
                                aria-label="Delete session entry"
                                className="min-h-[32px] min-w-[32px] flex items-center justify-center rounded-lg text-slate-400 hover:text-rose-700 hover:bg-rose-50 transition-colors"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
