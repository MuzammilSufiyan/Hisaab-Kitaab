import React, { useEffect, useState } from 'react';
import {
  X,
  Plus,
  Pencil,
  Trash2,
  Eye,
  EyeOff,
  ArrowUp,
  ArrowDown,
  RotateCcw,
  Check,
} from 'lucide-react';
import {
  CategoryColorKey,
  CategoryIconKey,
  CustomCategoryItem,
} from '../types/finance';
import {
  CATEGORY_COLOR_LIST,
  CATEGORY_COLOR_PALETTES,
  CATEGORY_ICON_OPTIONS,
  DEFAULT_EXPENSE_CATEGORIES,
  DEFAULT_TIME_CATEGORIES,
  deriveShortLabel,
} from '../utils/format';
import { RenderCategoryIcon } from './CategoryIcon';

export type CategoryKind = 'expense' | 'time';

interface CategoryManagerSheetProps {
  open: boolean;
  initialKind?: CategoryKind;
  expenseCategories: CustomCategoryItem[];
  timeCategories: CustomCategoryItem[];
  expenseUsageCount: Record<string, number>;
  timeUsageCount: Record<string, number>;
  onClose: () => void;
  onSaveCategories: (
    kind: CategoryKind,
    nextList: CustomCategoryItem[],
    reassignMap?: Record<string, string>
  ) => void;
}

