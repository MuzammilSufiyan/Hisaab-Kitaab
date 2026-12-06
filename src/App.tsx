import { useEffect, useRef, useState } from 'react';
import {
  CalendarDays,
  BarChart3,
  Vault,
  Plus,
  SlidersHorizontal,
  BookOpenText,
} from 'lucide-react';
import {
  ActiveTab,
  AppSettings,
  AppState,
  Expense,
  SavingSession,
  SavingSessionKind,
  SavingSessionStatus,
} from './types/finance';
import { getSessionTotal, toLocalDateString } from './utils/format';
import { createSeedState, loadAppState, saveAppState } from './utils/storage';
import { consumeWidgetExpenses, syncWidgetSummary } from './utils/widgetBridge';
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
import { ExpenseSheet } from './components/ExpenseSheet';
import { NewSessionSheet, SessionEntrySheet } from './components/SavingSessionSheet';
import { SettingsSheet } from './components/SettingsSheet';
import { LockScreen } from './components/LockScreen';

const NAV_ITEMS: { id: ActiveTab; label: string; desktopLabel: string }[] = [
  { id: 'daily', label: 'Daily', desktopLabel: 'Daily' },
  { id: 'report', label: 'Report', desktopLabel: 'Overall Report' },
  { id: 'savings', label: 'Savings', desktopLabel: 'Saving Sessions' },
];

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
  const [lockConfig, setLockConfig] = useState<AppLockConfig>(() => loadAppLockConfig());
  const [isLocked, setIsLocked] = useState<boolean>(() => loadAppLockConfig().enabled);
  const [biometricAvailable, setBiometricAvailable] = useState(false);
  const widgetHydratedRef = useRef(false);
  const lastBackgroundAtRef = useRef<number | null>(null);
  const biometricBusyRef = useRef(false);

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
      void syncWidgetSummary(state.expenses, state.settings);
    }
  }, [state]);

  useEffect(() => {
    let cancelled = false;

    const pullWidgetExpenses = async () => {
      const incoming = await consumeWidgetExpenses();
      if (cancelled) return;
      widgetHydratedRef.current = true;
      if (incoming.length > 0) {
        setState((prev) => {
          const existingIds = new Set(prev.expenses.map((e) => e.id));
          const uniqueIncoming = incoming.filter((e) => !existingIds.has(e.id));
          if (uniqueIncoming.length === 0) return prev;
          return {
            ...prev,
            expenses: [...uniqueIncoming, ...prev.expenses],
          };
        });
      } else {
        setState((prev) => {
          void syncWidgetSummary(prev.expenses, prev.settings);
          return prev;
        });
      }
    };

    void pullWidgetExpenses();

    const onVisible = () => {
      if (document.visibilityState === 'visible') {
        void pullWidgetExpenses();
      }
    };
    const onFocus = () => {
      void pullWidgetExpenses();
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
    }));
  };

  const openAddExpense = () => {
    setEditingExpense(null);
    setExpenseSheetOpen(true);
  };

  const openEditExpense = (expense: Expense) => {
    setEditingExpense(expense);
    setExpenseSheetOpen(true);
  };

  const sectionTitle =
    activeTab === 'daily'
      ? 'Daily Expenses'
      : activeTab === 'report'
      ? 'Overall Report'
      : 'Saving Sessions';

  const sectionSubtitle =
    activeTab === 'daily'
      ? 'Track daily spending against your personal pace'
      : activeTab === 'report'
      ? 'Category distribution, daily trends, and saving balance'
      : 'Focused sprints, challenges, and goal jars';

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
            className="hidden md:flex items-center gap-7 text-sm font-medium"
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

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={openAddExpense}
              className="hidden md:inline-flex min-h-[40px] px-4 rounded-xl bg-teal-700 text-white text-xs font-semibold hover:bg-teal-800 active:scale-[0.98] transition-all items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Add expense</span>
            </button>

            <button
              type="button"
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
        className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden overscroll-y-contain md:overflow-visible max-w-5xl w-full mx-auto px-3.5 sm:px-6 pt-3.5 md:pt-5 pb-5 md:pb-12"
      >
        {/* View Subheader */}
        <div className="flex items-center md:items-end justify-between gap-4 mb-3.5 md:mb-5">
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
            settings={state.settings}
            selectedDate={selectedDate}
            onSelectDate={setSelectedDate}
            onOpenAdd={openAddExpense}
            onEditExpense={openEditExpense}
          />
        )}

        {activeTab === 'report' && (
          <ReportView
            expenses={state.expenses}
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
      </main>

      {/* Mobile Bottom Navigation Bar (flex-anchored inside viewport, zero horizontal overflow) */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden shrink-0 w-full max-w-full z-40 bg-white border-t border-slate-200/90 pb-safe"
      >
        <div className="grid grid-cols-4 items-center h-[60px] px-2 gap-1 w-full">
          <button
            type="button"
            onClick={() => setActiveTab('daily')}
            className={`min-w-0 min-h-[46px] flex flex-col items-center justify-center rounded-xl transition-colors ${
              activeTab === 'daily' ? 'text-teal-700' : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            <CalendarDays className="w-5 h-5 shrink-0" />
            <span className="text-[11px] font-medium tracking-tight mt-0.5 truncate max-w-full">
              Daily
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('report')}
            className={`min-w-0 min-h-[46px] flex flex-col items-center justify-center rounded-xl transition-colors ${
              activeTab === 'report' ? 'text-teal-700' : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            <BarChart3 className="w-5 h-5 shrink-0" />
            <span className="text-[11px] font-medium tracking-tight mt-0.5 truncate max-w-full">
              Report
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('savings')}
            className={`min-w-0 min-h-[46px] flex flex-col items-center justify-center rounded-xl transition-colors ${
              activeTab === 'savings' ? 'text-teal-700' : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            <Vault className="w-5 h-5 shrink-0" />
            <span className="text-[11px] font-medium tracking-tight mt-0.5 truncate max-w-full">
              Savings
            </span>
          </button>

          <div className="min-w-0 flex items-center justify-center pl-0.5">
            <button
              type="button"
              onClick={
                activeTab === 'savings'
                  ? () => setNewSessionOpen(true)
                  : openAddExpense
              }
              aria-label={activeTab === 'savings' ? 'New saving session' : 'Add daily expense'}
              className="w-full min-h-[42px] px-2 rounded-xl bg-teal-700 text-white text-xs font-semibold flex items-center justify-center gap-1 active:scale-[0.97] transition-transform shadow-sm shadow-teal-900/15 whitespace-nowrap overflow-hidden"
            >
              <Plus className="w-4 h-4 shrink-0" />
              <span className="truncate">{activeTab === 'savings' ? 'Session' : 'Add'}</span>
            </button>
          </div>
        </div>
      </nav>

      {/* Modals / Bottom Sheets */}
      <ExpenseSheet
        open={expenseSheetOpen}
        initialDate={selectedDate}
        editingExpense={editingExpense}
        currencySymbol={state.settings.currencySymbol}
        onClose={() => setExpenseSheetOpen(false)}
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

      <SettingsSheet
        open={settingsOpen}
        settings={state.settings}
        lockConfig={lockConfig}
        biometricAvailable={biometricAvailable}
        onClose={() => setSettingsOpen(false)}
        onSave={handleSaveSettings}
        onUpdateLockConfig={(next) => {
          setLockConfig(next);
          if (!next.enabled) setIsLocked(false);
        }}
        onLockNow={() => {
          if (lockConfig.enabled) setIsLocked(true);
        }}
        onResetSample={handleResetSample}
        onClearAll={handleClearAll}
      />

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
