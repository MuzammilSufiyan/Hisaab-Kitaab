import React, { useEffect, useState } from 'react';
import { X, Check, ArrowDownLeft, ArrowUpRight } from 'lucide-react';
import { SavingSession, SavingSessionKind } from '../types/finance';
import { shiftDate, toLocalDateString } from '../utils/format';

interface NewSessionSheetProps {
  open: boolean;
  currencySymbol: string;
  onClose: () => void;
  onCreate: (data: {
    name: string;
    description: string;
    targetAmount: number;
    endDate: string | null;
    kind: SavingSessionKind;
    initialDeposit: number;
  }) => void;
}

const SESSION_TEMPLATES: {
  name: string;
  kind: SavingSessionKind;
  target: number;
  days: number;
  description: string;
}[] = [
  {
    name: '14-Day No-Spend Sprint',
    kind: 'sprint',
    target: 250,
    days: 14,
    description: 'Redirect skipped impulse purchases and delivery fees.',
  },
  {
    name: 'Weekend Getaway Jar',
    kind: 'goal',
    target: 600,
    days: 45,
    description: 'Set aside small weekly amounts for travel and dining.',
  },
  {
    name: 'Coffee & Lunch Habit',
    kind: 'challenge',
    target: 150,
    days: 30,
    description: 'Save $5 every day you brew coffee or pack lunch.',
  },
];

