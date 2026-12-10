import { useEffect, useRef, useState } from 'react';
import {
  CalendarDays,
  BarChart3,
  Vault,
  Plus,
  SlidersHorizontal,
  BookOpenText,
  HelpCircle,
  HandCoins,
  Clock,
} from 'lucide-react';
import {
  ActiveTab,
  AppSettings,
  AppState,
  CustomCategoryItem,
  DayKind,
  Expense,
  LoanDirection,
  LoanRecord,
  PaymentMethod,
  SavingSession,
  SavingSessionKind,
  SavingSessionStatus,
  TimeCategory,
  TimeLog,
} from './types/finance';
import {
  getDefaultDayKind,
  getLoanRemaining,
  getSessionTotal,
  toLocalDateString,
} from './utils/format';
import {
  createSeedState,
  exportFullBackup,
  loadAppState,
  saveAppState,
} from './utils/storage';
import {
  consumeWidgetExpenses,
  consumeWidgetTimeLogs,
  syncWidgetSummary,
} from './utils/widgetBridge';
import {
  AppLockConfig,
  checkBiometricSupport,
  loadAppLockConfig,
  promptBiometricAuth,
  saveAppLockConfig,
} from './utils/appLock';
import { DailyView } from './components/DailyView';
import { ReportView } from './components/ReportView';
import { SavingsView } from './components/SavingsView';
import { LoansView } from './components/LoansView';
import { TimeView } from './components/TimeView';
import { ExpenseSheet } from './components/ExpenseSheet';
import { NewSessionSheet, SessionEntrySheet } from './components/SavingSessionSheet';
import { LoanSheet, LoanRepaymentSheet } from './components/LoanSheet';
import { TimeSheet } from './components/TimeSheet';
import { SettingsSheet } from './components/SettingsSheet';
import { CategoryKind, CategoryManagerSheet } from './components/CategoryManagerSheet';
import { LockScreen } from './components/LockScreen';
import {
  WalkMeTour,
  hasCompletedTour,
  markTourCompleted,
} from './components/WalkMeTour';

const NAV_ITEMS: { id: ActiveTab; label: string; desktopLabel: string }[] = [
  { id: 'daily', label: 'Daily', desktopLabel: 'Daily' },
  { id: 'report', label: 'Report', desktopLabel: 'Report' },
  { id: 'savings', label: 'Savings', desktopLabel: 'Savings' },
  { id: 'loans', label: 'Gratuitous loan', desktopLabel: 'Gratuitous loan' },
  { id: 'time', label: 'Time', desktopLabel: 'Time' },
];

const NAV_ICON_MAP: Record<ActiveTab, typeof CalendarDays> = {
  daily: CalendarDays,
  report: BarChart3,
  savings: Vault,
  loans: HandCoins,
  time: Clock,
};

