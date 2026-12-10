import React, { useEffect, useRef, useState } from 'react';
import {
  X,
  Check,
  RotateCcw,
  Trash2,
  Lock,
  Fingerprint,
  ShieldCheck,
  Compass,
  Download,
  Upload,
  Tags,
  ChevronRight,
} from 'lucide-react';
import { AppSettings, AppState } from '../types/finance';
import {
  AppLockConfig,
  LockTimeout,
  hashPin,
  verifyPin,
} from '../utils/appLock';
import { parseBackupJson } from '../utils/storage';

interface SettingsSheetProps {
  open: boolean;
  settings: AppSettings;
  activeExpenseCategoriesCount: number;
  activeTimeCategoriesCount: number;
  lockConfig: AppLockConfig;
  biometricAvailable: boolean;
  onClose: () => void;
  onSave: (next: AppSettings) => void;
  onOpenCategories: () => void;
  onUpdateLockConfig: (next: AppLockConfig) => void;
  onLockNow: () => void;
  onStartTour: () => void;
  onExportBackup: () => Promise<void> | void;
  onRestoreBackup: (nextState: AppState) => void;
  onResetSample: () => void;
  onClearAll: () => void;
}

const CURRENCIES = ['$', '€', '£', '¥', '₹', 'RM'];

const LOCK_TIMINGS: { id: LockTimeout; label: string }[] = [
  { id: 'immediate', label: 'Immediate' },
  { id: '1min', label: '1 min' },
  { id: 'launch', label: 'On launch' },
];

