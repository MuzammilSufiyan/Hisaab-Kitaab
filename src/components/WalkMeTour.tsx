import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, X, Check, Plus } from 'lucide-react';
import { ActiveTab } from '../types/finance';

const TOUR_STORAGE_KEY = 'hisab_kitab_tour_completed_v1';

export function hasCompletedTour(): boolean {
  try {
    return localStorage.getItem(TOUR_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

export function markTourCompleted(): void {
  try {
    localStorage.setItem(TOUR_STORAGE_KEY, '1');
  } catch {
    // Ignore storage quota errors
  }
}

export interface WalkMeStep {
  id: string;
  target: string;
  tab: ActiveTab;
  title: string;
  description: string;
  preview?: 'widget-1x1';
}

export const WALKME_STEPS: WalkMeStep[] = [
  {
    id: 'daily-summary',
    target: 'daily-summary',
    tab: 'daily',
    title: 'Track your daily pace',
    description:
      'Check today’s total spend, remaining daily limit, and month-to-date progress in a single glance.',
  },
  {
    id: 'date-ribbon',
    target: 'date-ribbon',
    tab: 'daily',
    title: 'Move across days',
    description:
      'Tap any day in the 7-day strip or open the calendar picker to review or log entries on past dates.',
  },
  {
    id: 'add-expense',
    target: 'add-expense',
    tab: 'daily',
    title: 'Log expenses in seconds',
    description:
      'Tap Add anytime inside the app to enter an amount, category, payment method, and note.',
  },
  {
    id: 'widget-1x1',
    target: 'widget-1x1-none',
    tab: 'daily',
    title: '1×1 Quick Log home widget',
    description:
      'Same size as a normal app icon. Place it on your Android home screen to log either expenses or time spent in one tap without opening the full app.',
    preview: 'widget-1x1',
  },
  {
    id: 'report-trend',
    target: 'report-trend',
    tab: 'report',
    title: 'Inspect trends & export CSV',
    description:
      'Switch time ranges, tap chart bars or category rows to inspect entries, and download a CSV report.',
  },
  {
    id: 'savings-hero',
    target: 'savings-hero',
    tab: 'savings',
    title: 'Run saving sessions',
    description:
      'Create goal jars, no-impulse sprints, or habit challenges and record deposits or withdrawals as you go.',
  },
  {
    id: 'loans-hero',
    target: 'loans-hero',
    tab: 'loans',
    title: 'Track gratuitous loans',
    description:
      'Keep interest-free records of money you lend or borrow, log partial repayments, and settle balances in one tap.',
  },
  {
    id: 'time-routine',
    target: 'time-hero',
    tab: 'time',
    title: 'Analyze time & routines',
    description:
      'Log daily hours, mark holidays, and compare how your routine shifts across weekdays, weekends, and holidays.',
  },
  {
    id: 'settings-trigger',
    target: 'settings-trigger',
    tab: 'daily',
    title: 'Budgets, currency & app lock',
    description:
      'Open Budgets to change your currency, update spending caps, export backups, or lock Hisab Kitab with a 4-digit PIN and fingerprint.',
  },
];

interface TargetRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

interface WalkMeTourProps {
  open: boolean;
  activeTab: ActiveTab;
  onSwitchTab: (tab: ActiveTab) => void;
  onClose: (completed: boolean) => void;
}

function findVisibleTarget(targetName: string): HTMLElement | null {
  const candidates = document.querySelectorAll<HTMLElement>(
    `[data-tour="${targetName}"]`
  );
  for (const el of candidates) {
    const rect = el.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      return el;
    }
  }
  return null;
}

export function WalkMeTour({
  open,
  activeTab,
  onSwitchTab,
  onClose,
}: WalkMeTourProps) {
  const [stepIndex, setStepIndex] = useState(0);
  const [targetRect, setTargetRect] = useState<TargetRect | null>(null);
  const [cardHeight, setCardHeight] = useState(230);
  const cardRef = useRef<HTMLDivElement>(null);
  const [viewport, setViewport] = useState(() => ({
    width: typeof window !== 'undefined' ? window.innerWidth : 390,
    height: typeof window !== 'undefined' ? window.innerHeight : 844,
  }));

  const currentStep = WALKME_STEPS[stepIndex] || WALKME_STEPS[0];
  const isFirst = stepIndex === 0;
  const isLast = stepIndex === WALKME_STEPS.length - 1;

  useEffect(() => {
    if (open) {
      setStepIndex(0);
    }
  }, [open]);

  // Switch to the step's tab automatically when needed
  useEffect(() => {
    if (!open) return;
    if (activeTab !== currentStep.tab) {
      onSwitchTab(currentStep.tab);
    }
  }, [open, activeTab, currentStep.tab, onSwitchTab]);

  const measureTarget = useCallback(() => {
    if (!open) return;
    setViewport({ width: window.innerWidth, height: window.innerHeight });
    const el = findVisibleTarget(currentStep.target);
    if (cardRef.current) {
      setCardHeight(cardRef.current.offsetHeight);
    }
    if (!el) {
      setTargetRect(null);
      return;
    }
    const rect = el.getBoundingClientRect();
    const pad = 6;
    setTargetRect({
      top: Math.max(4, rect.top - pad),
      left: Math.max(4, rect.left - pad),
      width: Math.min(window.innerWidth - 8, rect.width + pad * 2),
      height: Math.min(window.innerHeight - 8, rect.height + pad * 2),
    });
  }, [open, currentStep.target]);

  // Scroll highlighted element smoothly into view whenever step or tab changes
  useLayoutEffect(() => {
    if (!open) return;

    const scrollAndMeasure = () => {
      const el = findVisibleTarget(currentStep.target);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' });
      }
      measureTarget();
    };

    const rafId = window.requestAnimationFrame(scrollAndMeasure);
    const t1 = window.setTimeout(measureTarget, 120);
    const t2 = window.setTimeout(measureTarget, 340);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [open, stepIndex, activeTab, currentStep.target, measureTarget]);

  useEffect(() => {
    if (!open) return;
    const onResizeOrScroll = () => measureTarget();
    window.addEventListener('resize', onResizeOrScroll);
    window.addEventListener('scroll', onResizeOrScroll, true);
    return () => {
      window.removeEventListener('resize', onResizeOrScroll);
      window.removeEventListener('scroll', onResizeOrScroll, true);
    };
  }, [open, measureTarget]);

  // Keyboard navigation
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose(false);
      } else if (e.key === 'ArrowRight') {
        if (isLast) onClose(true);
        else setStepIndex((i) => Math.min(WALKME_STEPS.length - 1, i + 1));
      } else if (e.key === 'ArrowLeft') {
        setStepIndex((i) => Math.max(0, i - 1));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, isLast, onClose]);

  if (!open) return null;

  // Compute safe coachmark card coordinates without ever clipping off screen
  const horizontalMargin = 14;
  const cardWidth = Math.min(360, viewport.width - horizontalMargin * 2);
  const measuredHeight = Math.min(cardHeight, viewport.height - 24);

  let cardTop = Math.max(12, Math.round((viewport.height - measuredHeight) / 2));
  let cardLeft = Math.round((viewport.width - cardWidth) / 2);

  if (targetRect) {
    const spaceBelow = viewport.height - (targetRect.top + targetRect.height);
    const spaceAbove = targetRect.top;

    if (spaceBelow >= measuredHeight + 16) {
      cardTop = targetRect.top + targetRect.height + 12;
    } else if (spaceAbove >= measuredHeight + 16) {
      cardTop = Math.max(12, targetRect.top - measuredHeight - 12);
    } else if (spaceBelow >= spaceAbove) {
      cardTop = Math.min(
        viewport.height - measuredHeight - 12,
        targetRect.top + targetRect.height + 10
      );
    } else {
      cardTop = 12;
    }

    const centeredLeft = targetRect.left + targetRect.width / 2 - cardWidth / 2;
    cardLeft = Math.max(
      horizontalMargin,
      Math.min(viewport.width - cardWidth - horizontalMargin, Math.round(centeredLeft))
    );
  }

  const progressPct = Math.round(((stepIndex + 1) / WALKME_STEPS.length) * 100);

  return (
    <div
      className="fixed inset-0 z-[70]"
      role="dialog"
      aria-modal="true"
      aria-label={`App walkthrough step ${stepIndex + 1} of ${WALKME_STEPS.length}`}
    >
      {/* Interactive backdrop blocker */}
      <div
        className="fixed inset-0"
        onClick={() => onClose(false)}
        aria-hidden="true"
      />

      {/* Spotlight cutout around active target */}
      {targetRect ? (
        <div
          aria-hidden="true"
          className="fixed rounded-2xl pointer-events-none transition-all duration-200 ease-out ring-2 ring-teal-500"
          style={{
            top: targetRect.top,
            left: targetRect.left,
            width: targetRect.width,
            height: targetRect.height,
            boxShadow: '0 0 0 9999px rgba(15, 23, 42, 0.62)',
          }}
        />
      ) : (
        <div
          aria-hidden="true"
          className="fixed inset-0 bg-slate-950/60 pointer-events-none"
        />
      )}

      {/* Coachmark card */}
      <div
        ref={cardRef}
        className="fixed bg-white rounded-2xl border border-slate-200 shadow-2xl p-4 sm:p-5 transition-all duration-200 ease-out z-10 overflow-y-auto"
        style={{
          top: Math.max(12, cardTop),
          left: cardLeft,
          width: cardWidth,
          maxHeight: viewport.height - 24,
        }}
      >
        {/* Top progress bar & step count */}
        <div className="flex items-center justify-between gap-3">
          <span className="text-xs font-medium text-teal-700 tabular-nums">
            Step {stepIndex + 1} of {WALKME_STEPS.length}
          </span>
          <button
            type="button"
            onClick={() => onClose(false)}
            aria-label="Close walkthrough"
            className="min-h-[36px] min-w-[36px] -mr-1.5 -mt-1 flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-800 hover:bg-slate-100 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="mt-2 h-1 w-full rounded-full bg-slate-100 overflow-hidden">
          <div
            className="h-full rounded-full bg-teal-700 transition-all duration-200"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        <h3 className="mt-3 text-base font-bold text-slate-900 tracking-tight">
          {currentStep.title}
        </h3>
        <p className="mt-1.5 text-xs sm:text-sm text-slate-600 leading-relaxed">
          {currentStep.description}
        </p>

        {currentStep.preview === 'widget-1x1' && (
          <div className="mt-3 rounded-xl border border-slate-200/90 bg-slate-50 p-3 flex items-center gap-3.5">
            <div className="shrink-0 flex flex-col items-center">
              <div
                aria-hidden="true"
                className="w-12 h-12 rounded-2xl bg-[#0C3B2E] border border-[#195947] shadow-sm flex items-center justify-center text-white"
              >
                <Plus className="w-6 h-6 stroke-[2.5]" />
              </div>
              <span className="mt-1 text-[10px] font-medium text-slate-600">Quick Log</span>
            </div>
            <ul className="space-y-1 text-[11px] text-slate-600 leading-snug">
              <li>
                <span className="font-semibold text-slate-800">1. Add once:</span> Long-press home screen → Widgets → Quick Log (1×1).
              </li>
              <li>
                <span className="font-semibold text-slate-800">2. Expense or Time:</span> Pops open a fast switcher for amount &amp; notes or additive time chunks (+5m to +4h).
              </li>
              <li>
                <span className="font-semibold text-slate-800">3. Auto-sync:</span> Entries appear in your Daily or Time log and refresh your totals automatically.
              </li>
            </ul>
          </div>
        )}

        {/* Controls */}
        <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => onClose(false)}
            className="min-h-[44px] px-2.5 rounded-xl text-xs font-medium text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors"
          >
            Skip
          </button>

          <div className="flex items-center gap-2">
            {!isFirst && (
              <button
                type="button"
                onClick={() => setStepIndex((i) => Math.max(0, i - 1))}
                className="min-h-[44px] px-3.5 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1.5 transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                if (isLast) onClose(true);
                else setStepIndex((i) => Math.min(WALKME_STEPS.length - 1, i + 1));
              }}
              className="min-h-[44px] px-4 rounded-xl bg-teal-700 text-white text-xs font-semibold hover:bg-teal-800 active:scale-[0.98] inline-flex items-center gap-1.5 transition-all"
            >
              {isLast ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>Done</span>
                </>
              ) : (
                <>
                  <span>Next</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
