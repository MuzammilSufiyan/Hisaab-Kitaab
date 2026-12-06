import { useCallback, useEffect, useRef, useState } from 'react';
import { Delete, Fingerprint, Lock, BookOpenText } from 'lucide-react';
import { verifyPin } from '../utils/appLock';

interface LockScreenProps {
  pinHash: string | null;
  biometricEnabled: boolean;
  biometricAvailable: boolean;
  onUnlock: () => void;
  onPromptBiometric: () => Promise<boolean>;
}

const KEYPAD_DIGITS = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];

export function LockScreen({
  pinHash,
  biometricEnabled,
  biometricAvailable,
  onUnlock,
  onPromptBiometric,
}: LockScreenProps) {
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [failedAttempts, setFailedAttempts] = useState(0);
  const [cooldownSec, setCooldownSec] = useState(0);
  const [isVerifying, setIsVerifying] = useState(false);
  const [iconError, setIconError] = useState(false);
  const autoPromptedRef = useRef(false);

  const canUseBiometric = biometricEnabled && biometricAvailable;

  const triggerBiometric = useCallback(async () => {
    if (!canUseBiometric) return;
    setError('');
    const ok = await onPromptBiometric();
    if (ok) {
      onUnlock();
    }
  }, [canUseBiometric, onPromptBiometric, onUnlock]);

  useEffect(() => {
    if (canUseBiometric && !autoPromptedRef.current) {
      autoPromptedRef.current = true;
      const timer = window.setTimeout(() => {
        void triggerBiometric();
      }, 180);
      return () => window.clearTimeout(timer);
    }
  }, [canUseBiometric, triggerBiometric]);

  useEffect(() => {
    if (cooldownSec <= 0) return;
    const timer = window.setInterval(() => {
      setCooldownSec((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldownSec]);

  const handleDigit = useCallback(
    async (digit: string) => {
      if (isVerifying || cooldownSec > 0) return;
      if (pin.length >= 4) return;

      const nextPin = pin + digit;
      setPin(nextPin);
      setError('');

      if (nextPin.length === 4) {
        setIsVerifying(true);
        const valid = await verifyPin(nextPin, pinHash);
        setIsVerifying(false);

        if (valid) {
          setPin('');
          setFailedAttempts(0);
          onUnlock();
        } else {
          const nextFails = failedAttempts + 1;
          setFailedAttempts(nextFails);
          setPin('');
          if (nextFails >= 5) {
            setCooldownSec(15);
            setError('Too many attempts. Wait 15 seconds or use fingerprint.');
          } else {
            setError('Incorrect PIN. Try again.');
          }
        }
      }
    },
    [cooldownSec, failedAttempts, isVerifying, onUnlock, pin, pinHash]
  );

  const handleBackspace = useCallback(() => {
    if (isVerifying || cooldownSec > 0) return;
    setPin((prev) => prev.slice(0, -1));
    setError('');
  }, [cooldownSec, isVerifying]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key >= '0' && e.key <= '9') {
        e.preventDefault();
        void handleDigit(e.key);
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        handleBackspace();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleBackspace, handleDigit]);

  return (
    <div
      className="fixed inset-0 z-[100] bg-[#F6F7F9] text-slate-900 flex flex-col items-center justify-between px-6 py-8 sm:py-12 select-none"
      role="dialog"
      aria-modal="true"
      aria-label="Unlock Hisab Kitab"
    >
      {/* Brand + Lock Header */}
      <div className="flex flex-col items-center text-center mt-4 sm:mt-8">
        <div className="w-14 h-14 rounded-2xl overflow-hidden bg-[#0C3B2E] flex items-center justify-center shadow-sm">
          {!iconError ? (
            <img
              src="/src/assets/images/hisab_kitab_icon_1796556560625.jpg"
              alt="Hisab Kitab icon"
              referrerPolicy="no-referrer"
              onError={() => setIconError(true)}
              className="w-full h-full object-cover scale-[1.82]"
            />
          ) : (
            <BookOpenText className="w-6 h-6 text-[#E2C07D]" aria-hidden="true" />
          )}
        </div>

        <h1 className="mt-4 text-xl font-bold tracking-tight text-slate-900">Hisab Kitab</h1>
        <p className="mt-1 text-xs text-slate-500 flex items-center gap-1.5">
          <Lock className="w-3.5 h-3.5 text-teal-700" aria-hidden="true" />
          <span>
            {canUseBiometric
              ? 'Unlock with fingerprint or 4-digit PIN'
              : 'Enter your 4-digit PIN to open'}
          </span>
        </p>

        {/* 4 PIN Dots */}
        <div className="mt-7 flex items-center gap-4" aria-label={`Entered ${pin.length} of 4 digits`}>
          {[0, 1, 2, 3].map((idx) => {
            const filled = idx < pin.length;
            return (
              <span
                key={idx}
                className={`w-3.5 h-3.5 rounded-full transition-all duration-150 ${
                  error
                    ? 'bg-rose-600 ring-4 ring-rose-100'
                    : filled
                    ? 'bg-teal-700 scale-110'
                    : 'bg-slate-300'
                }`}
              />
            );
          })}
        </div>

        <div className="mt-3 min-h-[20px]">
          {cooldownSec > 0 ? (
            <p className="text-xs font-medium text-rose-700 tabular-nums" role="alert">
              Locked for {cooldownSec}s due to failed attempts
            </p>
          ) : error ? (
            <p className="text-xs font-medium text-rose-700" role="alert">
              {error}
            </p>
          ) : null}
        </div>
      </div>

      {/* Tactile Numeric Keypad */}
      <div className="w-full max-w-[300px] grid grid-cols-3 gap-3 mb-2">
        {KEYPAD_DIGITS.map((digit) => (
          <button
            key={digit}
            type="button"
            disabled={cooldownSec > 0}
            onClick={() => void handleDigit(digit)}
            className="h-16 rounded-2xl bg-white border border-slate-200/80 text-xl font-semibold font-mono tabular-nums text-slate-900 hover:bg-slate-50 active:scale-95 disabled:opacity-45 transition-all shadow-2xs"
          >
            {digit}
          </button>
        ))}

        {/* Bottom-left: Fingerprint if enabled/available, else spacer */}
        <div className="flex items-center justify-center">
          {canUseBiometric ? (
            <button
              type="button"
              onClick={() => void triggerBiometric()}
              aria-label="Unlock with fingerprint"
              className="w-full h-16 rounded-2xl bg-teal-50 border border-teal-200/80 text-teal-800 hover:bg-teal-100 active:scale-95 transition-all flex items-center justify-center"
            >
              <Fingerprint className="w-6 h-6" />
            </button>
          ) : (
            <div aria-hidden="true" className="h-16" />
          )}
        </div>

        {/* Bottom-center: 0 */}
        <button
          type="button"
          disabled={cooldownSec > 0}
          onClick={() => void handleDigit('0')}
          className="h-16 rounded-2xl bg-white border border-slate-200/80 text-xl font-semibold font-mono tabular-nums text-slate-900 hover:bg-slate-50 active:scale-95 disabled:opacity-45 transition-all shadow-2xs"
        >
          0
        </button>

        {/* Bottom-right: Backspace */}
        <button
          type="button"
          onClick={handleBackspace}
          disabled={pin.length === 0 || cooldownSec > 0}
          aria-label="Delete last digit"
          className="h-16 rounded-2xl bg-white border border-slate-200/80 text-slate-600 hover:text-slate-900 hover:bg-slate-50 active:scale-95 disabled:opacity-35 transition-all flex items-center justify-center shadow-2xs"
        >
          <Delete className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
}