export function CategoryManagerSheet({
  open,
  initialKind = 'expense',
  expenseCategories,
  timeCategories,
  expenseUsageCount,
  timeUsageCount,
  onClose,
  onSaveCategories,
}: CategoryManagerSheetProps) {
  const [kind, setKind] = useState<CategoryKind>(initialKind);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [addingNew, setAddingNew] = useState(false);

  // Shared draft state for Add or Edit
  const [draftLabel, setDraftLabel] = useState('');
  const [draftShortLabel, setDraftShortLabel] = useState('');
  const [draftIcon, setDraftIcon] = useState<CategoryIconKey>('tag');
  const [draftColor, setDraftColor] = useState<CategoryColorKey>('teal');
  const [formError, setFormError] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    if (!open) return;
    setKind(initialKind);
    setEditingId(null);
    setAddingNew(false);
    setConfirmDeleteId(null);
    setConfirmReset(false);
    setFormError('');
  }, [open, initialKind]);

  if (!open) return null;

  const currentList = kind === 'expense' ? expenseCategories : timeCategories;
  const usageMap = kind === 'expense' ? expenseUsageCount : timeUsageCount;
  const visibleCount = currentList.filter((c) => !c.hidden).length;

  const switchKind = (nextKind: CategoryKind) => {
    setKind(nextKind);
    setEditingId(null);
    setAddingNew(false);
    setConfirmDeleteId(null);
    setConfirmReset(false);
    setFormError('');
  };

  const openAddForm = () => {
    setEditingId(null);
    setConfirmDeleteId(null);
    setConfirmReset(false);
    setAddingNew(true);
    setDraftLabel('');
    setDraftShortLabel('');
    setDraftIcon(kind === 'expense' ? 'tag' : 'work');
    setDraftColor('teal');
    setFormError('');
  };

  const openEditForm = (cat: CustomCategoryItem) => {
    setAddingNew(false);
    setConfirmDeleteId(null);
    setConfirmReset(false);
    setEditingId(cat.id);
    setDraftLabel(cat.label);
    setDraftShortLabel(cat.shortLabel);
    setDraftIcon(cat.icon);
    setDraftColor(cat.color);
    setFormError('');
  };

  const cancelDraft = () => {
    setAddingNew(false);
    setEditingId(null);
    setFormError('');
  };

  const handleSaveDraft = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanLabel = draftLabel.trim().slice(0, 32);
    if (!cleanLabel) {
      setFormError('Enter a category name.');
      return;
    }

    const duplicate = currentList.some(
      (c) =>
        c.id !== editingId &&
        c.label.trim().toLowerCase() === cleanLabel.toLowerCase()
    );
    if (duplicate) {
      setFormError('A category with that name already exists.');
      return;
    }

    const cleanShort =
      draftShortLabel.trim().slice(0, 14) || deriveShortLabel(cleanLabel);

    if (addingNew) {
      const slug = cleanLabel
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')
        .slice(0, 16);
      const id = `${kind === 'expense' ? 'ecat' : 'tcat'}-${slug || 'custom'}-${Date.now().toString(36).slice(-4)}`;
      const nextItem: CustomCategoryItem = {
        id,
        label: cleanLabel,
        shortLabel: cleanShort,
        icon: draftIcon,
        color: draftColor,
        hidden: false,
        isDefault: false,
      };
      onSaveCategories(kind, [...currentList, nextItem]);
      setAddingNew(false);
      setFormError('');
      return;
    }

    if (editingId) {
      const nextList = currentList.map((item) =>
        item.id === editingId
          ? {
              ...item,
              label: cleanLabel,
              shortLabel: cleanShort,
              icon: draftIcon,
              color: draftColor,
            }
          : item
      );
      onSaveCategories(kind, nextList);
      setEditingId(null);
      setFormError('');
    }
  };

  const handleMove = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= currentList.length) return;
    const next = [...currentList];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    onSaveCategories(kind, next);
  };

  const handleToggleHidden = (cat: CustomCategoryItem) => {
    if (!cat.hidden && visibleCount <= 1) {
      setFormError('Keep at least one active category.');
      return;
    }
    setFormError('');
    const next = currentList.map((item) =>
      item.id === cat.id ? { ...item, hidden: !item.hidden } : item
    );
    onSaveCategories(kind, next);
  };

  const handleDeleteCustom = (cat: CustomCategoryItem) => {
    if (currentList.length <= 1) {
      setFormError('Keep at least one category.');
      return;
    }
    const remaining = currentList.filter((item) => item.id !== cat.id);
    if (!remaining.some((item) => !item.hidden)) {
      remaining[0] = { ...remaining[0], hidden: false };
    }
    const fallbackTarget =
      kind === 'expense'
        ? remaining.find((c) => c.id === 'other')?.id || remaining[0].id
        : remaining.find((c) => c.id === 'work')?.id || remaining[0].id;

    onSaveCategories(kind, remaining, { [cat.id]: fallbackTarget });
    setConfirmDeleteId(null);
    if (editingId === cat.id) setEditingId(null);
  };

  const handleResetDefaults = () => {
    const defaults = (
      kind === 'expense' ? DEFAULT_EXPENSE_CATEGORIES : DEFAULT_TIME_CATEGORIES
    ).map((c) => ({ ...c }));
    const defaultIds = new Set(defaults.map((d) => d.id));
    const fallbackId = kind === 'expense' ? 'other' : 'work';
    const reassignMap: Record<string, string> = {};
    for (const item of currentList) {
      if (!defaultIds.has(item.id)) {
        reassignMap[item.id] = fallbackId;
      }
    }
    onSaveCategories(kind, defaults, reassignMap);
    setConfirmReset(false);
    setEditingId(null);
    setAddingNew(false);
    setFormError('');
  };

  const previewPalette =
    CATEGORY_COLOR_PALETTES[draftColor] || CATEGORY_COLOR_PALETTES.teal;

  const renderDraftForm = (submitLabel: string) => (
    <form
      onSubmit={handleSaveDraft}
      className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-3.5"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div
            className={`w-9 h-9 rounded-xl ${previewPalette.bgTintClass} ${previewPalette.textClass} flex items-center justify-center shrink-0`}
          >
            <RenderCategoryIcon iconKey={draftIcon} className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-slate-900 truncate">
              {draftLabel.trim() || 'New category'}
            </p>
            <p className="text-[11px] text-slate-500 truncate">
              Chip: {draftShortLabel.trim() || deriveShortLabel(draftLabel || 'Category')}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={cancelDraft}
          className="text-xs font-medium text-slate-500 hover:text-slate-800 px-2 py-1 rounded-lg hover:bg-white"
        >
          Cancel
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <div>
          <label
            htmlFor="cat-label-input"
            className="block text-[11px] font-medium text-slate-500 mb-1"
          >
            Category name
          </label>
          <input
            id="cat-label-input"
            type="text"
            maxLength={32}
            autoFocus
            placeholder={kind === 'expense' ? 'e.g. Subscriptions' : 'e.g. Side Project'}
            value={draftLabel}
            onChange={(e) => {
              setDraftLabel(e.target.value);
              setFormError('');
            }}
            className="w-full min-h-[42px] rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-700 focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="cat-short-input"
            className="block text-[11px] font-medium text-slate-500 mb-1"
          >
            Short label (optional)
          </label>
          <input
            id="cat-short-input"
            type="text"
            maxLength={14}
            placeholder="Auto from name"
            value={draftShortLabel}
            onChange={(e) => {
              setDraftShortLabel(e.target.value);
              setFormError('');
            }}
            className="w-full min-h-[42px] rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-700 focus:outline-none"
          />
        </div>
      </div>

      {/* Color swatches */}
      <div>
        <span className="block text-[11px] font-medium text-slate-500 mb-1.5">
          Color
        </span>
        <div className="grid grid-cols-8 gap-1.5">
          {CATEGORY_COLOR_LIST.map((pal) => {
            const active = draftColor === pal.key;
            return (
              <button
                key={pal.key}
                type="button"
                aria-label={pal.label}
                aria-pressed={active}
                onClick={() => setDraftColor(pal.key)}
                className={`min-h-[38px] rounded-xl flex items-center justify-center border transition-all ${
                  active
                    ? 'border-slate-900 bg-white shadow-xs'
                    : 'border-transparent hover:bg-white/70'
                }`}
              >
                <span className={`w-5 h-5 rounded-full ${pal.swatchClass}`} />
              </button>
            );
          })}
        </div>
      </div>

      {/* Icon picker */}
      <div>
        <span className="block text-[11px] font-medium text-slate-500 mb-1.5">
          Icon
        </span>
        <div className="grid grid-cols-6 gap-1.5">
          {CATEGORY_ICON_OPTIONS.map((opt) => {
            const active = draftIcon === opt.key;
            return (
              <button
                key={opt.key}
                type="button"
                aria-label={opt.label}
                title={opt.label}
                aria-pressed={active}
                onClick={() => setDraftIcon(opt.key)}
                className={`min-h-[40px] rounded-xl border flex items-center justify-center transition-colors ${
                  active
                    ? 'border-teal-700 bg-teal-50 text-teal-800'
                    : 'border-slate-200 bg-white text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                }`}
              >
                <RenderCategoryIcon iconKey={opt.key} className="w-4 h-4" />
              </button>
            );
          })}
        </div>
      </div>

      {formError && (
        <p className="text-xs font-medium text-rose-700" role="alert">
          {formError}
        </p>
      )}

      <button
        type="submit"
        className="w-full min-h-[44px] rounded-xl bg-teal-700 text-white text-xs font-semibold hover:bg-teal-800 flex items-center justify-center gap-1.5 transition-colors"
      >
        <Check className="w-4 h-4" />
        <span>{submitLabel}</span>
      </button>
    </form>
  );

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end md:items-center justify-center bg-slate-950/45 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="category-manager-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-lg bg-white rounded-t-3xl md:rounded-2xl shadow-xl border border-slate-200/80 max-h-[92dvh] flex flex-col overflow-hidden">
        <div className="md:hidden pt-2.5 pb-1 flex justify-center shrink-0">
          <div className="w-10 h-1 rounded-full bg-slate-300" />
        </div>

        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-100 shrink-0">
          <div>
            <h2
              id="category-manager-title"
              className="text-base font-semibold text-slate-900"
            >
              Customize categories
            </h2>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Rename, reorder, hide, or create categories for quick logging
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close category manager"
            className="min-h-[44px] min-w-[44px] -mr-2 flex items-center justify-center rounded-xl text-slate-500 hover:text-slate-900 hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mode Tabs + Add CTA */}
        <div className="px-5 pt-3.5 pb-3 border-b border-slate-100 flex items-center justify-between gap-2.5 shrink-0">
          <div
            className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-xl"
            role="tablist"
            aria-label="Category type"
          >
            <button
              type="button"
              role="tab"
              aria-selected={kind === 'expense'}
              onClick={() => switchKind('expense')}
              className={`min-h-[38px] px-3.5 rounded-lg text-xs font-medium whitespace-nowrap transition-all ${
                kind === 'expense'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Expenses ({expenseCategories.filter((c) => !c.hidden).length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={kind === 'time'}
              onClick={() => switchKind('time')}
              className={`min-h-[38px] px-3.5 rounded-lg text-xs font-medium whitespace-nowrap transition-all ${
                kind === 'time'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Time ({timeCategories.filter((c) => !c.hidden).length})
            </button>
          </div>

          <button
            type="button"
            onClick={openAddForm}
            className="min-h-[40px] px-3.5 rounded-xl bg-teal-700 text-white text-xs font-semibold hover:bg-teal-800 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New</span>
          </button>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3">
          {addingNew && renderDraftForm('Add category')}

          {formError && !addingNew && !editingId && (
            <p className="text-xs font-medium text-rose-700 bg-rose-50 border border-rose-200/80 rounded-xl px-3 py-2" role="alert">
              {formError}
            </p>
          )}

          <ul className="divide-y divide-slate-100 border border-slate-200/80 rounded-2xl overflow-hidden bg-white">
            {currentList.map((cat, idx) => {
              const palette =
                CATEGORY_COLOR_PALETTES[cat.color] || CATEGORY_COLOR_PALETTES.slate;
              const isEditing = editingId === cat.id;
              const isDeleting = confirmDeleteId === cat.id;
              const count = usageMap[cat.id] || 0;

              return (
                <li key={cat.id} className="p-3 sm:px-3.5">
                  {isEditing ? (
                    renderDraftForm('Save category')
                  ) : (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2.5">
                        <div
                          className={`flex items-center gap-2.5 min-w-0 ${
                            cat.hidden ? 'opacity-50' : ''
                          }`}
                        >
                          <div
                            className={`w-9 h-9 rounded-xl ${palette.bgTintClass} ${palette.textClass} flex items-center justify-center shrink-0`}
                          >
                            <RenderCategoryIcon iconKey={cat.icon} className="w-4 h-4" />
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-slate-900 truncate">
                              {cat.label}
                            </p>
                            <div className="flex items-center gap-1.5 text-[11px] text-slate-500 truncate">
                              <span>{cat.shortLabel}</span>
                              <span aria-hidden="true">·</span>
                              <span className="tabular-nums">
                                {count} {count === 1 ? 'entry' : 'entries'}
                              </span>
                              {cat.hidden && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span className="text-amber-700 font-medium">Hidden</span>
                                </>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-0.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleMove(idx, -1)}
                            disabled={idx === 0}
                            aria-label={`Move ${cat.label} up`}
                            className="min-h-[38px] min-w-[34px] flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-800 hover:bg-slate-100 disabled:opacity-30"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleMove(idx, 1)}
                            disabled={idx === currentList.length - 1}
                            aria-label={`Move ${cat.label} down`}
                            className="min-h-[38px] min-w-[34px] flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-800 hover:bg-slate-100 disabled:opacity-30"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditForm(cat)}
                            aria-label={`Edit ${cat.label}`}
                            className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg text-slate-500 hover:text-teal-700 hover:bg-teal-50"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleHidden(cat)}
                            aria-label={cat.hidden ? `Show ${cat.label}` : `Hide ${cat.label}`}
                            title={cat.hidden ? 'Show category' : 'Hide category'}
                            className={`min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg transition-colors ${
                              cat.hidden
                                ? 'text-amber-700 bg-amber-50 hover:bg-amber-100'
                                : 'text-slate-500 hover:text-slate-800 hover:bg-slate-100'
                            }`}
                          >
                            {cat.hidden ? (
                              <EyeOff className="w-3.5 h-3.5" />
                            ) : (
                              <Eye className="w-3.5 h-3.5" />
                            )}
                          </button>
                          {!cat.isDefault && (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(isDeleting ? null : cat.id)}
                              aria-label={`Delete ${cat.label}`}
                              className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg text-rose-600 hover:bg-rose-50"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>

                      {isDeleting && (
                        <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-2.5 flex items-center justify-between gap-2">
                          <p className="text-[11px] text-rose-800">
                            {count > 0
                              ? `Delete "${cat.label}" and move ${count} ${count === 1 ? 'entry' : 'entries'} to fallback?`
                              : `Delete custom category "${cat.label}"?`}
                          </p>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="min-h-[34px] px-2.5 rounded-lg border border-slate-200 bg-white text-[11px] font-medium text-slate-700"
                            >
                              Keep
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteCustom(cat)}
                              className="min-h-[34px] px-2.5 rounded-lg bg-rose-700 text-white text-[11px] font-semibold"
                            >
                              Delete
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-slate-100 pb-safe flex items-center justify-between gap-2.5 shrink-0 bg-white">
          {confirmReset ? (
            <div className="w-full flex items-center justify-between gap-2">
              <span className="text-xs text-slate-700">
                Restore default {kind} categories?
              </span>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="min-h-[40px] px-3 rounded-xl border border-slate-200 text-xs font-medium text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleResetDefaults}
                  className="min-h-[40px] px-3.5 rounded-xl bg-slate-900 text-white text-xs font-semibold"
                >
                  Restore
                </button>
              </div>
            </div>
          ) : (
            <>
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="min-h-[44px] px-3 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset defaults</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                className="min-h-[44px] px-5 rounded-xl bg-teal-700 text-white text-xs font-semibold hover:bg-teal-800 whitespace-nowrap"
              >
                Done
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