export function SettingsSheet({
  open,
  settings,
  activeExpenseCategoriesCount,
  activeTimeCategoriesCount,
  lockConfig,
  biometricAvailable,
  onClose,
  onSave,
  onOpenCategories,
  onUpdateLockConfig,
  onLockNow,
  onStartTour,
  onExportBackup,
  onRestoreBackup,
  onResetSample,
  onClearAll,
}: SettingsSheetProps) {
  const [currencySymbol, setCurrencySymbol] = useState(settings.currencySymbol);
  const [dailyBudgetStr, setDailyBudgetStr] = useState(String(settings.dailyBudget));
  const [monthlyBudgetStr, setMonthlyBudgetStr] = useState(String(settings.monthlyBudget));
  const [confirmAction, setConfirmAction] = useState<'none' | 'reset' | 'clear'>('none');
  const [clearPin, setClearPin] = useState('');
  const [clearPinError, setClearPinError] = useState('');
  const [backupMessage, setBackupMessage] = useState('');
  const [backupError, setBackupError] = useState('');
  const [exportingBackup, setExportingBackup] = useState(false);
  const backupInputRef = useRef<HTMLInputElement | null>(null);

  // App Lock inline flows
  const [lockMode, setLockMode] = useState<'idle' | 'setup' | 'change' | 'disable'>('idle');
  const [currentPin, setCurrentPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [enableBiometricOnSetup, setEnableBiometricOnSetup] = useState(true);
  const [lockError, setLockError] = useState('');

  useEffect(() => {
    if (!open) return;
    setCurrencySymbol(settings.currencySymbol);
    setDailyBudgetStr(String(settings.dailyBudget));
    setMonthlyBudgetStr(String(settings.monthlyBudget));
    setConfirmAction('none');
    setClearPin('');
    setClearPinError('');
    setBackupMessage('');
    setBackupError('');
    setExportingBackup(false);
    setLockMode('idle');
    setCurrentPin('');
    setNewPin('');
    setConfirmPin('');
    setEnableBiometricOnSetup(biometricAvailable);
    setLockError('');
  }, [open, settings, biometricAvailable]);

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

  const resetLockForm = () => {
    setLockMode('idle');
    setCurrentPin('');
    setNewPin('');
    setConfirmPin('');
    setLockError('');
  };

  const handleSavePinSetup = async () => {
    setLockError('');
    if (lockMode === 'change') {
      const ok = await verifyPin(currentPin, lockConfig.pinHash);
      if (!ok) {
        setLockError('Current PIN is incorrect.');
        return;
      }
    }

    if (!/^\d{4}$/.test(newPin)) {
      setLockError('Enter a 4-digit numeric PIN.');
      return;
    }
    if (newPin !== confirmPin) {
      setLockError('PINs do not match.');
      return;
    }

    const pinHash = await hashPin(newPin);
    onUpdateLockConfig({
      enabled: true,
      pinHash,
      biometricEnabled:
        lockMode === 'setup'
          ? biometricAvailable && enableBiometricOnSetup
          : lockConfig.biometricEnabled,
      timeout: lockConfig.timeout,
    });
    resetLockForm();
  };

  const handleDisableLock = async () => {
    setLockError('');
    const ok = await verifyPin(currentPin, lockConfig.pinHash);
    if (!ok) {
      setLockError('Incorrect PIN.');
      return;
    }
    onUpdateLockConfig({
      enabled: false,
      pinHash: null,
      biometricEnabled: false,
      timeout: 'immediate',
    });
    resetLockForm();
  };

  const handleConfirmClearAll = async () => {
    setClearPinError('');
    if (!lockConfig.enabled || !lockConfig.pinHash) {
      setClearPinError('Set up a 4-digit App Lock PIN first to clear data.');
      return;
    }
    if (!/^\d{4}$/.test(clearPin)) {
      setClearPinError('Enter your 4-digit PIN.');
      return;
    }
    const ok = await verifyPin(clearPin, lockConfig.pinHash);
    if (!ok) {
      setClearPinError('Incorrect PIN. Data was not deleted.');
      return;
    }
    onClearAll();
    onClose();
  };

  const handleExportClick = async () => {
    setBackupMessage('');
    setBackupError('');
    setExportingBackup(true);
    try {
      await onExportBackup();
      setBackupMessage('Backup ready. Save or share the JSON file before reinstalling.');
    } catch {
      setBackupError('Unable to export backup on this device.');
    } finally {
      setExportingBackup(false);
    }
  };

  const handleRestoreFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setBackupMessage('');
    setBackupError('');
    try {
      const text = await file.text();
      const restored = parseBackupJson(text);
      if (!restored) {
        setBackupError('Invalid Hisab Kitab backup file.');
        return;
      }
      onRestoreBackup(restored);
      setBackupMessage(
        `Restored ${restored.expenses.length} expenses, ${restored.savingSessions.length} saving sessions, ${restored.loans.length} loans, and ${restored.timeLogs.length} time logs.`
      );
    } catch {
      setBackupError('Could not read the selected backup file.');
    }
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
      <div className="w-full max-w-md bg-white rounded-t-3xl md:rounded-2xl shadow-xl border border-slate-200/80 max-h-[92dvh] flex flex-col overflow-hidden">
        <div className="md:hidden pt-2.5 pb-1 flex justify-center shrink-0">
          <div className="w-10 h-1 rounded-full bg-slate-300" />
        </div>

        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-100 shrink-0">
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

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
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
            className="w-full min-h-[46px] rounded-xl bg-teal-700 text-white text-sm font-semibold hover:bg-teal-800 transition-colors flex items-center justify-center gap-2"
          >
            <Check className="w-4 h-4" />
            <span>Save budgets</span>
          </button>

          {/* Customize Categories */}
          <div className="pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenCategories();
              }}
              className="w-full min-h-[52px] px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 flex items-center justify-between gap-3 text-left transition-colors"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-teal-50 text-teal-700 flex items-center justify-center shrink-0">
                  <Tags className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <span className="block text-xs font-semibold text-slate-900">
                    Customize categories
                  </span>
                  <span className="block text-[11px] text-slate-500 tabular-nums truncate">
                    {activeExpenseCategoriesCount} expense · {activeTimeCategoriesCount} time active
                  </span>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
            </button>
          </div>

          {/* Backup & Export All Records */}
          <div className="pt-3 border-t border-slate-100 space-y-2.5">
            <div>
              <span className="block text-xs font-semibold text-slate-800">
                Backup & export all records
              </span>
              <p className="mt-0.5 text-[11px] text-slate-500">
                Includes expenses, saving sessions, gratuitous loans, time logs, categories, and settings.
              </p>
            </div>

            <input
              ref={backupInputRef}
              type="file"
              accept=".json,application/json"
              className="hidden"
              onChange={(e) => void handleRestoreFileChange(e)}
            />

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={exportingBackup}
                onClick={() => void handleExportClick()}
                className="min-h-[44px] px-3 rounded-xl border border-teal-200 bg-teal-50/70 text-xs font-semibold text-teal-800 hover:bg-teal-100/70 disabled:opacity-50 flex items-center justify-center gap-1.5 whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5 shrink-0" />
                <span>{exportingBackup ? 'Exporting…' : 'Export all records'}</span>
              </button>
              <button
                type="button"
                onClick={() => backupInputRef.current?.click()}
                className="min-h-[44px] px-3 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center justify-center gap-1.5 whitespace-nowrap"
              >
                <Upload className="w-3.5 h-3.5 shrink-0" />
                <span>Restore backup</span>
              </button>
            </div>

            {backupMessage && (
              <p className="text-xs font-medium text-teal-800 bg-teal-50 border border-teal-200/80 rounded-xl px-3 py-2">
                {backupMessage}
              </p>
            )}
            {backupError && (
              <p className="text-xs font-medium text-rose-700 bg-rose-50 border border-rose-200/80 rounded-xl px-3 py-2" role="alert">
                {backupError}
              </p>
            )}
          </div>

          {/* App Lock Section */}
          <div className="pt-3 border-t border-slate-100 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                {lockConfig.enabled ? (
                  <ShieldCheck className="w-4 h-4 text-teal-700" />
                ) : (
                  <Lock className="w-4 h-4 text-slate-500" />
                )}
                <span className="text-xs font-semibold text-slate-800">App lock</span>
              </div>
              <span
                className={`text-xs font-medium ${
                  lockConfig.enabled ? 'text-teal-700' : 'text-slate-400'
                }`}
              >
                {lockConfig.enabled
                  ? lockConfig.biometricEnabled && biometricAvailable
                    ? 'Fingerprint & PIN'
                    : 'PIN active'
                  : 'Off'}
              </span>
            </div>

            {!lockConfig.enabled && lockMode === 'idle' && (
              <button
                type="button"
                onClick={() => setLockMode('setup')}
                className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-medium text-slate-800 flex items-center justify-center gap-2 transition-colors"
              >
                <Lock className="w-3.5 h-3.5" />
                <span>Protect app with PIN{biometricAvailable ? ' or Fingerprint' : ''}</span>
              </button>
            )}

            {lockConfig.enabled && lockMode === 'idle' && (
              <div className="space-y-3 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3">
                {biometricAvailable && (
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2 text-xs text-slate-700">
                      <Fingerprint className="w-4 h-4 text-teal-700 shrink-0" />
                      <span>Use fingerprint unlock</span>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={lockConfig.biometricEnabled}
                      onClick={() =>
                        onUpdateLockConfig({
                          ...lockConfig,
                          biometricEnabled: !lockConfig.biometricEnabled,
                        })
                      }
                      className={`min-w-[48px] h-7 rounded-full p-1 transition-colors flex items-center ${
                        lockConfig.biometricEnabled
                          ? 'bg-teal-700 justify-end'
                          : 'bg-slate-300 justify-start'
                      }`}
                    >
                      <span className="w-5 h-5 rounded-full bg-white shadow-xs" />
                    </button>
                  </div>
                )}

                <div>
                  <span className="block text-[11px] font-medium text-slate-500 mb-1.5">
                    Require lock
                  </span>
                  <div className="grid grid-cols-3 gap-1 p-1 bg-slate-200/70 rounded-lg">
                    {LOCK_TIMINGS.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() =>
                          onUpdateLockConfig({ ...lockConfig, timeout: opt.id })
                        }
                        className={`min-h-[34px] rounded-md text-[11px] font-medium transition-colors ${
                          lockConfig.timeout === opt.id
                            ? 'bg-white text-slate-900 shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 pt-0.5">
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onLockNow();
                    }}
                    className="min-h-[38px] rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    Lock now
                  </button>
                  <button
                    type="button"
                    onClick={() => setLockMode('change')}
                    className="min-h-[38px] rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    Change PIN
                  </button>
                  <button
                    type="button"
                    onClick={() => setLockMode('disable')}
                    className="min-h-[38px] rounded-lg border border-rose-200 bg-rose-50/70 text-xs font-medium text-rose-700 hover:bg-rose-100"
                  >
                    Turn off
                  </button>
                </div>
              </div>
            )}

            {(lockMode === 'setup' || lockMode === 'change') && (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-3">
                <p className="text-xs font-semibold text-slate-800">
                  {lockMode === 'setup' ? 'Create a 4-digit PIN' : 'Change 4-digit PIN'}
                </p>

                {lockMode === 'change' && (
                  <input
                    type="password"
                    inputMode="numeric"
                    maxLength={4}
                    placeholder="Current 4-digit PIN"
                    value={currentPin}
                    onChange={(e) => {
                      setCurrentPin(e.target.value.replace(/\D/g, '').slice(0, 4));
                      setLockError('');
                    }}
                    className="w-full min-h-[42px] rounded-xl border border-slate-200 bg-white px-3 text-sm font-mono tracking-widest text-slate-900 focus:border-teal-700 focus:outline-none"
                  />
                )}

                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="password"
                    inputMode="numeric"
                    maxLength={4}
                    placeholder="New PIN (4 digits)"
                    value={newPin}
                    onChange={(e) => {
                      setNewPin(e.target.value.replace(/\D/g, '').slice(0, 4));
                      setLockError('');
                    }}
                    className="w-full min-h-[42px] rounded-xl border border-slate-200 bg-white px-3 text-sm font-mono tracking-widest text-slate-900 focus:border-teal-700 focus:outline-none"
                  />
                  <input
                    type="password"
                    inputMode="numeric"
                    maxLength={4}
                    placeholder="Confirm PIN"
                    value={confirmPin}
                    onChange={(e) => {
                      setConfirmPin(e.target.value.replace(/\D/g, '').slice(0, 4));
                      setLockError('');
                    }}
                    className="w-full min-h-[42px] rounded-xl border border-slate-200 bg-white px-3 text-sm font-mono tracking-widest text-slate-900 focus:border-teal-700 focus:outline-none"
                  />
                </div>

                {lockMode === 'setup' && biometricAvailable && (
                  <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={enableBiometricOnSetup}
                      onChange={(e) => setEnableBiometricOnSetup(e.target.checked)}
                      className="w-4 h-4 accent-teal-700 rounded"
                    />
                    <span>Also allow Fingerprint unlock</span>
                  </label>
                )}

                {lockError && (
                  <p className="text-xs font-medium text-rose-700" role="alert">
                    {lockError}
                  </p>
                )}

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={resetLockForm}
                    className="flex-1 min-h-[40px] rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleSavePinSetup()}
                    className="flex-1 min-h-[40px] rounded-lg bg-teal-700 text-white text-xs font-semibold hover:bg-teal-800"
                  >
                    Save PIN
                  </button>
                </div>
              </div>
            )}

            {lockMode === 'disable' && (
              <div className="rounded-xl border border-rose-200 bg-rose-50/60 p-3.5 space-y-2.5">
                <p className="text-xs font-medium text-slate-800">
                  Enter current PIN to turn off App Lock
                </p>
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={4}
                  placeholder="Current 4-digit PIN"
                  value={currentPin}
                  onChange={(e) => {
                    setCurrentPin(e.target.value.replace(/\D/g, '').slice(0, 4));
                    setLockError('');
                  }}
                  className="w-full min-h-[42px] rounded-xl border border-slate-200 bg-white px-3 text-sm font-mono tracking-widest text-slate-900 focus:border-rose-700 focus:outline-none"
                />
                {lockError && (
                  <p className="text-xs font-medium text-rose-700" role="alert">
                    {lockError}
                  </p>
                )}
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={resetLockForm}
                    className="flex-1 min-h-[40px] rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700"
                  >
                    Keep lock
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDisableLock()}
                    className="flex-1 min-h-[40px] rounded-lg bg-rose-700 text-white text-xs font-semibold hover:bg-rose-800"
                  >
                    Turn off
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* App Guide / WalkMe */}
          <div className="pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => {
                onClose();
                onStartTour();
              }}
              className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 flex items-center justify-center gap-2 transition-colors"
            >
              <Compass className="w-4 h-4 text-teal-700" />
              <span>Start guided walkthrough</span>
            </button>
          </div>

          {/* Data management */}
          <div className="pt-3 border-t border-slate-100 space-y-2.5">
            <span className="block text-xs font-medium text-slate-500">Data management</span>

            {confirmAction === 'none' ? (
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmAction('reset')}
                  className="min-h-[44px] px-3 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center justify-center gap-1.5 whitespace-nowrap"
                >
                  <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                  <span>Restore sample</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setClearPin('');
                    setClearPinError('');
                    setConfirmAction('clear');
                  }}
                  className="min-h-[44px] px-3 rounded-xl border border-rose-200 bg-rose-50/60 text-xs font-medium text-rose-700 hover:bg-rose-100 flex items-center justify-center gap-1.5 whitespace-nowrap"
                >
                  <Trash2 className="w-3.5 h-3.5 shrink-0" />
                  <span>Clear all data</span>
                </button>
              </div>
            ) : confirmAction === 'reset' ? (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-2.5">
                <p className="text-xs text-slate-700">
                  Replace current data with sample expenses, saving sessions, loan records, and time logs?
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
                      onResetSample();
                      onClose();
                    }}
                    className="flex-1 min-h-[40px] rounded-lg text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800"
                  >
                    Confirm restore
                  </button>
                </div>
              </div>
            ) : (
              <div className="rounded-xl border border-rose-200 bg-rose-50/60 p-3 space-y-2.5">
                {lockConfig.enabled && lockConfig.pinHash ? (
                  <>
                    <p className="text-xs text-slate-800 font-medium">
                      Enter your 4-digit PIN to delete all expenses, saving sessions, loans, and time logs.
                    </p>
                    <input
                      type="password"
                      inputMode="numeric"
                      maxLength={4}
                      placeholder="4-digit PIN"
                      aria-label="Enter 4-digit PIN to confirm clearing all data"
                      value={clearPin}
                      onChange={(e) => {
                        setClearPin(e.target.value.replace(/\D/g, '').slice(0, 4));
                        setClearPinError('');
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          void handleConfirmClearAll();
                        }
                      }}
                      className="w-full min-h-[42px] rounded-xl border border-slate-200 bg-white px-3 text-sm font-mono tracking-widest text-slate-900 focus:border-rose-700 focus:outline-none"
                    />
                    {clearPinError && (
                      <p className="text-xs font-medium text-rose-700" role="alert">
                        {clearPinError}
                      </p>
                    )}
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setConfirmAction('none');
                          setClearPin('');
                          setClearPinError('');
                        }}
                        className="flex-1 min-h-[40px] rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleConfirmClearAll()}
                        className="flex-1 min-h-[40px] rounded-lg text-xs font-semibold text-white bg-rose-700 hover:bg-rose-800"
                      >
                        Confirm clear
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                    <p className="text-xs text-slate-800">
                      Set up a 4-digit App Lock PIN first to confirm clearing all data on this device.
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
                          setConfirmAction('none');
                          setLockMode('setup');
                        }}
                        className="flex-1 min-h-[40px] rounded-lg text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800"
                      >
                        Set up PIN
                      </button>
                    </div>
                  </>
                )}
              </div>
            )}
          </div>

          {/* Version info */}
          <div className="pt-1 pb-safe text-center">
            <span className="text-[11px] font-medium text-slate-400">
              Hisab Kitab · v{import.meta.env.VITE_APP_VERSION || '1.0.0'}
            </span>
          </div>
        </form>
      </div>
    </div>
  );
}
