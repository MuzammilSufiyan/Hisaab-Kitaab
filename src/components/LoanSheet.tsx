import React, { useEffect, useState } from 'react';
import { X, Check, Trash2, ArrowUpRight, ArrowDownLeft } from 'lucide-react';
import { LoanDirection, LoanRecord, PaymentMethod } from '../types/finance';
import { formatCurrencyExact, getLoanRemaining, toLocalDateString } from '../utils/format';

interface LoanSheetProps {
  open: boolean;
  editingLoan: LoanRecord | null;
  currencySymbol: string;
  onClose: () => void;
  onSave: (
    data: {
      person: string;
      direction: LoanDirection;
      amount: number;
      note: string;
      date: string;
      dueDate: string | null;
      method: PaymentMethod;
    },
    existingId?: string
  ) => void;
  onDelete: (id: string) => void;
}

const PAYMENT_METHODS: PaymentMethod[] = ['Transfer', 'Cash', 'Card'];
const QUICK_AMOUNTS = [20, 50, 100, 500];

export function LoanSheet({
  open,
  editingLoan,
  currencySymbol,
  onClose,
  onSave,
  onDelete,
}: LoanSheetProps) {
  const [direction, setDirection] = useState<LoanDirection>('lent');
  const [person, setPerson] = useState('');
  const [amountStr, setAmountStr] = useState('');
  const [note, setNote] = useState('');
  const [date, setDate] = useState(() => toLocalDateString());
  const [dueDate, setDueDate] = useState('');
  const [method, setMethod] = useState<PaymentMethod>('Transfer');
  const [error, setError] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError('');
    setConfirmDelete(false);
    if (editingLoan) {
      setDirection(editingLoan.direction);
      setPerson(editingLoan.person);
      setAmountStr(String(editingLoan.amount));
      setNote(editingLoan.note);
      setDate(editingLoan.date);
      setDueDate(editingLoan.dueDate || '');
      setMethod(editingLoan.method);
    } else {
      setDirection('lent');
      setPerson('');
      setAmountStr('');
      setNote('');
      setDate(toLocalDateString());
      setDueDate('');
      setMethod('Transfer');
    }
  }, [open, editingLoan]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanPerson = person.trim();
    if (!cleanPerson) {
      setError('Enter the person or contact name.');
      return;
    }
    const numericAmount = parseFloat(amountStr);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setError('Enter an amount greater than zero.');
      return;
    }

    onSave(
      {
        person: cleanPerson,
        direction,
        amount: Math.round(numericAmount * 100) / 100,
        note: note.trim(),
        date: date || toLocalDateString(),
        dueDate: dueDate || null,
        method,
      },
      editingLoan?.id
    );
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-slate-950/45 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="loan-sheet-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-lg bg-white rounded-t-3xl md:rounded-2xl shadow-xl border border-slate-200/80 max-h-[92dvh] flex flex-col overflow-hidden">
        <div className="md:hidden pt-2.5 pb-1 flex justify-center shrink-0">
          <div className="w-10 h-1 rounded-full bg-slate-300" />
        </div>

        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-100 shrink-0">
          <h2 id="loan-sheet-title" className="text-base font-semibold text-slate-900">
            {editingLoan ? 'Edit gratuitous loan' : 'Record gratuitous loan'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close record dialog"
            className="min-h-[44px] min-w-[44px] -mr-2 flex items-center justify-center rounded-xl text-slate-500 hover:text-slate-900 hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto px-5 py-4 space-y-4">
          {/* Direction selector */}
          <div>
            <span className="block text-xs font-medium text-slate-500 mb-1.5">Type</span>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setDirection('lent')}
                className={`min-h-[48px] px-3 rounded-xl border text-left transition-all flex items-center gap-2.5 ${
                  direction === 'lent'
                    ? 'border-teal-700 bg-teal-50/80 text-teal-900 shadow-xs'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                <ArrowUpRight className="w-4 h-4 text-teal-700 shrink-0" />
                <div className="min-w-0">
                  <p className="text-xs font-semibold truncate">Money lent</p>
                  <p className="text-[11px] text-slate-500 truncate">They owe me</p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setDirection('borrowed')}
                className={`min-h-[48px] px-3 rounded-xl border text-left transition-all flex items-center gap-2.5 ${
                  direction === 'borrowed'
                    ? 'border-amber-700 bg-amber-50/80 text-amber-950 shadow-xs'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                <ArrowDownLeft className="w-4 h-4 text-amber-700 shrink-0" />
                <div className="min-w-0">
                  <p className="text-xs font-semibold truncate">Money borrowed</p>
                  <p className="text-[11px] text-slate-500 truncate">I owe them</p>
                </div>
              </button>
            </div>
          </div>

          {/* Person */}
          <div>
            <label htmlFor="loan-person" className="block text-xs font-medium text-slate-500 mb-1.5">
              {direction === 'lent' ? 'Lent to' : 'Borrowed from'}
            </label>
            <input
              id="loan-person"
              type="text"
              maxLength={60}
              autoFocus
              placeholder="e.g. Aarav Mehta, Roommate, Office"
              value={person}
              onChange={(e) => {
                setPerson(e.target.value);
                setError('');
              }}
              className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-700 focus:outline-none"
            />
          </div>

          {/* Amount */}
          <div>
            <label htmlFor="loan-amount" className="block text-xs font-medium text-slate-500 mb-1.5">
              Amount
            </label>
            <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50/70 px-4 py-2.5 focus-within:border-teal-700 focus-within:bg-white">
              <span className="text-xl font-semibold text-slate-400 select-none">
                {currencySymbol}
              </span>
              <input
                id="loan-amount"
                type="number"
                inputMode="decimal"
                step="0.01"
                min="0"
                placeholder="0.00"
                value={amountStr}
                onChange={(e) => {
                  setAmountStr(e.target.value);
                  setError('');
                }}
                className="w-full bg-transparent text-2xl font-semibold font-mono tabular-nums text-slate-900 placeholder:text-slate-300 focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-2 mt-2">
              {QUICK_AMOUNTS.map((val) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => {
                    const current = parseFloat(amountStr) || 0;
                    setAmountStr(String(Math.round((current + val) * 100) / 100));
                    setError('');
                  }}
                  className="flex-1 min-h-[38px] rounded-xl border border-slate-200 bg-white text-xs font-medium font-mono tabular-nums text-slate-700 hover:bg-slate-50"
                >
                  +{currencySymbol}{val}
                </button>
              ))}
            </div>
          </div>

          {/* Note */}
          <div>
            <label htmlFor="loan-note" className="block text-xs font-medium text-slate-500 mb-1.5">
              Reason or note (optional)
            </label>
            <input
              id="loan-note"
              type="text"
              maxLength={100}
              placeholder="e.g. Dinner bill split, trip tickets"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-700 focus:outline-none"
            />
          </div>

          {/* Method + Dates */}
          <div className="space-y-3">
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

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="loan-date" className="block text-xs font-medium text-slate-500 mb-1.5">
                  Date
                </label>
                <input
                  id="loan-date"
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-800 focus:border-teal-700 focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="loan-due-date" className="block text-xs font-medium text-slate-500 mb-1.5">
                  Due date (optional)
                </label>
                <input
                  id="loan-due-date"
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-800 focus:border-teal-700 focus:outline-none"
                />
              </div>
            </div>
          </div>

          {error && (
            <p className="text-xs font-medium text-rose-700" role="alert">
              {error}
            </p>
          )}

          {/* Actions */}
          <div className="pt-2 pb-safe flex items-center gap-3">
            {editingLoan && !confirmDelete && (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="min-h-[48px] px-4 rounded-xl border border-rose-200 bg-rose-50/70 text-rose-700 hover:bg-rose-100 text-sm font-medium flex items-center justify-center gap-1.5"
              >
                <Trash2 className="w-4 h-4" />
                <span>Delete</span>
              </button>
            )}

            {editingLoan && confirmDelete ? (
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
                    onDelete(editingLoan.id);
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
                className="flex-1 min-h-[48px] rounded-xl bg-teal-700 text-white text-sm font-semibold hover:bg-teal-800 flex items-center justify-center gap-2"
              >
                <Check className="w-4 h-4" />
                <span>{editingLoan ? 'Save changes' : 'Save record'}</span>
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}

interface LoanRepaymentSheetProps {
  loan: LoanRecord | null;
  currencySymbol: string;
  onClose: () => void;
  onSubmit: (loanId: string, amount: number, note: string, date: string) => void;
}

export function LoanRepaymentSheet({
  loan,
  currencySymbol,
  onClose,
  onSubmit,
}: LoanRepaymentSheetProps) {
  const [amountStr, setAmountStr] = useState('');
  const [note, setNote] = useState('');
  const [date, setDate] = useState(() => toLocalDateString());
  const [error, setError] = useState('');

  const remaining = loan ? getLoanRemaining(loan) : 0;

  useEffect(() => {
    if (!loan) return;
    const rem = getLoanRemaining(loan);
    setAmountStr(rem > 0 ? String(rem) : '');
    setNote('');
    setDate(toLocalDateString());
    setError('');
  }, [loan]);

  if (!loan) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = parseFloat(amountStr);
    if (!Number.isFinite(numeric) || numeric <= 0) {
      setError('Enter a payment amount greater than zero.');
      return;
    }
    const rounded = Math.round(numeric * 100) / 100;
    if (rounded > remaining + 0.001) {
      setError(
        `Amount exceeds remaining balance (${formatCurrencyExact(remaining, currencySymbol)}).`
      );
      return;
    }

    onSubmit(
      loan.id,
      rounded,
      note.trim() || (rounded >= remaining ? 'Settled in full' : 'Partial repayment'),
      date || toLocalDateString()
    );
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-slate-950/45 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="repayment-sheet-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md bg-white rounded-t-3xl md:rounded-2xl shadow-xl border border-slate-200/80 max-h-[90dvh] flex flex-col overflow-hidden">
        <div className="md:hidden pt-2.5 pb-1 flex justify-center shrink-0">
          <div className="w-10 h-1 rounded-full bg-slate-300" />
        </div>

        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-100 shrink-0">
          <div className="min-w-0">
            <h2 id="repayment-sheet-title" className="text-base font-semibold text-slate-900 truncate">
              {loan.direction === 'lent'
                ? `Payment from ${loan.person}`
                : `Repayment to ${loan.person}`}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
              {formatCurrencyExact(remaining, currencySymbol)} remaining
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close repayment dialog"
            className="min-h-[44px] min-w-[44px] -mr-2 flex items-center justify-center rounded-xl text-slate-500 hover:text-slate-900 hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto px-5 py-4 space-y-4">
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="repayment-amount" className="text-xs font-medium text-slate-500">
                Amount
              </label>
              <button
                type="button"
                onClick={() => {
                  setAmountStr(String(remaining));
                  setError('');
                }}
                className="text-xs font-medium text-teal-700 hover:text-teal-800"
              >
                Full remaining ({formatCurrencyExact(remaining, currencySymbol)})
              </button>
            </div>
            <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50/70 px-4 py-2.5 focus-within:border-teal-700 focus-within:bg-white">
              <span className="text-xl font-semibold text-slate-400 select-none">
                {currencySymbol}
              </span>
              <input
                id="repayment-amount"
                type="number"
                inputMode="decimal"
                step="0.01"
                min="0"
                autoFocus
                placeholder="0.00"
                value={amountStr}
                onChange={(e) => {
                  setAmountStr(e.target.value);
                  setError('');
                }}
                className="w-full bg-transparent text-2xl font-semibold font-mono tabular-nums text-slate-900 placeholder:text-slate-300 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="repayment-note" className="block text-xs font-medium text-slate-500 mb-1.5">
              Note (optional)
            </label>
            <input
              id="repayment-note"
              type="text"
              maxLength={80}
              placeholder="e.g. Bank transfer, cash return"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-700 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="repayment-date" className="block text-xs font-medium text-slate-500 mb-1.5">
              Date
            </label>
            <input
              id="repayment-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-medium text-slate-800 focus:border-teal-700 focus:outline-none"
            />
          </div>

          {error && (
            <p className="text-xs font-medium text-rose-700" role="alert">
              {error}
            </p>
          )}

          <div className="pt-1 pb-safe">
            <button
              type="submit"
              className="w-full min-h-[48px] rounded-xl bg-teal-700 text-white text-sm font-semibold hover:bg-teal-800 flex items-center justify-center gap-2"
            >
              <Check className="w-4 h-4" />
              <span>Record payment</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
