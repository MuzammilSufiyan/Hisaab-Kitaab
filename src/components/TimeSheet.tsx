import React, { useEffect, useState } from 'react';
import { X, Check, Trash2, SlidersHorizontal } from 'lucide-react';
import { CustomCategoryItem, TimeCategory, TimeLog } from '../types/finance';
import {
  formatDuration,
  resolveTimeCategory,
  toLocalDateString,
  toResolvedCategoryMeta,
} from '../utils/format';
import { TimeCategoryIcon } from './TimeCategoryIcon';

interface TimeSheetProps {
  open: boolean;
  initialDate: string;
  editingLog: TimeLog | null;
  timeCategories: CustomCategoryItem[];
  onClose: () => void;
  onOpenCustomizeCategories?: () => void;
  onSave: (
    data: {
      title: string;
      category: TimeCategory;
      minutes: number;
      date: string;
      startTime: string;
      note: string;
    },
    existingId?: string
  ) => void;
  onDelete: (id: string) => void;
}

const MINUTE_CHUNKS: { label: string; minutes: number }[] = [
  { label: '5m', minutes: 5 },
  { label: '10m', minutes: 10 },
  { label: '20m', minutes: 20 },
  { label: '30m', minutes: 30 },
];

const HOUR_CHUNKS: { label: string; minutes: number }[] = [
  { label: '1h', minutes: 60 },
  { label: '2h', minutes: 120 },
  { label: '4h', minutes: 240 },
];

const CHUNKS_DESC = [240, 120, 60, 30, 20, 10, 5];

function decomposeToChunks(totalMinutes: number): number[] {
  if (totalMinutes <= 0 || totalMinutes > 485 || totalMinutes % 5 !== 0) return [];
  let rem = totalMinutes;
  const matched: number[] = [];
  for (const chunk of CHUNKS_DESC) {
    if (rem >= chunk) {
      matched.push(chunk);
      rem -= chunk;
    }
  }
  return rem === 0 ? matched : [];
}