export default function App() {
  const [state, setState] = useState<AppState>(() => loadAppState());
  const [activeTab, setActiveTab] = useState<ActiveTab>('daily');
  const [selectedDate, setSelectedDate] = useState<string>(() => toLocalDateString());
  const [iconError, setIconError] = useState(false);

  // Sheets & Modals
  const [expenseSheetOpen, setExpenseSheetOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [newSessionOpen, setNewSessionOpen] = useState(false);
  const [entryModalState, setEntryModalState] = useState<{
    session: SavingSession | null;
    mode: 'deposit' | 'withdraw';
  }>({ session: null, mode: 'deposit' });
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [categoryManagerState, setCategoryManagerState] = useState<{
    open: boolean;
    kind: CategoryKind;
  }>({ open: false, kind: 'expense' });
  const [loanSheetOpen, setLoanSheetOpen] = useState(false);
  const [editingLoan, setEditingLoan] = useState<LoanRecord | null>(null);
  const [repaymentLoanId, setRepaymentLoanId] = useState<string | null>(null);
  const [timeSheetOpen, setTimeSheetOpen] = useState(false);
  const [editingTimeLog, setEditingTimeLog] = useState<TimeLog | null>(null);
  const [tourOpen, setTourOpen] = useState(false);
  const [showTourPrompt, setShowTourPrompt] = useState<boolean>(() => !hasCompletedTour());
  const [lockConfig, setLockConfig] = useState<AppLockConfig>(() => loadAppLockConfig());
  const [isLocked, setIsLocked] = useState<boolean>(() => loadAppLockConfig().enabled);
  const [biometricAvailable, setBiometricAvailable] = useState(false);
  const widgetHydratedRef = useRef(false);
  const lastBackgroundAtRef = useRef<number | null>(null);
  const biometricBusyRef = useRef(false);
  const latestCategoriesRef = useRef({
    expenseCategories: state.expenseCategories,
    timeCategories: state.timeCategories,
  });

  useEffect(() => {
    latestCategoriesRef.current = {
      expenseCategories: state.expenseCategories,
      timeCategories: state.timeCategories,
    };
  }, [state.expenseCategories, state.timeCategories]);

  useEffect(() => {
    void checkBiometricSupport().then((res) => {
      setBiometricAvailable(res.hasBiometric);
    });
  }, []);

  useEffect(() => {
    saveAppLockConfig(lockConfig);
  }, [lockConfig]);

  useEffect(() => {
    const handleVisibility = () => {
      if (document.visibilityState === 'hidden') {
        if (!biometricBusyRef.current) {
          lastBackgroundAtRef.current = Date.now();
        }
        return;
      }

      if (
        document.visibilityState === 'visible' &&
        lockConfig.enabled &&
        !biometricBusyRef.current &&
        lastBackgroundAtRef.current !== null
      ) {
        const elapsed = Date.now() - lastBackgroundAtRef.current;
        lastBackgroundAtRef.current = null;
        if (
          lockConfig.timeout === 'immediate' ||
          (lockConfig.timeout === '1min' && elapsed >= 60_000)
        ) {
          setIsLocked(true);
        }
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, [lockConfig.enabled, lockConfig.timeout]);

  useEffect(() => {
    saveAppState(state);
    if (widgetHydratedRef.current) {
      void syncWidgetSummary(
        state.expenses,
        state.settings,
        state.expenseCategories,
        state.timeCategories
      );
    }
  }, [state]);

  useEffect(() => {
    let cancelled = false;

    const pullWidgetEntries = async () => {
      const { expenseCategories, timeCategories } = latestCategoriesRef.current;
      const [incomingExpenses, incomingTimeLogs] = await Promise.all([
        consumeWidgetExpenses(expenseCategories),
        consumeWidgetTimeLogs(timeCategories),
      ]);
      if (cancelled) return;
      widgetHydratedRef.current = true;

      if (incomingExpenses.length > 0 || incomingTimeLogs.length > 0) {
        setState((prev) => {
          const existingExpenseIds = new Set(prev.expenses.map((e) => e.id));
          const uniqueExpenses = incomingExpenses.filter(
            (e) => !existingExpenseIds.has(e.id)
          );

          const existingTimeIds = new Set(prev.timeLogs.map((t) => t.id));
          const uniqueTimeLogs = incomingTimeLogs.filter(
            (t) => !existingTimeIds.has(t.id)
          );

          if (uniqueExpenses.length === 0 && uniqueTimeLogs.length === 0) {
            return prev;
          }

          return {
            ...prev,
            expenses:
              uniqueExpenses.length > 0
                ? [...uniqueExpenses, ...prev.expenses]
                : prev.expenses,
            timeLogs:
              uniqueTimeLogs.length > 0
                ? [...uniqueTimeLogs, ...prev.timeLogs]
                : prev.timeLogs,
          };
        });
      } else {
        setState((prev) => {
          void syncWidgetSummary(
            prev.expenses,
            prev.settings,
            prev.expenseCategories,
            prev.timeCategories
          );
          return prev;
        });
      }
    };

    void pullWidgetEntries();

    const onVisible = () => {
      if (document.visibilityState === 'visible') {
        void pullWidgetEntries();
      }
    };
    const onFocus = () => {
      void pullWidgetEntries();
    };

    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('focus', onFocus);
    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('focus', onFocus);
    };
  }, []);

  const handleSaveExpense = (
    expenseData: Omit<Expense, 'id' | 'createdAt'>,
    existingId?: string
  ) => {
    setState((prev) => {
      if (existingId) {
        return {
          ...prev,
          expenses: prev.expenses.map((e) =>
            e.id === existingId ? { ...e, ...expenseData } : e
          ),
        };
      }
      const nextExpense: Expense = {
        ...expenseData,
        id: `exp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        createdAt: Date.now(),
      };
      return {
        ...prev,
        expenses: [nextExpense, ...prev.expenses],
      };
    });
    setSelectedDate(expenseData.date);
  };

  const handleDeleteExpense = (id: string) => {
    setState((prev) => ({
      ...prev,
      expenses: prev.expenses.filter((e) => e.id !== id),
    }));
  };

  const handleCreateSession = (data: {
    name: string;
    description: string;
    targetAmount: number;
    endDate: string | null;
    kind: SavingSessionKind;
    initialDeposit: number;
  }) => {
    const today = toLocalDateString();
    const entries =
      data.initialDeposit > 0
        ? [
            {
              id: `se-${Date.now()}`,
              amount: data.initialDeposit,
              note: 'Starting deposit',
              date: today,
              createdAt: Date.now(),
            },
          ]
        : [];
    const status: SavingSessionStatus =
      data.initialDeposit >= data.targetAmount ? 'completed' : 'active';

    const nextSession: SavingSession = {
      id: `sav-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: data.name,
      description: data.description,
      targetAmount: data.targetAmount,
      startDate: today,
      endDate: data.endDate,
      status,
      kind: data.kind,
      entries,
    };

    setState((prev) => ({
      ...prev,
      savingSessions: [nextSession, ...prev.savingSessions],
    }));
  };

  const handleAddSessionEntry = (
    sessionId: string,
    amount: number,
    note: string,
    date: string
  ) => {
    setState((prev) => ({
      ...prev,
      savingSessions: prev.savingSessions.map((session) => {
        if (session.id !== sessionId) return session;
        const nextEntry = {
          id: `se-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          amount,
          note,
          date,
          createdAt: Date.now(),
        };
        const nextEntries = [nextEntry, ...session.entries];
        const nextTotal = getSessionTotal(nextEntries);
        const nextStatus: SavingSessionStatus =
          session.status === 'active' && nextTotal >= session.targetAmount
            ? 'completed'
            : session.status;
        return {
          ...session,
          status: nextStatus,
          entries: nextEntries,
        };
      }),
    }));
  };

  const handleToggleSessionStatus = (
    sessionId: string,
    nextStatus: SavingSessionStatus
  ) => {
    setState((prev) => ({
      ...prev,
      savingSessions: prev.savingSessions.map((s) =>
        s.id === sessionId ? { ...s, status: nextStatus } : s
      ),
    }));
  };

  const handleDeleteSession = (sessionId: string) => {
    setState((prev) => ({
      ...prev,
      savingSessions: prev.savingSessions.filter((s) => s.id !== sessionId),
    }));
  };

  const handleDeleteSessionEntry = (sessionId: string, entryId: string) => {
    setState((prev) => ({
      ...prev,
      savingSessions: prev.savingSessions.map((s) =>
        s.id === sessionId
          ? { ...s, entries: s.entries.filter((entry) => entry.id !== entryId) }
          : s
      ),
    }));
  };

  const handleSaveSettings = (nextSettings: AppSettings) => {
    setState((prev) => ({ ...prev, settings: nextSettings }));
  };

  const handleResetSample = () => {
    setState(createSeedState());
    setSelectedDate(toLocalDateString());
  };

  const handleClearAll = () => {
    setState((prev) => ({
      ...prev,
      expenses: [],
      savingSessions: [],
      loans: [],
      timeLogs: [],
      dayTypeOverrides: {},
    }));
  };

  const handleSaveTimeLog = (
    data: {
      title: string;
      category: TimeCategory;
      minutes: number;
      date: string;
      startTime: string;
      note: string;
    },
    existingId?: string
  ) => {
    setState((prev) => {
      if (existingId) {
        return {
          ...prev,
          timeLogs: prev.timeLogs.map((log) =>
            log.id === existingId ? { ...log, ...data } : log
          ),
        };
      }
      const nextLog: TimeLog = {
        ...data,
        id: `tl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        createdAt: Date.now(),
      };
      return {
        ...prev,
        timeLogs: [nextLog, ...prev.timeLogs],
      };
    });
    setSelectedDate(data.date);
  };

  const handleDeleteTimeLog = (id: string) => {
    setState((prev) => ({
      ...prev,
      timeLogs: prev.timeLogs.filter((log) => log.id !== id),
    }));
  };

  const handleSaveCategories = (
    kind: CategoryKind,
    nextList: CustomCategoryItem[],
    reassignMap?: Record<string, string>
  ) => {
    setState((prev) => {
      if (kind === 'expense') {
        const nextExpenses =
          reassignMap && Object.keys(reassignMap).length > 0
            ? prev.expenses.map((e) =>
                reassignMap[e.category]
                  ? { ...e, category: reassignMap[e.category] }
                  : e
              )
            : prev.expenses;
        return {
          ...prev,
          expenseCategories: nextList,
          expenses: nextExpenses,
        };
      }
      const nextTimeLogs =
        reassignMap && Object.keys(reassignMap).length > 0
          ? prev.timeLogs.map((log) =>
              reassignMap[log.category]
                ? { ...log, category: reassignMap[log.category] }
                : log
            )
          : prev.timeLogs;
      return {
        ...prev,
        timeCategories: nextList,
        timeLogs: nextTimeLogs,
      };
    });
  };

  const handleSetDayKind = (date: string, kind: DayKind) => {
    const defaultKind = getDefaultDayKind(date);
    setState((prev) => {
      const nextOverrides = { ...prev.dayTypeOverrides };
      if (kind === defaultKind) {
        delete nextOverrides[date];
      } else {
        nextOverrides[date] = kind;
      }
      return {
        ...prev,
        dayTypeOverrides: nextOverrides,
      };
    });
  };

  const handleSaveLoan = (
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
  ) => {
    setState((prev) => {
      if (existingId) {
        return {
          ...prev,
          loans: prev.loans.map((loan) =>
            loan.id === existingId ? { ...loan, ...data } : loan
          ),
        };
      }
      const nextLoan: LoanRecord = {
        ...data,
        id: `loan-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        repayments: [],
        createdAt: Date.now(),
      };
      return {
        ...prev,
        loans: [nextLoan, ...prev.loans],
      };
    });
  };

  const handleDeleteLoan = (loanId: string) => {
    setState((prev) => ({
      ...prev,
      loans: prev.loans.filter((loan) => loan.id !== loanId),
    }));
  };

  const handleAddRepayment = (
    loanId: string,
    amount: number,
    note: string,
    date: string
  ) => {
    setState((prev) => ({
      ...prev,
      loans: prev.loans.map((loan) => {
        if (loan.id !== loanId) return loan;
        return {
          ...loan,
          repayments: [
            {
              id: `lr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              amount,
              note,
              date,
              createdAt: Date.now(),
            },
            ...loan.repayments,
          ],
        };
      }),
    }));
  };

  const handleSettleFullLoan = (loanId: string) => {
    const today = toLocalDateString();
    setState((prev) => ({
      ...prev,
      loans: prev.loans.map((loan) => {
        if (loan.id !== loanId) return loan;
        const remaining = getLoanRemaining(loan);
        if (remaining <= 0) return loan;
        return {
          ...loan,
          repayments: [
            {
              id: `lr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              amount: remaining,
              note: 'Settled in full',
              date: today,
              createdAt: Date.now(),
            },
            ...loan.repayments,
          ],
        };
      }),
    }));
  };

  const handleDeleteRepayment = (loanId: string, repaymentId: string) => {
    setState((prev) => ({
      ...prev,
      loans: prev.loans.map((loan) =>
        loan.id === loanId
          ? {
              ...loan,
              repayments: loan.repayments.filter((rep) => rep.id !== repaymentId),
            }
          : loan
      ),
    }));
  };

  const openAddExpense = () => {
    setEditingExpense(null);
    setExpenseSheetOpen(true);
  };

  const openNewLoan = () => {
    setEditingLoan(null);
    setLoanSheetOpen(true);
  };

  const openEditLoan = (loan: LoanRecord) => {
    setEditingLoan(loan);
    setLoanSheetOpen(true);
  };

  const handleStartTour = () => {
    setActiveTab('daily');
    setShowTourPrompt(false);
    setTourOpen(true);
  };

  const handleDismissTourPrompt = () => {
    markTourCompleted();
    setShowTourPrompt(false);
  };

  const openAddTimeLog = () => {
    setEditingTimeLog(null);
    setTimeSheetOpen(true);
  };

  const openEditTimeLog = (log: TimeLog) => {
    setEditingTimeLog(log);
    setTimeSheetOpen(true);
  };

  const openEditExpense = (expense: Expense) => {
    setEditingExpense(expense);
    setExpenseSheetOpen(true);
  };

  const repaymentLoan =
    repaymentLoanId ? state.loans.find((l) => l.id === repaymentLoanId) || null : null;

  const sectionTitle =
    activeTab === 'daily'
      ? 'Daily Expenses'
      : activeTab === 'report'
      ? 'Overall Report'
      : activeTab === 'savings'
      ? 'Saving Sessions'
      : activeTab === 'loans'
      ? 'Gratuitous loan'
      : 'Time Management';

  const sectionSubtitle =
    activeTab === 'daily'
      ? 'Track daily spending against your personal pace'
      : activeTab === 'report'
      ? 'Category distribution, daily trends, and saving balance'
      : activeTab === 'savings'
      ? 'Focused sprints, challenges, and goal jars'
      : activeTab === 'loans'
      ? 'Interest-free records of money lent to or borrowed from others'
      : 'Capture daily hours and analyze weekday, weekend, and holiday routines';

  const primaryAddConfig =
    activeTab === 'time'
      ? {
          label: 'Log time',
          ariaLabel: 'Log daily time',
          onClick: openAddTimeLog,
        }
      : activeTab === 'loans'
      ? {
          label: 'Record loan',
          ariaLabel: 'Record lend or borrow',
          onClick: openNewLoan,
        }
      : activeTab === 'savings'
      ? {
          label: 'New goal',
          ariaLabel: 'New saving session',
          onClick: () => setNewSessionOpen(true),
        }
      : {
          label: 'Add expense',
          ariaLabel: 'Add daily expense',
          onClick: openAddExpense,
        };

  return (
    <div className="h-dvh overflow-hidden md:h-auto md:min-h-dvh md:overflow-visible flex flex-col w-full max-w-full bg-[#F6F7F9] text-slate-900">
      {/* App Header (pinned in mobile shell, sticky on desktop) */}
      <header className="shrink-0 bg-white border-b border-slate-200/80 md:sticky md:top-0 z-30 w-full">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4 md:gap-8">
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              setActiveTab('daily');
            }}
            className="inline-flex items-center gap-2.5 text-base sm:text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            <span className="w-8 h-8 rounded-xl overflow-hidden bg-[#0C3B2E] flex items-center justify-center shadow-xs shrink-0">
              {!iconError ? (
                <img
                  src="/src/assets/images/hisab_kitab_icon_1796556560625.jpg"
                  alt="Hisab Kitab icon"
                  referrerPolicy="no-referrer"
                  onError={() => setIconError(true)}
                  className="w-full h-full object-cover scale-[1.82]"
                />
              ) : (
                <BookOpenText className="w-4 h-4 text-[#E2C07D]" aria-hidden="true" />
              )}
            </span>
            <span>Hisab Kitab</span>
          </a>

          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-5 lg:gap-7 text-sm font-medium"
          >
            {NAV_ITEMS.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`py-4 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'border-teal-700 text-slate-900 font-semibold'
                      : 'border-transparent text-slate-500 hover:text-slate-900'
                  }`}
                >
                  {item.desktopLabel}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={handleStartTour}
              aria-label="App walkthrough"
              title="App walkthrough"
              className="min-h-[44px] min-w-[44px] rounded-xl text-slate-500 hover:text-slate-900 hover:bg-slate-100 inline-flex items-center justify-center transition-colors shrink-0"
            >
              <HelpCircle className="w-4 h-4" />
            </button>

            <button
              type="button"
              data-tour="add-expense"
              onClick={primaryAddConfig.onClick}
              aria-label={primaryAddConfig.ariaLabel}
              title={primaryAddConfig.label}
              className="hidden md:inline-flex w-10 h-10 rounded-full bg-teal-700 text-white hover:bg-teal-800 active:scale-[0.96] transition-all items-center justify-center shrink-0"
            >
              <Plus className="w-5 h-5 stroke-[2.25]" />
            </button>

            <button
              type="button"
              data-tour="settings-trigger"
              onClick={() => setSettingsOpen(true)}
              aria-label="Budgets and preferences"
              className="md:hidden min-h-[44px] px-2.5 rounded-xl text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <SlidersHorizontal className="w-4 h-4" />
              <span>Budgets</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Scrollable Content */}
      <main
        id="top"
        className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden overscroll-y-contain md:overflow-visible max-w-5xl w-full mx-auto px-3.5 sm:px-6 pt-3.5 md:pt-5 pb-24 md:pb-12"
      >
        {/* View Subheader */}
        <div className="flex items-center md:items-end justify-between gap-3 mb-3.5 md:mb-5">
          <div className="min-w-0">
            <h1 className="text-lg sm:text-2xl font-bold tracking-tight text-slate-900 truncate">
              {sectionTitle}
            </h1>
            <p className="hidden md:block text-xs sm:text-sm text-slate-500 mt-0.5">
              {sectionSubtitle}
            </p>
          </div>

          <button
            type="button"
            data-tour="settings-trigger"
            onClick={() => setSettingsOpen(true)}
            className="hidden md:inline-flex min-h-[42px] px-3.5 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 items-center gap-2 whitespace-nowrap shrink-0 transition-colors"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Budgets & currency</span>
          </button>
        </div>

        {activeTab === 'daily' && (
          <DailyView
            expenses={state.expenses}
            expenseCategories={state.expenseCategories}
            settings={state.settings}
            selectedDate={selectedDate}
            showTourPrompt={showTourPrompt && !isLocked}
            onStartTour={handleStartTour}
            onDismissTourPrompt={handleDismissTourPrompt}
            onSelectDate={setSelectedDate}
            onOpenAdd={openAddExpense}
            onEditExpense={openEditExpense}
          />
        )}

        {activeTab === 'report' && (
          <ReportView
            expenses={state.expenses}
            expenseCategories={state.expenseCategories}
            savingSessions={state.savingSessions}
            settings={state.settings}
            onSelectDateFromReport={(date) => {
              setSelectedDate(date);
              setActiveTab('daily');
            }}
          />
        )}

        {activeTab === 'savings' && (
          <SavingsView
            sessions={state.savingSessions}
            settings={state.settings}
            onOpenNewSession={() => setNewSessionOpen(true)}
            onOpenEntry={(session, mode) => setEntryModalState({ session, mode })}
            onToggleStatus={handleToggleSessionStatus}
            onDeleteSession={handleDeleteSession}
            onDeleteEntry={handleDeleteSessionEntry}
          />
        )}

        {activeTab === 'loans' && (
          <LoansView
            loans={state.loans}
            settings={state.settings}
            onOpenNewLoan={openNewLoan}
            onEditLoan={openEditLoan}
            onOpenRepayment={(loan) => setRepaymentLoanId(loan.id)}
            onSettleFull={handleSettleFullLoan}
            onDeleteLoan={handleDeleteLoan}
            onDeleteRepayment={handleDeleteRepayment}
          />
        )}

        {activeTab === 'time' && (
          <TimeView
            timeLogs={state.timeLogs}
            timeCategories={state.timeCategories}
            dayTypeOverrides={state.dayTypeOverrides}
            selectedDate={selectedDate}
            onSelectDate={setSelectedDate}
            onSetDayKind={handleSetDayKind}
            onOpenAdd={openAddTimeLog}
            onEditLog={openEditTimeLog}
          />
        )}
      </main>

      {/* Floating Common Add Button on Mobile (fixed-size round + button) */}
      <button
        type="button"
        data-tour="add-expense"
        onClick={primaryAddConfig.onClick}
        aria-label={primaryAddConfig.ariaLabel}
        title={primaryAddConfig.label}
        className="md:hidden fixed right-4 bottom-[calc(4.75rem+env(safe-area-inset-bottom,0px))] z-30 w-14 h-14 rounded-full bg-teal-700 text-white shadow-lg shadow-teal-900/25 hover:bg-teal-800 active:scale-[0.96] transition-all inline-flex items-center justify-center"
      >
        <Plus className="w-6 h-6 stroke-[2.5]" />
      </button>

      {/* Mobile Bottom Navigation Bar (5 equal-width tabs, 2-line wrap for long labels) */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden shrink-0 w-full max-w-full z-40 bg-white border-t border-slate-200/90 pb-safe"
      >
        <div className="grid grid-cols-5 items-stretch min-h-[60px] px-1 gap-0.5 w-full">
          {NAV_ITEMS.map((item) => {
            const Icon = NAV_ICON_MAP[item.id];
            const isActive = activeTab === item.id;
            const isLongLabel = item.label.length > 10;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`w-full min-w-0 min-h-[48px] px-1 pt-2 pb-1 flex flex-col items-center justify-start rounded-xl transition-colors ${
                  isActive ? 'text-teal-700' : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                <Icon className="w-5 h-5 shrink-0" />
                <span
                  className={`mt-1 text-center font-medium tracking-tight max-w-full whitespace-normal break-words line-clamp-2 ${
                    isLongLabel
                      ? 'text-[9px] leading-[1.1]'
                      : 'text-[10px] leading-[1.15]'
                  }`}
                >
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Modals / Bottom Sheets */}
      <ExpenseSheet
        open={expenseSheetOpen}
        initialDate={selectedDate}
        editingExpense={editingExpense}
        currencySymbol={state.settings.currencySymbol}
        expenseCategories={state.expenseCategories}
        onClose={() => setExpenseSheetOpen(false)}
        onOpenCustomizeCategories={() =>
          setCategoryManagerState({ open: true, kind: 'expense' })
        }
        onSave={handleSaveExpense}
        onDelete={handleDeleteExpense}
      />

      <NewSessionSheet
        open={newSessionOpen}
        currencySymbol={state.settings.currencySymbol}
        onClose={() => setNewSessionOpen(false)}
        onCreate={handleCreateSession}
      />

      <SessionEntrySheet
        session={entryModalState.session}
        mode={entryModalState.mode}
        currencySymbol={state.settings.currencySymbol}
        onClose={() => setEntryModalState({ session: null, mode: 'deposit' })}
        onSubmit={handleAddSessionEntry}
      />

      <LoanSheet
        open={loanSheetOpen}
        editingLoan={editingLoan}
        currencySymbol={state.settings.currencySymbol}
        onClose={() => setLoanSheetOpen(false)}
        onSave={handleSaveLoan}
        onDelete={handleDeleteLoan}
      />

      <LoanRepaymentSheet
        loan={repaymentLoan}
        currencySymbol={state.settings.currencySymbol}
        onClose={() => setRepaymentLoanId(null)}
        onSubmit={handleAddRepayment}
      />

      <TimeSheet
        open={timeSheetOpen}
        initialDate={selectedDate}
        editingLog={editingTimeLog}
        timeCategories={state.timeCategories}
        onClose={() => setTimeSheetOpen(false)}
        onOpenCustomizeCategories={() =>
          setCategoryManagerState({ open: true, kind: 'time' })
        }
        onSave={handleSaveTimeLog}
        onDelete={handleDeleteTimeLog}
      />

      <SettingsSheet
        open={settingsOpen}
        settings={state.settings}
        activeExpenseCategoriesCount={
          state.expenseCategories.filter((c) => !c.hidden).length
        }
        activeTimeCategoriesCount={
          state.timeCategories.filter((c) => !c.hidden).length
        }
        lockConfig={lockConfig}
        biometricAvailable={biometricAvailable}
        onClose={() => setSettingsOpen(false)}
        onSave={handleSaveSettings}
        onOpenCategories={() =>
          setCategoryManagerState({
            open: true,
            kind: activeTab === 'time' ? 'time' : 'expense',
          })
        }
        onUpdateLockConfig={(next) => {
          setLockConfig(next);
          if (!next.enabled) setIsLocked(false);
        }}
        onLockNow={() => {
          if (lockConfig.enabled) setIsLocked(true);
        }}
        onStartTour={handleStartTour}
        onExportBackup={() => exportFullBackup(state)}
        onRestoreBackup={(restored) => {
          setState(restored);
          setSelectedDate(toLocalDateString());
        }}
        onResetSample={handleResetSample}
        onClearAll={handleClearAll}
      />

      <CategoryManagerSheet
        open={categoryManagerState.open}
        initialKind={categoryManagerState.kind}
        expenseCategories={state.expenseCategories}
        timeCategories={state.timeCategories}
        expenseUsageCount={state.expenses.reduce<Record<string, number>>((acc, e) => {
          acc[e.category] = (acc[e.category] || 0) + 1;
          return acc;
        }, {})}
        timeUsageCount={state.timeLogs.reduce<Record<string, number>>((acc, log) => {
          acc[log.category] = (acc[log.category] || 0) + 1;
          return acc;
        }, {})}
        onClose={() => setCategoryManagerState((prev) => ({ ...prev, open: false }))}
        onSaveCategories={handleSaveCategories}
      />

      {!isLocked && (
        <WalkMeTour
          open={tourOpen}
          activeTab={activeTab}
          onSwitchTab={setActiveTab}
          onClose={() => {
            markTourCompleted();
            setShowTourPrompt(false);
            setTourOpen(false);
          }}
        />
      )}

      {isLocked && lockConfig.enabled && (
        <LockScreen
          pinHash={lockConfig.pinHash}
          biometricEnabled={lockConfig.biometricEnabled}
          biometricAvailable={biometricAvailable}
          onUnlock={() => setIsLocked(false)}
          onPromptBiometric={async () => {
            biometricBusyRef.current = true;
            try {
              const res = await promptBiometricAuth(false);
              return res.success;
            } finally {
              biometricBusyRef.current = false;
            }
          }}
        />
      )}
    </div>
  );
}
