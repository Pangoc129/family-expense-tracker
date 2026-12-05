import React, { useEffect, useState } from 'react';
import { Calendar, Check, Delete, Plus, Trash2, X } from 'lucide-react';
import type { Category, Expense, PayerId } from '../types.ts';
import { evaluateAmountExpression, formatHKD, toLocalDateStr } from '../utils/format.ts';

interface QuickAddModalProps {
  isOpen: boolean;
  editingExpense: Expense | null;
  categories: Category[];
  noteTags: Record<string, string[]>;
  meName: string;
  partnerName: string;
  defaultPayer: PayerId;
  onClose: () => void;
  onSave: (data: {
    id?: string;
    amount: number;
    category: string;
    payer: PayerId;
    date: string;
    note: string;
  }) => void;
  onDelete?: (id: string) => void;
  onAddNoteTag: (categoryId: string, tag: string) => void;
  onRemoveNoteTag: (categoryId: string, tag: string) => void;
}

export const QuickAddModal: React.FC<QuickAddModalProps> = ({
  isOpen,
  editingExpense,
  categories,
  noteTags,
  meName,
  partnerName,
  defaultPayer,
  onClose,
  onSave,
  onDelete,
  onAddNoteTag,
  onRemoveNoteTag,
}) => {
  const visibleCategories = categories.filter((c) => !c.hidden);

  const [expr, setExpr] = useState('');
  const [payer, setPayer] = useState<PayerId>(defaultPayer);
  const [category, setCategory] = useState<string>(visibleCategories[0]?.id || 'food');
  const [date, setDate] = useState<string>(toLocalDateStr());
  const [note, setNote] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [addingTag, setAddingTag] = useState(false);
  const [newTagText, setNewTagText] = useState('');
  const [editingTags, setEditingTags] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg('');
    setConfirmDelete(false);
    setAddingTag(false);
    setNewTagText('');
    setEditingTags(false);
    if (editingExpense) {
      setExpr(String(editingExpense.amount));
      setPayer(editingExpense.payer);
      setCategory(editingExpense.category);
      setDate(editingExpense.date);
      setNote(editingExpense.note);
    } else {
      setExpr('');
      setPayer(defaultPayer);
      setCategory(visibleCategories[0]?.id || 'food');
      setDate(toLocalDateStr());
      setNote('');
    }
  }, [isOpen, editingExpense, defaultPayer]);

  if (!isOpen) return null;

  const evaluatedAmount = evaluateAmountExpression(expr);
  const hasPlus = expr.includes('+');

  const todayStr = toLocalDateStr();
  const yesterdayObj = new Date();
  yesterdayObj.setDate(yesterdayObj.getDate() - 1);
  const yesterdayStr = toLocalDateStr(yesterdayObj);

  const handleKeyPress = (key: string) => {
    setErrorMsg('');
    if (key === 'C') {
      setExpr('');
      return;
    }
    if (key === 'BACK') {
      setExpr((prev) => prev.slice(0, -1));
      return;
    }
    if (key === '+') {
      if (!expr || expr.endsWith('+') || expr.endsWith('.')) return;
      setExpr((prev) => prev + '+');
      return;
    }
    if (key === '.') {
      const lastSegment = expr.split('+').pop() || '';
      if (lastSegment.includes('.')) return;
      setExpr((prev) => (lastSegment === '' ? prev + '0.' : prev + '.'));
      return;
    }

    // Digit 0-9
    const lastSegment = expr.split('+').pop() || '';
    if (lastSegment.includes('.')) {
      const decimals = lastSegment.split('.')[1] || '';
      if (decimals.length >= 2) return;
    }
    if (lastSegment === '0' && key === '0') return;
    if (lastSegment === '0' && key !== '0') {
      setExpr((prev) => prev.slice(0, -1) + key);
      return;
    }
    if (expr.length >= 16) return;
    setExpr((prev) => prev + key);
  };

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const amount = evaluateAmountExpression(expr);
    if (!amount || amount <= 0) {
      setErrorMsg('請輸入大過 0 嘅金額');
      return;
    }
    onSave({
      id: editingExpense?.id,
      amount,
      category,
      payer,
      date: date || todayStr,
      note: note.trim(),
    });
  };

  const suggestions = noteTags[category] || [];
  const trimmedNote = note.trim();
  const canSaveTypedAsTag =
    trimmedNote.length > 0 && !suggestions.includes(trimmedNote);

  const handleConfirmNewTag = () => {
    const clean = newTagText.trim();
    if (!clean) return;
    onAddNoteTag(category, clean);
    setNote(clean);
    setNewTagText('');
    setAddingTag(false);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-stone-950/45 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden max-h-[94dvh] flex flex-col animate-slide-up"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top bar */}
        <div className="flex items-center justify-between px-5 pt-4 pb-2 border-b border-stone-100">
          <h2 className="text-base font-bold text-stone-900">
            {editingExpense ? '修改支出記錄' : '記一筆支出'}
          </h2>
          <div className="flex items-center gap-2">
            {editingExpense && onDelete && (
              <button
                type="button"
                onClick={() => {
                  if (!confirmDelete) {
                    setConfirmDelete(true);
                  } else {
                    onDelete(editingExpense.id);
                  }
                }}
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                  confirmDelete
                    ? 'bg-red-600 text-white'
                    : 'bg-red-50 text-red-600 hover:bg-red-100'
                }`}
              >
                <Trash2 className="w-3.5 h-3.5" />
                {confirmDelete ? '確定刪除？' : '刪除'}
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-full text-stone-400 hover:text-stone-700 hover:bg-stone-100"
              aria-label="關閉"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="overflow-y-auto px-5 py-3 space-y-3.5 flex-1">
          {/* Amount Display */}
          <div className="bg-stone-50 border border-stone-200 rounded-2xl px-4 py-3 flex items-center justify-between">
            <div>
              <span className="text-xs font-medium text-stone-400 block">支出金額 (HKD)</span>
              {hasPlus && evaluatedAmount !== null && (
                <span className="text-xs font-semibold text-teal-700 tabular-nums">
                  合計 = {formatHKD(evaluatedAmount)}
                </span>
              )}
            </div>
            <div className="text-right">
              <span className="text-sm font-semibold text-stone-400 mr-1.5">HK$</span>
              <span
                className={`text-3xl font-bold tabular-nums tracking-tight ${
                  expr ? 'text-stone-900' : 'text-stone-300'
                }`}
              >
                {expr || '0'}
              </span>
            </div>
          </div>

          {errorMsg && (
            <p className="text-xs font-medium text-red-600 px-1">{errorMsg}</p>
          )}

          {/* Payer Toggle */}
          <div className="grid grid-cols-2 gap-2 p-1 bg-stone-100 rounded-xl">
            <button
              type="button"
              onClick={() => setPayer('me')}
              className={`py-2 rounded-lg text-sm font-bold transition-all ${
                payer === 'me'
                  ? 'bg-teal-700 text-white shadow-xs'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              {meName} 俾錢
            </button>
            <button
              type="button"
              onClick={() => setPayer('partner')}
              className={`py-2 rounded-lg text-sm font-bold transition-all ${
                payer === 'partner'
                  ? 'bg-rose-500 text-white shadow-xs'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              {partnerName} 俾錢
            </button>
          </div>

          {/* Categories */}
          <div>
            <div className="grid grid-cols-4 gap-2">
              {visibleCategories.map((cat) => {
                const selected = category === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCategory(cat.id)}
                    className={`flex flex-col items-center justify-center py-2 px-1 rounded-xl border text-center transition-all active:scale-95 ${
                      selected
                        ? 'border-teal-600 bg-teal-50/80 ring-1 ring-teal-600'
                        : 'border-stone-200 bg-white hover:bg-stone-50'
                    }`}
                  >
                    <span className="text-xl leading-none mb-1">{cat.emoji}</span>
                    <span
                      className={`text-[11px] font-medium truncate w-full ${
                        selected ? 'text-teal-900 font-semibold' : 'text-stone-600'
                      }`}
                    >
                      {cat.name}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Date + Note */}
          <div className="space-y-2">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setDate(todayStr)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                  date === todayStr
                    ? 'bg-stone-900 text-white border-stone-900'
                    : 'bg-white text-stone-600 border-stone-200'
                }`}
              >
                今日
              </button>
              <button
                type="button"
                onClick={() => setDate(yesterdayStr)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                  date === yesterdayStr
                    ? 'bg-stone-900 text-white border-stone-900'
                    : 'bg-white text-stone-600 border-stone-200'
                }`}
              >
                尋日
              </button>
              <label className="ml-auto relative inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-stone-100 text-stone-700 cursor-pointer">
                <Calendar className="w-3.5 h-3.5 text-stone-500" />
                <span>{date}</span>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value || todayStr)}
                  className="absolute inset-0 opacity-0 cursor-pointer"
                />
              </label>
            </div>

            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="備註（例如：茶餐廳午餐、惠康買餸）"
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-white text-sm text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-teal-600/30 focus:border-teal-600"
            />

            <div className="space-y-1.5">
              <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
                {suggestions.map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => {
                      if (editingTags) {
                        onRemoveNoteTag(category, tag);
                      } else {
                        setNote(tag);
                      }
                    }}
                    className={`shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs transition-colors ${
                      editingTags
                        ? 'bg-red-50 text-red-600 border border-red-200'
                        : note === tag
                          ? 'bg-teal-700 text-white font-semibold'
                          : 'bg-stone-100 hover:bg-stone-200 text-stone-600'
                    }`}
                  >
                    <span>{tag}</span>
                    {editingTags && <X className="w-3 h-3" />}
                  </button>
                ))}

                {canSaveTypedAsTag && !editingTags && (
                  <button
                    type="button"
                    onClick={() => onAddNoteTag(category, trimmedNote)}
                    className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-teal-50 border border-teal-200 text-teal-800 text-xs font-semibold hover:bg-teal-100 transition-colors"
                  >
                    <Plus className="w-3 h-3" />
                    加「{trimmedNote}」做標籤
                  </button>
                )}

                {!editingTags && (
                  <button
                    type="button"
                    onClick={() => setAddingTag((v) => !v)}
                    className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-full border border-dashed border-stone-300 text-stone-500 hover:text-stone-800 hover:border-stone-400 text-xs transition-colors"
                  >
                    <Plus className="w-3 h-3" />
                    加標籤
                  </button>
                )}

                {suggestions.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingTags((v) => !v);
                      setAddingTag(false);
                    }}
                    className={`shrink-0 px-2 py-1 rounded-full text-[11px] font-medium transition-colors ${
                      editingTags
                        ? 'bg-stone-900 text-white'
                        : 'text-stone-400 hover:text-stone-600'
                    }`}
                  >
                    {editingTags ? '完成' : '編輯'}
                  </button>
                )}
              </div>

              {addingTag && (
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    value={newTagText}
                    onChange={(e) => setNewTagText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleConfirmNewTag();
                      }
                    }}
                    placeholder="輸入新備註標籤（例如：譚仔、Donki）"
                    autoFocus
                    className="flex-1 px-3 py-1.5 rounded-lg border border-teal-300 bg-teal-50/40 text-xs text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-teal-600"
                  />
                  <button
                    type="button"
                    onClick={handleConfirmNewTag}
                    className="px-3 py-1.5 rounded-lg bg-teal-700 text-white text-xs font-bold"
                  >
                    加入
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAddingTag(false);
                      setNewTagText('');
                    }}
                    className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700"
                    aria-label="取消新增標籤"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Custom Keypad */}
        <div className="bg-stone-100 border-t border-stone-200 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <div className="grid grid-cols-4 gap-2">
            {['1', '2', '3'].map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => handleKeyPress(k)}
                className="h-12 rounded-xl bg-white text-lg font-semibold text-stone-900 shadow-2xs active:bg-stone-200 transition-colors"
              >
                {k}
              </button>
            ))}
            <button
              type="button"
              onClick={() => handleKeyPress('BACK')}
              className="h-12 rounded-xl bg-stone-200/80 text-stone-700 flex items-center justify-center active:bg-stone-300 transition-colors"
              aria-label="刪除一位"
            >
              <Delete className="w-5 h-5" />
            </button>

            {['4', '5', '6'].map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => handleKeyPress(k)}
                className="h-12 rounded-xl bg-white text-lg font-semibold text-stone-900 shadow-2xs active:bg-stone-200 transition-colors"
              >
                {k}
              </button>
            ))}
            <button
              type="button"
              onClick={() => handleKeyPress('+')}
              className="h-12 rounded-xl bg-amber-100 text-amber-900 text-xl font-bold active:bg-amber-200 transition-colors"
              title="相加多個銀碼"
            >
              +
            </button>

            {['7', '8', '9'].map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => handleKeyPress(k)}
                className="h-12 rounded-xl bg-white text-lg font-semibold text-stone-900 shadow-2xs active:bg-stone-200 transition-colors"
              >
                {k}
              </button>
            ))}
            <button
              type="button"
              onClick={() => handleKeyPress('C')}
              className="h-12 rounded-xl bg-stone-200/80 text-sm font-bold text-stone-700 active:bg-stone-300 transition-colors"
            >
              清零
            </button>

            <button
              type="button"
              onClick={() => handleKeyPress('.')}
              className="h-12 rounded-xl bg-white text-xl font-bold text-stone-900 shadow-2xs active:bg-stone-200 transition-colors"
            >
              .
            </button>
            <button
              type="button"
              onClick={() => handleKeyPress('0')}
              className="h-12 rounded-xl bg-white text-lg font-semibold text-stone-900 shadow-2xs active:bg-stone-200 transition-colors"
            >
              0
            </button>
            <button
              type="button"
              onClick={() => handleSubmit()}
              className="col-span-2 h-12 rounded-xl bg-teal-700 hover:bg-teal-800 active:scale-[0.99] text-white font-bold text-base flex items-center justify-center gap-1.5 shadow-sm transition-all"
            >
              <Check className="w-5 h-5" />
              {editingExpense ? '儲存修改' : '記低佢'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