export function TimeSheet({
  open,
  initialDate,
  editingLog,
  timeCategories,
  onClose,
  onOpenCustomizeCategories,
  onSave,
  onDelete,
}: TimeSheetProps) {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<TimeCategory>('work');
  const [hoursStr, setHoursStr] = useState('0');
  const [minutesStr, setMinutesStr] = useState('0');
  const [selectedChunks, setSelectedChunks] = useState<number[]>([]);
  const [date, setDate] = useState(initialDate);
  const [startTime, setStartTime] = useState('09:00');
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError('');
    setConfirmDelete(false);
    const firstVisibleId =
      timeCategories.find((c) => !c.hidden)?.id || timeCategories[0]?.id || 'work';
    if (editingLog) {
      setTitle(editingLog.title);
      setCategory(editingLog.category);
      setHoursStr(String(Math.floor(editingLog.minutes / 60)));
      setMinutesStr(String(editingLog.minutes % 60));
      setSelectedChunks(decomposeToChunks(editingLog.minutes));
      setDate(editingLog.date);
      setStartTime(editingLog.startTime);
      setNote(editingLog.note);
    } else {
      const now = new Date();
      const hh = String(now.getHours()).padStart(2, '0');
      const mm = String(now.getMinutes()).padStart(2, '0');
      setTitle('');
      setCategory(firstVisibleId);
      setHoursStr('0');
      setMinutesStr('0');
      setSelectedChunks([]);
      setDate(initialDate || toLocalDateString());
      setStartTime(`${hh}:${mm}`);
      setNote('');
    }
  }, [open, editingLog, initialDate, timeCategories]);

  if (!open) return null;

  const visibleTimeCategories = timeCategories
    .filter((c) => !c.hidden || c.id === category)
    .map(toResolvedCategoryMeta);

  const currentTotalMinutes =
    Math.max(0, parseInt(hoursStr || '0', 10) || 0) * 60 +
    Math.max(0, parseInt(minutesStr || '0', 10) || 0);

  const toggleChunk = (chunkMinutes: number) => {
    const nextChunks = selectedChunks.includes(chunkMinutes)
      ? selectedChunks.filter((c) => c !== chunkMinutes)
      : [...selectedChunks, chunkMinutes];
    const sum = nextChunks.reduce((acc, val) => acc + val, 0);
    setSelectedChunks(nextChunks);
    setHoursStr(String(Math.floor(sum / 60)));
    setMinutesStr(String(sum % 60));
    setError('');
  };

  const clearDuration = () => {
    setSelectedChunks([]);
    setHoursStr('0');
    setMinutesStr('0');
    setError('');
  };

  const handleManualDurationChange = (nextHoursStr: string, nextMinutesStr: string) => {
    setHoursStr(nextHoursStr);
    setMinutesStr(nextMinutesStr);
    const total =
      Math.max(0, parseInt(nextHoursStr || '0', 10) || 0) * 60 +
      Math.max(0, parseInt(nextMinutesStr || '0', 10) || 0);
    setSelectedChunks(decomposeToChunks(total));
    setError('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const h = Math.max(0, parseInt(hoursStr || '0', 10) || 0);
    const m = Math.max(0, parseInt(minutesStr || '0', 10) || 0);
    const totalMinutes = h * 60 + m;

    if (totalMinutes <= 0) {
      setError('Enter a duration greater than zero minutes.');
      return;
    }
    if (totalMinutes > 1440) {
      setError('Single activity duration cannot exceed 24 hours (1440 minutes).');
      return;
    }

    const fallbackLabel = resolveTimeCategory(category, timeCategories).label;

    onSave(
      {
        title: title.trim() || fallbackLabel,
        category,
        minutes: totalMinutes,
        date: date || toLocalDateString(),
        startTime: startTime || '09:00',
        note: note.trim(),
      },
      editingLog?.id
    );
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-slate-950/45 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="time-sheet-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-lg bg-white rounded-t-3xl md:rounded-2xl shadow-xl border border-slate-200/80 max-h-[92dvh] flex flex-col overflow-hidden">
        <div className="md:hidden pt-2.5 pb-1 flex justify-center shrink-0">
          <div className="w-10 h-1 rounded-full bg-slate-300" />
        </div>

        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-100 shrink-0">
          <h2 id="time-sheet-title" className="text-base font-semibold text-slate-900">
            {editingLog ? 'Edit time log' : 'Log time spent'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close time entry form"
            className="min-h-[44px] min-w-[44px] -mr-2 flex items-center justify-center rounded-xl text-slate-500 hover:text-slate-900 hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {/* Duration input */}
          <div>
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <span className="text-xs font-medium text-slate-500">
                Duration
                {currentTotalMinutes > 0 && (
                  <span className="ml-1.5 font-mono font-semibold text-teal-700 tabular-nums">
                    · {formatDuration(currentTotalMinutes)}
                  </span>
                )}
              </span>
              {(currentTotalMinutes > 0 || selectedChunks.length > 0) && (
                <button
                  type="button"
                  onClick={clearDuration}
                  className="text-xs font-medium text-slate-500 hover:text-slate-900 px-1.5 py-0.5 rounded-md hover:bg-slate-100 transition-colors"
                >
                  Clear
                </button>
              )}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="relative">
                <input
                  id="time-hours"
                  type="number"
                  inputMode="numeric"
                  min="0"
                  max="24"
                  aria-label="Hours"
                  value={hoursStr}
                  onChange={(e) => handleManualDurationChange(e.target.value, minutesStr)}
                  className="w-full min-h-[48px] rounded-xl border border-slate-200 bg-white pl-3.5 pr-12 text-lg font-mono font-bold tabular-nums text-slate-900 focus:border-teal-700 focus:outline-none"
                />
                <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-medium text-slate-400">
                  hrs
                </span>
              </div>

              <div className="relative">
                <input
                  id="time-minutes"
                  type="number"
                  inputMode="numeric"
                  min="0"
                  max="59"
                  aria-label="Minutes"
                  value={minutesStr}
                  onChange={(e) => handleManualDurationChange(hoursStr, e.target.value)}
                  className="w-full min-h-[48px] rounded-xl border border-slate-200 bg-white pl-3.5 pr-12 text-lg font-mono font-bold tabular-nums text-slate-900 focus:border-teal-700 focus:outline-none"
                />
                <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-medium text-slate-400">
                  min
                </span>
              </div>
            </div>

            <div className="mt-2.5 space-y-1.5">
              <div className="grid grid-cols-4 gap-1.5">
                {MINUTE_CHUNKS.map((chunk) => {
                  const isActive = selectedChunks.includes(chunk.minutes);
                  return (
                    <button
                      key={chunk.label}
                      type="button"
                      aria-pressed={isActive}
                      onClick={() => toggleChunk(chunk.minutes)}
                      className={`min-h-[40px] rounded-lg text-xs font-mono font-semibold border transition-colors whitespace-nowrap ${
                        isActive
                          ? 'bg-teal-700 border-teal-700 text-white shadow-xs'
                          : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      +{chunk.label}
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-3 gap-1.5">
                {HOUR_CHUNKS.map((chunk) => {
                  const isActive = selectedChunks.includes(chunk.minutes);
                  return (
                    <button
                      key={chunk.label}
                      type="button"
                      aria-pressed={isActive}
                      onClick={() => toggleChunk(chunk.minutes)}
                      className={`min-h-[40px] rounded-lg text-xs font-mono font-semibold border transition-colors whitespace-nowrap ${
                        isActive
                          ? 'bg-slate-900 border-slate-900 text-white shadow-xs'
                          : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      +{chunk.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Activity Title */}
          <div>
            <label htmlFor="time-title" className="block text-xs font-medium text-slate-500 mb-1.5">
              Activity
            </label>
            <input
              id="time-title"
              type="text"
              placeholder="e.g., Deep work, Morning walk, Family dinner"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-700 focus:outline-none"
            />
          </div>

          {/* Category grid */}
          <div>
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="text-xs font-medium text-slate-500">Routine category</span>
              {onOpenCustomizeCategories && (
                <button
                  type="button"
                  onClick={onOpenCustomizeCategories}
                  className="inline-flex items-center gap-1 text-xs font-medium text-teal-700 hover:text-teal-800 px-2 py-1 -mr-1 rounded-lg hover:bg-teal-50 transition-colors"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  <span>Customize</span>
                </button>
              )}
            </div>
            <div className="grid grid-cols-4 gap-2">
              {visibleTimeCategories.map((cat) => {
                const active = category === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCategory(cat.id)}
                    className={`min-h-[58px] p-2 rounded-xl border flex flex-col items-center justify-center gap-1 transition-all ${
                      active
                        ? 'border-teal-700 bg-teal-50/70 text-teal-800 shadow-xs'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <TimeCategoryIcon category={cat.id} icon={cat.icon} className="w-4 h-4 shrink-0" />
                    <span className="text-[11px] font-medium whitespace-nowrap truncate max-w-full">
                      {cat.shortLabel}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Date & Start Time */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="time-date" className="block text-xs font-medium text-slate-500 mb-1.5">
                Date
              </label>
              <input
                id="time-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-800 focus:border-teal-700 focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="time-start" className="block text-xs font-medium text-slate-500 mb-1.5">
                Start time
              </label>
              <input
                id="time-start"
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-800 focus:border-teal-700 focus:outline-none"
              />
            </div>
          </div>

          {/* Optional Note */}
          <div>
            <label htmlFor="time-note" className="block text-xs font-medium text-slate-500 mb-1.5">
              Note (optional)
            </label>
            <input
              id="time-note"
              type="text"
              placeholder="Routine details or context"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-700 focus:outline-none"
            />
          </div>

          {error && (
            <p className="text-xs font-medium text-rose-700" role="alert">
              {error}
            </p>
          )}

          <div className="pt-2 pb-safe space-y-2.5">
            <button
              type="submit"
              className="w-full min-h-[48px] rounded-xl bg-teal-700 text-white text-sm font-semibold hover:bg-teal-800 active:scale-[0.99] transition-all flex items-center justify-center gap-2"
            >
              <Check className="w-4 h-4" />
              <span>{editingLog ? 'Save changes' : 'Save time log'}</span>
            </button>

            {editingLog && (
              <div>
                {!confirmDelete ? (
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    className="w-full min-h-[44px] rounded-xl border border-rose-200 bg-rose-50/50 text-rose-700 text-xs font-medium hover:bg-rose-100/70 transition-colors flex items-center justify-center gap-1.5"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete entry</span>
                  </button>
                ) : (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(false)}
                      className="flex-1 min-h-[44px] rounded-xl border border-slate-200 text-xs font-medium text-slate-700"
                    >
                      Keep
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onDelete(editingLog.id);
                        onClose();
                      }}
                      className="flex-1 min-h-[44px] rounded-xl bg-rose-700 text-white text-xs font-semibold"
                    >
                      Confirm delete
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