export function NewSessionSheet({
  open,
  currencySymbol,
  onClose,
  onCreate,
}: NewSessionSheetProps) {
  const todayStr = toLocalDateString();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [targetStr, setTargetStr] = useState('300');
  const [initialStr, setInitialStr] = useState('');
  const [endDate, setEndDate] = useState(shiftDate(todayStr, 30));
  const [hasDeadline, setHasDeadline] = useState(true);
  const [kind, setKind] = useState<SavingSessionKind>('sprint');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setName('');
    setDescription('');
    setTargetStr('300');
    setInitialStr('');
    setEndDate(shiftDate(toLocalDateString(), 30));
    setHasDeadline(true);
    setKind('sprint');
    setError('');
  }, [open]);

  if (!open) return null;

  const applyTemplate = (tpl: (typeof SESSION_TEMPLATES)[number]) => {
    setName(tpl.name);
    setKind(tpl.kind);
    setTargetStr(String(tpl.target));
    setHasDeadline(true);
    setEndDate(shiftDate(todayStr, tpl.days));
    setDescription(tpl.description);
    setError('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    const target = parseFloat(targetStr);
    const initial = initialStr.trim() ? parseFloat(initialStr) : 0;

    if (!cleanName) {
      setError('Give this saving session a short title.');
      return;
    }
    if (!Number.isFinite(target) || target <= 0) {
      setError('Enter a target goal greater than zero.');
      return;
    }
    if (!Number.isFinite(initial) || initial < 0) {
      setError('Initial deposit cannot be negative.');
      return;
    }

    onCreate({
      name: cleanName,
      description: description.trim() || 'Focused saving session',
      targetAmount: Math.round(target * 100) / 100,
      endDate: hasDeadline && endDate ? endDate : null,
      kind,
      initialDeposit: Math.round(initial * 100) / 100,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-slate-950/45 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="new-session-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-lg bg-white rounded-t-3xl md:rounded-2xl shadow-xl border border-slate-200/80 max-h-[92dvh] flex flex-col overflow-hidden">
        <div className="md:hidden pt-2.5 pb-1 flex justify-center">
          <div className="w-10 h-1 rounded-full bg-slate-300" />
        </div>

        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-100">
          <h2 id="new-session-title" className="text-base font-semibold text-slate-900">
            Start a saving session
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close session drawer"
            className="min-h-[44px] min-w-[44px] -mr-2 flex items-center justify-center rounded-xl text-slate-500 hover:text-slate-900 hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto px-5 py-4 space-y-4">
          {/* Quick templates */}
          <div>
            <span className="block text-xs font-medium text-slate-500 mb-2">Quick templates</span>
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
              {SESSION_TEMPLATES.map((tpl) => (
                <button
                  key={tpl.name}
                  type="button"
                  onClick={() => applyTemplate(tpl)}
                  className="min-h-[38px] px-3 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-medium text-slate-700 whitespace-nowrap shrink-0 transition-colors"
                >
                  {tpl.name}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="session-name" className="block text-xs font-medium text-slate-500 mb-1.5">
              Session name
            </label>
            <input
              id="session-name"
              type="text"
              maxLength={60}
              placeholder="e.g. January Reset Sprint"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setError('');
              }}
              className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-700 focus:outline-none"
            />
          </div>

          <div>
            <span className="block text-xs font-medium text-slate-500 mb-1.5">Session type</span>
            <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-xl">
              {(['sprint', 'challenge', 'goal'] as SavingSessionKind[]).map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setKind(k)}
                  className={`min-h-[38px] rounded-lg text-xs font-medium capitalize transition-colors ${
                    kind === k ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                  }`}
                >
                  {k}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="session-target" className="block text-xs font-medium text-slate-500 mb-1.5">
                Target ({currencySymbol})
              </label>
              <input
                id="session-target"
                type="number"
                inputMode="decimal"
                step="1"
                min="1"
                value={targetStr}
                onChange={(e) => {
                  setTargetStr(e.target.value);
                  setError('');
                }}
                className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-white px-3.5 text-sm font-mono tabular-nums text-slate-900 focus:border-teal-700 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="session-initial" className="block text-xs font-medium text-slate-500 mb-1.5">
                Starting deposit ({currencySymbol})
              </label>
              <input
                id="session-initial"
                type="number"
                inputMode="decimal"
                step="0.01"
                min="0"
                placeholder="0"
                value={initialStr}
                onChange={(e) => setInitialStr(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-white px-3.5 text-sm font-mono tabular-nums text-slate-900 placeholder:text-slate-400 focus:border-teal-700 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="session-end" className="text-xs font-medium text-slate-500">
                Target end date
              </label>
              <button
                type="button"
                onClick={() => setHasDeadline((v) => !v)}
                className="text-xs font-medium text-teal-700 hover:text-teal-800"
              >
                {hasDeadline ? 'Switch to open-ended' : 'Set target date'}
              </button>
            </div>
            {hasDeadline ? (
              <input
                id="session-end"
                type="date"
                value={endDate}
                min={todayStr}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 focus:border-teal-700 focus:outline-none"
              />
            ) : (
              <p className="text-xs text-slate-500 py-2">Open-ended session with no fixed end date.</p>
            )}
          </div>

          <div>
            <label htmlFor="session-desc" className="block text-xs font-medium text-slate-500 mb-1.5">
              Note (optional)
            </label>
            <input
              id="session-desc"
              type="text"
              maxLength={120}
              placeholder="Rule or reminder for this session"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-700 focus:outline-none"
            />
          </div>

          {error && (
            <p className="text-xs font-medium text-rose-700" role="alert">
              {error}
            </p>
          )}

          <div className="pt-2 pb-safe">
            <button
              type="submit"
              className="w-full min-h-[48px] rounded-xl bg-teal-700 text-white text-sm font-semibold hover:bg-teal-800 active:scale-[0.99] transition-all flex items-center justify-center gap-2"
            >
              <Check className="w-4 h-4" />
              <span>Create saving session</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface SessionEntrySheetProps {
  session: SavingSession | null;
  mode: 'deposit' | 'withdraw';
  currencySymbol: string;
  onClose: () => void;
  onSubmit: (sessionId: string, amount: number, note: string, date: string) => void;
}

const ENTRY_QUICK_AMOUNTS = [10, 25, 50, 100];

export function SessionEntrySheet({
  session,
  mode,
  currencySymbol,
  onClose,
  onSubmit,
}: SessionEntrySheetProps) {
  const [amountStr, setAmountStr] = useState('');
  const [note, setNote] = useState('');
  const [date, setDate] = useState(toLocalDateString());
  const [error, setError] = useState('');

  useEffect(() => {
    if (!session) return;
    setAmountStr('');
    setNote('');
    setDate(toLocalDateString());
    setError('');
  }, [session, mode]);

  if (!session) return null;

  const isDeposit = mode === 'deposit';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = parseFloat(amountStr);
    if (!Number.isFinite(numeric) || numeric <= 0) {
      setError('Enter an amount greater than zero.');
      return;
    }
    const signedAmount = isDeposit ? Math.round(numeric * 100) / 100 : -Math.round(numeric * 100) / 100;
    const cleanNote =
      note.trim() || (isDeposit ? 'Session deposit' : 'Session withdrawal');
    onSubmit(session.id, signedAmount, cleanNote, date);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-slate-950/45 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="session-entry-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md bg-white rounded-t-3xl md:rounded-2xl shadow-xl border border-slate-200/80 overflow-hidden">
        <div className="md:hidden pt-2.5 pb-1 flex justify-center">
          <div className="w-10 h-1 rounded-full bg-slate-300" />
        </div>

        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-100">
          <div className="min-w-0">
            <h2 id="session-entry-title" className="text-base font-semibold text-slate-900 truncate">
              {isDeposit ? 'Add deposit' : 'Withdraw funds'}
            </h2>
            <p className="text-xs text-slate-500 truncate">{session.name}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close entry drawer"
            className="min-h-[44px] min-w-[44px] -mr-2 flex items-center justify-center rounded-xl text-slate-500 hover:text-slate-900 hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="px-5 py-4 space-y-4">
          <div>
            <label htmlFor="entry-amount" className="block text-xs font-medium text-slate-500 mb-1.5">
              Amount
            </label>
            <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50/70 px-4 py-3 focus-within:border-teal-700 focus-within:bg-white">
              <span className="text-2xl font-semibold text-slate-400">{currencySymbol}</span>
              <input
                id="entry-amount"
                type="number"
                inputMode="decimal"
                step="0.01"
                min="0"
                placeholder="0.00"
                autoFocus
                value={amountStr}
                onChange={(e) => {
                  setAmountStr(e.target.value);
                  setError('');
                }}
                className="w-full bg-transparent text-3xl font-semibold font-mono tabular-nums text-slate-900 placeholder:text-slate-300 focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-2 mt-2.5">
              {ENTRY_QUICK_AMOUNTS.map((val) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => {
                    const curr = parseFloat(amountStr) || 0;
                    setAmountStr(String(curr + val));
                    setError('');
                  }}
                  className="flex-1 min-h-[40px] rounded-xl border border-slate-200 bg-white text-xs font-medium font-mono tabular-nums text-slate-700 hover:bg-slate-50"
                >
                  +{currencySymbol}{val}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="entry-note" className="block text-xs font-medium text-slate-500 mb-1.5">
                Note
              </label>
              <input
                id="entry-note"
                type="text"
                maxLength={80}
                placeholder={isDeposit ? 'e.g. Skipped takeout' : 'e.g. Partial transfer'}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-700 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="entry-date" className="block text-xs font-medium text-slate-500 mb-1.5">
                Date
              </label>
              <input
                id="entry-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-900 focus:border-teal-700 focus:outline-none"
              />
            </div>
          </div>

          {error && (
            <p className="text-xs font-medium text-rose-700" role="alert">
              {error}
            </p>
          )}

          <div className="pt-2 pb-safe">
            <button
              type="submit"
              className={`w-full min-h-[48px] rounded-xl text-white text-sm font-semibold active:scale-[0.99] transition-all flex items-center justify-center gap-2 ${
                isDeposit ? 'bg-teal-700 hover:bg-teal-800' : 'bg-slate-900 hover:bg-slate-800'
              }`}
            >
              {isDeposit ? (
                <ArrowDownLeft className="w-4 h-4" />
              ) : (
                <ArrowUpRight className="w-4 h-4" />
              )}
              <span>{isDeposit ? 'Save deposit' : 'Record withdrawal'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
