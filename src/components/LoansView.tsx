import { useMemo, useState } from 'react';
import {
  Plus,
  Search,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  Pencil,
  Trash2,
  ArrowUpRight,
  ArrowDownLeft,
} from 'lucide-react';
import { AppSettings, LoanRecord } from '../types/finance';
import {
  formatCurrency,
  formatCurrencyExact,
  formatHumanDate,
  getLoanPaidAmount,
  getLoanRemaining,
  toLocalDateString,
} from '../utils/format';
import { ProgressRing } from './ProgressRing';

type LoanFilter = 'all' | 'lent' | 'borrowed' | 'settled';

interface LoansViewProps {
  loans: LoanRecord[];
  settings: AppSettings;
  onOpenNewLoan: () => void;
  onEditLoan: (loan: LoanRecord) => void;
  onOpenRepayment: (loan: LoanRecord) => void;
  onSettleFull: (loanId: string) => void;
  onDeleteLoan: (loanId: string) => void;
  onDeleteRepayment: (loanId: string, repaymentId: string) => void;
}

export function LoansView({
  loans,
  settings,
  onOpenNewLoan,
  onEditLoan,
  onOpenRepayment,
  onSettleFull,
  onDeleteLoan,
  onDeleteRepayment,
}: LoansViewProps) {
  const todayStr = toLocalDateString();
  const [filter, setFilter] = useState<LoanFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const summary = useMemo(() => {
    let toReceive = 0;
    let toRepay = 0;
    let openLentCount = 0;
    let openBorrowedCount = 0;
    let settledCount = 0;

    for (const loan of loans) {
      const rem = getLoanRemaining(loan);
      if (rem <= 0) {
        settledCount += 1;
      } else if (loan.direction === 'lent') {
        toReceive += rem;
        openLentCount += 1;
      } else {
        toRepay += rem;
        openBorrowedCount += 1;
      }
    }

    const net = Math.round((toReceive - toRepay) * 100) / 100;
    return {
      toReceive: Math.round(toReceive * 100) / 100,
      toRepay: Math.round(toRepay * 100) / 100,
      net,
      openLentCount,
      openBorrowedCount,
      settledCount,
    };
  }, [loans]);

  const filteredLoans = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return loans
      .filter((loan) => {
        const rem = getLoanRemaining(loan);
        const isSettled = rem <= 0;

        if (filter === 'lent' && (loan.direction !== 'lent' || isSettled)) return false;
        if (filter === 'borrowed' && (loan.direction !== 'borrowed' || isSettled)) return false;
        if (filter === 'settled' && !isSettled) return false;

        if (
          q &&
          !loan.person.toLowerCase().includes(q) &&
          !loan.note.toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        const aSettled = getLoanRemaining(a) <= 0 ? 1 : 0;
        const bSettled = getLoanRemaining(b) <= 0 ? 1 : 0;
        if (aSettled !== bSettled) return aSettled - bSettled;
        return b.date.localeCompare(a.date) || b.createdAt - a.createdAt;
      });
  }, [loans, filter, searchQuery]);

  const filterTabs: { id: LoanFilter; label: string; count: number }[] = [
    { id: 'all', label: 'All', count: loans.length },
    { id: 'lent', label: 'Lent', count: summary.openLentCount },
    { id: 'borrowed', label: 'Borrowed', count: summary.openBorrowedCount },
    { id: 'settled', label: 'Settled', count: summary.settledCount },
  ];

  return (
    <div className="space-y-4 md:space-y-5 w-full max-w-full">
      {/* Summary Hero Card */}
      <section
        aria-label="Borrowed and lent summary"
        data-tour="loans-hero"
        className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5 space-y-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs text-slate-500">
              {summary.net > 0
                ? 'Net receivable · Others owe you more'
                : summary.net < 0
                ? 'Net payable · You owe more'
                : 'Net balance · All squared up'}
            </p>
            <p
              className={`mt-1 text-2xl sm:text-4xl font-bold font-mono tabular-nums ${
                summary.net > 0
                  ? 'text-teal-700'
                  : summary.net < 0
                  ? 'text-amber-700'
                  : 'text-slate-900'
              }`}
            >
              {summary.net > 0 ? '+' : ''}
              {formatCurrencyExact(summary.net, settings.currencySymbol)}
            </p>
          </div>

          <button
            type="button"
            onClick={onOpenNewLoan}
            className="min-h-[44px] px-4 py-2.5 rounded-xl bg-teal-700 text-white text-xs font-semibold hover:bg-teal-800 active:scale-[0.98] transition-all inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Record lend / borrow</span>
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3 pt-3 border-t border-slate-100">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-xs text-slate-500">
              <ArrowUpRight className="w-3.5 h-3.5 text-teal-700 shrink-0" />
              <span className="truncate">To receive (Lent)</span>
            </div>
            <p className="mt-1 text-lg sm:text-xl font-bold font-mono tabular-nums text-slate-900">
              {formatCurrencyExact(summary.toReceive, settings.currencySymbol)}
            </p>
            <p className="text-[11px] text-slate-500 tabular-nums">
              {summary.openLentCount} open {summary.openLentCount === 1 ? 'record' : 'records'}
            </p>
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-xs text-slate-500">
              <ArrowDownLeft className="w-3.5 h-3.5 text-amber-700 shrink-0" />
              <span className="truncate">To repay (Borrowed)</span>
            </div>
            <p className="mt-1 text-lg sm:text-xl font-bold font-mono tabular-nums text-slate-900">
              {formatCurrencyExact(summary.toRepay, settings.currencySymbol)}
            </p>
            <p className="text-[11px] text-slate-500 tabular-nums">
              {summary.openBorrowedCount} open{' '}
              {summary.openBorrowedCount === 1 ? 'record' : 'records'}
            </p>
          </div>
        </div>
      </section>

      {/* Filters & Search */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 sm:gap-3 min-w-0 w-full">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5 sm:pb-0 flex-1 min-w-0 w-full">
          {filterTabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setFilter(t.id)}
              className={`min-h-[40px] px-3.5 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                filter === t.id
                  ? 'bg-slate-900 text-white'
                  : 'bg-white border border-slate-200 text-slate-600 hover:text-slate-900'
              }`}
            >
              {t.label} ({t.count})
            </button>
          ))}
        </div>

        <div className="relative sm:w-56 shrink-0">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search person or note..."
            aria-label="Search borrowed and lent records"
            className="w-full min-h-[42px] pl-9 pr-3 rounded-xl border border-slate-200 bg-white text-xs text-slate-800 placeholder:text-slate-400 focus:border-teal-700 focus:outline-none"
          />
        </div>
      </div>

      {/* Records List */}
      {filteredLoans.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 px-6 py-12 text-center">
          <p className="text-sm font-medium text-slate-800">
            {loans.length === 0
              ? 'No borrowed or lent records yet'
              : 'No matching records in this filter'}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {loans.length === 0
              ? 'Keep track of money you lend to friends or borrow from others.'
              : 'Try switching tabs or clearing your search.'}
          </p>
          {loans.length === 0 ? (
            <button
              type="button"
              onClick={onOpenNewLoan}
              className="mt-4 inline-flex min-h-[44px] px-5 py-2.5 rounded-xl bg-teal-700 text-white text-xs font-semibold hover:bg-teal-800 items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>Record lend / borrow</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setFilter('all');
                setSearchQuery('');
              }}
              className="mt-4 inline-flex min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              Clear filters
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
          {filteredLoans.map((loan) => {
            const paid = getLoanPaidAmount(loan.repayments);
            const remaining = getLoanRemaining(loan);
            const isSettled = remaining <= 0;
            const ratio = loan.amount > 0 ? Math.min(1, paid / loan.amount) : 1;
            const isOverdue = !isSettled && loan.dueDate !== null && loan.dueDate < todayStr;
            const isExpanded = expandedId === loan.id;
            const isConfirmingDelete = confirmDeleteId === loan.id;

            const sortedRepayments = [...loan.repayments].sort(
              (a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt
            );

            return (
              <article
                key={loan.id}
                className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5 space-y-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-slate-500">
                      <span
                        className={`font-medium ${
                          loan.direction === 'lent' ? 'text-teal-700' : 'text-amber-700'
                        }`}
                      >
                        {loan.direction === 'lent' ? 'Lent to' : 'Borrowed from'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{loan.method}</span>
                      <span aria-hidden="true">·</span>
                      <span>{formatHumanDate(loan.date, todayStr)}</span>
                      {loan.dueDate && !isSettled && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className={isOverdue ? 'text-rose-700 font-medium' : ''}>
                            {isOverdue
                              ? `Overdue (${formatHumanDate(loan.dueDate, todayStr)})`
                              : `Due ${formatHumanDate(loan.dueDate, todayStr)}`}
                          </span>
                        </>
                      )}
                      {isSettled && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-teal-700 font-medium">Settled</span>
                        </>
                      )}
                    </div>

                    <h3 className="mt-1 text-base font-semibold text-slate-900 truncate">
                      {loan.person}
                    </h3>
                    {loan.note && (
                      <p className="mt-0.5 text-xs text-slate-500 line-clamp-2">{loan.note}</p>
                    )}
                  </div>

                  <ProgressRing
                    progress={ratio}
                    size={54}
                    strokeWidth={5}
                    strokeColor={
                      isSettled
                        ? '#0F766E'
                        : loan.direction === 'lent'
                        ? '#0F766E'
                        : '#B45309'
                    }
                    label={`${loan.person} repayment progress`}
                  />
                </div>

                {/* Amounts & Progress Bar */}
                <div>
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-xl font-bold font-mono tabular-nums text-slate-900">
                      {isSettled
                        ? formatCurrencyExact(loan.amount, settings.currencySymbol)
                        : formatCurrencyExact(remaining, settings.currencySymbol)}
                    </span>
                    <span className="text-xs text-slate-500 font-mono tabular-nums">
                      {isSettled
                        ? 'Settled in full'
                        : `left of ${formatCurrency(loan.amount, settings.currencySymbol)}`}
                    </span>
                  </div>

                  <div className="mt-2 h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        isSettled || loan.direction === 'lent' ? 'bg-teal-700' : 'bg-amber-600'
                      }`}
                      style={{ width: `${Math.round(ratio * 100)}%` }}
                    />
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-2 pt-0.5">
                  {!isSettled && (
                    <>
                      <button
                        type="button"
                        onClick={() => onOpenRepayment(loan)}
                        className="flex-1 min-h-[44px] px-3 rounded-xl bg-teal-700 text-white text-xs font-semibold hover:bg-teal-800 active:scale-[0.98] transition-all whitespace-nowrap"
                      >
                        + Payment
                      </button>
                      <button
                        type="button"
                        onClick={() => onSettleFull(loan.id)}
                        className="min-h-[44px] px-3.5 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1.5 whitespace-nowrap"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5 text-teal-700" />
                        <span>Settle</span>
                      </button>
                    </>
                  )}

                  <button
                    type="button"
                    onClick={() => onEditLoan(loan)}
                    aria-label={`Edit record with ${loan.person}`}
                    className={`min-h-[44px] px-3.5 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 inline-flex items-center justify-center gap-1.5 ${
                      isSettled ? 'flex-1' : ''
                    }`}
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    {isSettled && <span>Edit record</span>}
                  </button>
                </div>

                {/* Repayment History & Remove Footer */}
                <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setExpandedId(isExpanded ? null : loan.id)}
                    className="min-h-[36px] text-xs font-medium text-slate-600 hover:text-slate-900 inline-flex items-center gap-1"
                  >
                    <span>Payments ({loan.repayments.length})</span>
                    {isExpanded ? (
                      <ChevronUp className="w-3.5 h-3.5" />
                    ) : (
                      <ChevronDown className="w-3.5 h-3.5" />
                    )}
                  </button>

                  {!isConfirmingDelete ? (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(loan.id)}
                      className="min-h-[36px] px-2 text-xs text-slate-400 hover:text-rose-700 transition-colors"
                    >
                      Remove
                    </button>
                  ) : (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="min-h-[34px] px-2.5 rounded-lg border border-slate-200 text-xs text-slate-600"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteLoan(loan.id);
                          setConfirmDeleteId(null);
                        }}
                        className="min-h-[34px] px-2.5 rounded-lg bg-rose-700 text-white text-xs font-medium"
                      >
                        Delete
                      </button>
                    </div>
                  )}
                </div>

                {isExpanded && (
                  <div className="pt-1">
                    {sortedRepayments.length === 0 ? (
                      <p className="text-xs text-slate-400 py-2">No repayments recorded yet.</p>
                    ) : (
                      <ul className="divide-y divide-slate-100 rounded-xl bg-slate-50/70 px-3">
                        {sortedRepayments.map((rep) => (
                          <li
                            key={rep.id}
                            className="py-2.5 flex items-center justify-between gap-2 text-xs"
                          >
                            <div className="min-w-0">
                              <p className="font-medium text-slate-800 truncate">{rep.note}</p>
                              <p className="text-[11px] text-slate-500">
                                {formatHumanDate(rep.date, todayStr)}
                              </p>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <span className="font-mono tabular-nums font-semibold text-teal-700">
                                {formatCurrencyExact(rep.amount, settings.currencySymbol)}
                              </span>
                              <button
                                type="button"
                                onClick={() => onDeleteRepayment(loan.id, rep.id)}
                                aria-label="Delete payment entry"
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
