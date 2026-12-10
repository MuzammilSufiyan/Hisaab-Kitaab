import React, { useState, useEffect } from 'react';
import { X, Trash2, Check, SlidersHorizontal } from 'lucide-react';
import {
  CustomCategoryItem,
  Expense,
  ExpenseCategory,
  PaymentMethod,
} from '../types/finance';
import {
  resolveExpenseCategory,
  toLocalDateString,
  toResolvedCategoryMeta,
} from '../utils/format';
import { CategoryIcon } from './CategoryIcon';

interface ExpenseSheetProps {
  open: boolean;
  initialDate: string;
  editingExpense: Expense | null;
  currencySymbol: string;
  expenseCategories: CustomCategoryItem[];
  onClose: () => void;
  onOpenCustomizeCategories?: () => void;
  onSave: (expenseData: Omit<Expense, 'id' | 'createdAt'>, existingId?: string) => void;
  onDelete: (id: string) => void;
}

const PAYMENT_METHODS: PaymentMethod[] = ['Card', 'Cash', 'Transfer'];
const QUICK_AMOUNTS = [5, 10, 20, 50];

export function ExpenseSheet({
  open,
  initialDate,
  editingExpense,
  currencySymbol,
  expenseCategories,
  onClose,
  onOpenCustomizeCategories,
  onSave,
  onDelete,
}: ExpenseSheetProps) {
  const [amountStr, setAmountStr] = useState('');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ExpenseCategory>('food');
  const [method, setMethod] = useState<PaymentMethod>('Card');
  const [date, setDate] = useState(initialDate);
  const [time, setTime] = useState('12:00');
  const [error, setError] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError('');
    setConfirmDelete(false);
    const firstVisibleId =
      expenseCategories.find((c) => !c.hidden)?.id || expenseCategories[0]?.id || 'food';
    if (editingExpense) {
      setAmountStr(String(editingExpense.amount));
      setTitle(editingExpense.title);
      setCategory(editingExpense.category);
      setMethod(editingExpense.method);
      setDate(editingExpense.date);
      setTime(editingExpense.time);
    } else {
      const now = new Date();
      const hh = String(now.getHours()).padStart(2, '0');
      const mm = String(now.getMinutes()).padStart(2, '0');
      setAmountStr('');
      setTitle('');
      setCategory(firstVisibleId);
      setMethod('Card');
      setDate(initialDate || toLocalDateString(now));
      setTime(`${hh}:${mm}`);
    }
  }, [open, editingExpense, initialDate, expenseCategories]);

  if (!open) return null;

  const visibleCategories = expenseCategories
    .filter((c) => !c.hidden || c.id === category)
    .map(toResolvedCategoryMeta);

  const handleQuickAdd = (delta: number) => {
    const current = parseFloat(amountStr) || 0;
    const next = Math.round((current + delta) * 100) / 100;
    setAmountStr(String(next));
    setError('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numericAmount = parseFloat(amountStr);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setError('Enter an amount greater than zero.');
      return;
    }
    const cleanTitle =
      title.trim() || resolveExpenseCategory(category, expenseCategories).label;
    onSave(
      {
        title: cleanTitle,
        amount: Math.round(numericAmount * 100) / 100,
        category,
        method,
        date,
        time,
      },
      editingExpense?.id
    );
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-slate-950/45 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="expense-sheet-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-lg bg-white rounded-t-3xl md:rounded-2xl shadow-xl border border-slate-200/80 max-h-[92dvh] flex flex-col overflow-hidden">
        <div className="md:hidden pt-2.5 pb-1 flex justify-center">
          <div className="w-10 h-1 rounded-full bg-slate-300" />
        </div>

        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-100">
          <h2 id="expense-sheet-title" className="text-base font-semibold text-slate-900">
            {editingExpense ? 'Edit expense' : 'Add daily expense'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close expense drawer"
            className="min-h-[44px] min-w-[44px] -mr-2 flex items-center justify-center rounded-xl text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto px-5 py-4 space-y-5">
          {/* Amount input */}
          <div>
            <label htmlFor="expense-amount" className="block text-xs font-medium text-slate-500 mb-1.5">
              Amount
            </label>
            <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50/70 px-4 py-3 focus-within:border-teal-700 focus-within:bg-white focus-within:ring-2 focus-within:ring-teal-700/15 transition-colors">
              <span className="text-2xl font-semibold text-slate-400 select-none">
                {currencySymbol}
              </span>
              <input
                id="expense-amount"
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
              {QUICK_AMOUNTS.map((val) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => handleQuickAdd(val)}
                  className="flex-1 min-h-[40px] rounded-xl border border-slate-200 bg-white text-xs font-medium font-mono tabular-nums text-slate-700 hover:bg-slate-50 active:scale-[0.98] transition-all"
                >
                  +{currencySymbol}{val}
                </button>
              ))}
            </div>
            {error && (
              <p className="mt-2 text-xs font-medium text-rose-700" role="alert">
                {error}
              </p>
            )}
          </div>

          {/* Merchant / note */}
          <div>
            <label htmlFor="expense-title" className="block text-xs font-medium text-slate-500 mb-1.5">
              Note or merchant
            </label>
            <input
              id="expense-title"
              type="text"
              maxLength={80}
              placeholder="e.g. Morning coffee, metro card, lunch"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/15"
            />
          </div>

          {/* Category grid */}
          <div>
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="text-xs font-medium text-slate-500">Category</span>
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
            <div className="grid grid-cols-3 gap-2">
              {visibleCategories.map((cat) => {
                const selected = category === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCategory(cat.id)}
                    className={`min-h-[60px] px-1.5 py-2 rounded-xl border flex flex-col items-center justify-center gap-1.5 transition-all ${
                      selected
                        ? 'border-teal-700 bg-teal-50/80 text-teal-800 shadow-xs'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <CategoryIcon category={cat.id} icon={cat.icon} className="w-4 h-4 shrink-0" />
                    <span className="text-[11px] font-medium whitespace-nowrap truncate max-w-full">
                      {cat.shortLabel}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Payment method & Date/Time */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <span className="block text-xs font-medium text-slate-500 mb-1.5">Method</span>
              <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-xl">
                {PAYMENT_METHODS.map((pm) => (
                  <button
                    key={pm}
                    type="button"
                    onClick={() => setMethod(pm)}
                    className={`min-h-[38px] rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                      method === pm
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {pm}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label htmlFor="expense-date" className="block text-xs font-medium text-slate-500 mb-1.5">
                  Date
                </label>
                <input
                  id="expense-date"
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-800 focus:border-teal-700 focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="expense-time" className="block text-xs font-medium text-slate-500 mb-1.5">
                  Time
                </label>
                <input
                  id="expense-time"
                  type="time"
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-800 focus:border-teal-700 focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="pt-2 pb-safe flex items-center gap-3">
            {editingExpense && !confirmDelete && (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                aria-label="Delete expense"
                className="min-h-[48px] px-4 rounded-xl border border-rose-200 bg-rose-50/70 text-rose-700 hover:bg-rose-100 text-sm font-medium flex items-center justify-center gap-1.5 transition-colors"
              >
                <Trash2 className="w-4 h-4" />
                <span>Delete</span>
              </button>
            )}

            {editingExpense && confirmDelete ? (
              <div className="w-full flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="flex-1 min-h-[48px] rounded-xl border border-slate-200 bg-white text-slate-700 text-sm font-medium"
                >
                  Keep
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onDelete(editingExpense.id);
                    onClose();
                  }}
                  className="flex-1 min-h-[48px] rounded-xl bg-rose-700 text-white text-sm font-medium hover:bg-rose-800"
                >
                  Confirm Delete
                </button>
              </div>
            ) : (
              <button
                type="submit"
                className="flex-1 min-h-[48px] rounded-xl bg-teal-700 text-white text-sm font-semibold hover:bg-teal-800 active:scale-[0.99] transition-all flex items-center justify-center gap-2 shadow-sm shadow-teal-900/10"
              >
                <Check className="w-4 h-4" />
                <span>{editingExpense ? 'Save changes' : 'Add expense'}</span>
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
