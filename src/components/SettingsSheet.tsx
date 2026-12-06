import React, { useEffect, useState } from 'react';
import { X, Check, RotateCcw, Trash2 } from 'lucide-react';
import { AppSettings } from '../types/finance';

interface SettingsSheetProps {
  open: boolean;
  settings: AppSettings;
  onClose: () => void;
  onSave: (next: AppSettings) => void;
  onResetSample: () => void;
  onClearAll: () => void;
}

const CURRENCIES = ['$', '€', '£', '¥', '₹', 'RM'];

export function SettingsSheet({
  open,
  settings,
  onClose,
  onSave,
  onResetSample,
  onClearAll,
}: SettingsSheetProps) {
  const [currencySymbol, setCurrencySymbol] = useState(settings.currencySymbol);
  const [dailyBudgetStr, setDailyBudgetStr] = useState(String(settings.dailyBudget));
  const [monthlyBudgetStr, setMonthlyBudgetStr] = useState(String(settings.monthlyBudget));
  const [confirmAction, setConfirmAction] = useState<'none' | 'reset' | 'clear'>('none');

  useEffect(() => {
    if (!open) return;
    setCurrencySymbol(settings.currencySymbol);
    setDailyBudgetStr(String(settings.dailyBudget));
    setMonthlyBudgetStr(String(settings.monthlyBudget));
    setConfirmAction('none');
  }, [open, settings]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const daily = Math.max(1, parseFloat(dailyBudgetStr) || settings.dailyBudget);
    const monthly = Math.max(1, parseFloat(monthlyBudgetStr) || settings.monthlyBudget);
    onSave({
      currencySymbol,
      dailyBudget: Math.round(daily),
      monthlyBudget: Math.round(monthly),
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-slate-950/45 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-sheet-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md bg-white rounded-t-3xl md:rounded-2xl shadow-xl border border-slate-200/80 overflow-hidden">
        <div className="md:hidden pt-2.5 pb-1 flex justify-center">
          <div className="w-10 h-1 rounded-full bg-slate-300" />
        </div>

        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-100">
          <h2 id="settings-sheet-title" className="text-base font-semibold text-slate-900">
            Budgets & preferences
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="min-h-[44px] min-w-[44px] -mr-2 flex items-center justify-center rounded-xl text-slate-500 hover:text-slate-900 hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="px-5 py-4 space-y-5">
          <div>
            <span className="block text-xs font-medium text-slate-500 mb-2">Currency</span>
            <div className="grid grid-cols-6 gap-1.5">
              {CURRENCIES.map((sym) => (
                <button
                  key={sym}
                  type="button"
                  onClick={() => setCurrencySymbol(sym)}
                  className={`min-h-[44px] rounded-xl text-sm font-semibold transition-colors ${
                    currencySymbol === sym
                      ? 'bg-slate-900 text-white'
                      : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {sym}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="daily-cap" className="block text-xs font-medium text-slate-500 mb-1.5">
                Daily limit ({currencySymbol})
              </label>
              <input
                id="daily-cap"
                type="number"
                inputMode="numeric"
                min="1"
                value={dailyBudgetStr}
                onChange={(e) => setDailyBudgetStr(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-white px-3.5 text-sm font-mono tabular-nums text-slate-900 focus:border-teal-700 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="monthly-cap" className="block text-xs font-medium text-slate-500 mb-1.5">
                Monthly limit ({currencySymbol})
              </label>
              <input
                id="monthly-cap"
                type="number"
                inputMode="numeric"
                min="1"
                value={monthlyBudgetStr}
                onChange={(e) => setMonthlyBudgetStr(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-white px-3.5 text-sm font-mono tabular-nums text-slate-900 focus:border-teal-700 focus:outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            className="w-full min-h-[48px] rounded-xl bg-teal-700 text-white text-sm font-semibold hover:bg-teal-800 transition-colors flex items-center justify-center gap-2"
          >
            <Check className="w-4 h-4" />
            <span>Save preferences</span>
          </button>

          <div className="pt-3 border-t border-slate-100 space-y-2 pb-safe">
            <span className="block text-xs font-medium text-slate-500">Data management</span>

            {confirmAction === 'none' ? (
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmAction('reset')}
                  className="min-h-[44px] px-3 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center justify-center gap-1.5"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Restore sample</span>
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmAction('clear')}
                  className="min-h-[44px] px-3 rounded-xl border border-rose-200 bg-rose-50/60 text-xs font-medium text-rose-700 hover:bg-rose-100 flex items-center justify-center gap-1.5"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Clear all data</span>
                </button>
              </div>
            ) : (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-2.5">
                <p className="text-xs text-slate-700">
                  {confirmAction === 'reset'
                    ? 'Replace current data with sample expenses and saving sessions?'
                    : 'Delete all expenses and saving sessions on this device?'}
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmAction('none')}
                    className="flex-1 min-h-[40px] rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (confirmAction === 'reset') onResetSample();
                      else onClearAll();
                      onClose();
                    }}
                    className={`flex-1 min-h-[40px] rounded-lg text-xs font-semibold text-white ${
                      confirmAction === 'clear'
                        ? 'bg-rose-700 hover:bg-rose-800'
                        : 'bg-slate-900 hover:bg-slate-800'
                    }`}
                  >
                    {confirmAction === 'reset' ? 'Confirm restore' : 'Confirm clear'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
