import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Plus,
  Search,
  X,
} from 'lucide-react';
import type { Category, Expense, PayerId } from '../types.ts';
import {
  computeMonthlySummary,
  getExpensesForMonth,
  groupExpensesByDay,
} from '../utils/analytics.ts';
import {
  formatDayHeading,
  formatHKD,
  formatMonthLabel,
  getCurrentMonthKey,
  shiftMonthKey,
  toLocalDateStr,
} from '../utils/format.ts';

interface ExpensesTabProps {
  expenses: Expense[];
  categories: Category[];
  monthKey: string;
  meName: string;
  partnerName: string;
  onChangeMonth: (monthKey: string) => void;
  onEditExpense: (expense: Expense) => void;
  onOpenAdd: () => void;
  onGoToReview: () => void;
}

export const ExpensesTab: React.FC<ExpensesTabProps> = ({
  expenses,
  categories,
  monthKey,
  meName,
  partnerName,
  onChangeMonth,
  onEditExpense,
  onOpenAdd,
  onGoToReview,
}) => {
  const [payerFilter, setPayerFilter] = useState<'all' | PayerId>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showSearch, setShowSearch] = useState(false);

  const currentMonthKey = getCurrentMonthKey();
  const todayStr = toLocalDateStr();
  const catMap = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);

  const monthExpenses = useMemo(
    () => getExpensesForMonth(expenses, monthKey),
    [expenses, monthKey]
  );

  const summary = useMemo(
    () => computeMonthlySummary(expenses, categories, monthKey),
    [expenses, categories, monthKey]
  );

  const filteredExpenses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return monthExpenses.filter((exp) => {
      if (payerFilter !== 'all' && exp.payer !== payerFilter) return false;
      if (categoryFilter !== 'all' && exp.category !== categoryFilter) return false;
      if (q) {
        const catName = catMap.get(exp.category)?.name.toLowerCase() || '';
        const note = exp.note.toLowerCase();
        const payerLabel = (exp.payer === 'me' ? meName : partnerName).toLowerCase();
        if (!note.includes(q) && !catName.includes(q) && !payerLabel.includes(q)) {
          return false;
        }
      }
      return true;
    });
  }, [monthExpenses, payerFilter, categoryFilter, searchQuery, catMap, meName, partnerName]);

  const dailyGroups = useMemo(
    () => groupExpensesByDay(filteredExpenses),
    [filteredExpenses]
  );

  const hasActiveFilter =
    categoryFilter !== 'all' ||
    payerFilter !== 'all' ||
    searchQuery.trim().length > 0;

  const filteredSummary = useMemo(() => {
    let total = 0;
    let meTotal = 0;
    let partnerTotal = 0;
    for (const exp of filteredExpenses) {
      total += exp.amount;
      if (exp.payer === 'me') meTotal += exp.amount;
      else partnerTotal += exp.amount;
    }
    const roundedTotal = Math.round(total * 100) / 100;
    const sharePct = summary.total > 0 ? (roundedTotal / summary.total) * 100 : 0;
    return {
      total: roundedTotal,
      meTotal: Math.round(meTotal * 100) / 100,
      partnerTotal: Math.round(partnerTotal * 100) / 100,
      count: filteredExpenses.length,
      sharePct,
    };
  }, [filteredExpenses, summary.total]);

  const activeCategory =
    categoryFilter !== 'all' ? catMap.get(categoryFilter) : undefined;

  const mePct = summary.total > 0 ? Math.round((summary.meTotal / summary.total) * 100) : 50;
  const partnerPct = summary.total > 0 ? 100 - mePct : 50;

  return (
    <div className="space-y-4 pb-24">
      {/* Month Navigator */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1 bg-white border border-stone-200 rounded-full px-1.5 py-1 shadow-2xs">
          <button
            type="button"
            onClick={() => onChangeMonth(shiftMonthKey(monthKey, -1))}
            className="p-1.5 rounded-full hover:bg-stone-100 text-stone-600 active:scale-95"
            aria-label="上個月"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="px-2.5 text-sm font-bold text-stone-800 tabular-nums">
            {formatMonthLabel(monthKey)}
          </span>
          <button
            type="button"
            onClick={() => onChangeMonth(shiftMonthKey(monthKey, 1))}
            className="p-1.5 rounded-full hover:bg-stone-100 text-stone-600 active:scale-95"
            aria-label="下個月"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center gap-2">
          {monthKey !== currentMonthKey && (
            <button
              type="button"
              onClick={() => onChangeMonth(currentMonthKey)}
              className="px-2.5 py-1.5 rounded-full text-xs font-semibold bg-teal-50 text-teal-800 border border-teal-200"
            >
              返去今月
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setShowSearch((prev) => !prev);
              if (showSearch) setSearchQuery('');
            }}
            className={`p-2 rounded-full border transition-colors ${
              showSearch || searchQuery
                ? 'bg-stone-900 text-white border-stone-900'
                : 'bg-white text-stone-600 border-stone-200 hover:bg-stone-50'
            }`}
            aria-label="搜尋支出"
          >
            <Search className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Search Bar */}
      {showSearch && (
        <div className="relative">
          <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="搜尋備註或分類（例如：惠康、茶餐廳）"
            autoFocus
            className="w-full pl-9 pr-9 py-2.5 rounded-xl bg-white border border-stone-200 text-sm text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-teal-600/30 focus:border-teal-600"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-stone-400 hover:text-stone-700"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      )}

      {/* Hero Summary Card */}
      <div className="bg-gradient-to-br from-teal-800 via-teal-700 to-emerald-800 rounded-3xl p-5 text-white shadow-md">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-xs font-medium text-teal-100/90">
              {formatMonthLabel(monthKey)}總支出（{summary.count} 筆）
            </p>
            <p className="text-3xl font-extrabold tracking-tight tabular-nums mt-1">
              {formatHKD(summary.total)}
            </p>
          </div>
          <button
            type="button"
            onClick={onGoToReview}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-white/15 hover:bg-white/25 text-xs font-semibold text-white backdrop-blur-xs transition-colors"
          >
            月結 Review
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Who paid progress bar */}
        <div className="mt-4 space-y-2">
          <div className="h-2.5 w-full rounded-full bg-white/20 overflow-hidden flex">
            {summary.total > 0 ? (
              <>
                <div
                  className="h-full bg-emerald-300 transition-all duration-300"
                  style={{ width: `${mePct}%` }}
                />
                <div
                  className="h-full bg-rose-300 transition-all duration-300"
                  style={{ width: `${partnerPct}%` }}
                />
              </>
            ) : (
              <div className="h-full w-full bg-white/10" />
            )}
          </div>

          <div className="flex items-center justify-between text-xs">
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-300" />
              <span className="text-teal-50 font-medium">{meName}</span>
              <span className="font-bold tabular-nums">{formatHKD(summary.meTotal)}</span>
              {summary.total > 0 && (
                <span className="text-teal-200 tabular-nums">({mePct}%)</span>
              )}
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-rose-300" />
              <span className="text-teal-50 font-medium">{partnerName}</span>
              <span className="font-bold tabular-nums">{formatHKD(summary.partnerTotal)}</span>
              {summary.total > 0 && (
                <span className="text-teal-200 tabular-nums">({partnerPct}%)</span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="space-y-2">
        <div className="flex items-center gap-1.5">
          {(
            [
              { id: 'all', label: '全部人' },
              { id: 'me', label: meName },
              { id: 'partner', label: partnerName },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setPayerFilter(item.id)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                payerFilter === item.id
                  ? 'bg-stone-900 text-white'
                  : 'bg-white text-stone-600 border border-stone-200 hover:bg-stone-50'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
          <button
            type="button"
            onClick={() => setCategoryFilter('all')}
            className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
              categoryFilter === 'all'
                ? 'bg-teal-700 text-white'
                : 'bg-white text-stone-600 border border-stone-200'
            }`}
          >
            全部分類
          </button>
          {categories
            .filter((c) => !c.hidden)
            .map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() =>
                  setCategoryFilter(categoryFilter === cat.id ? 'all' : cat.id)
                }
                className={`shrink-0 inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
                  categoryFilter === cat.id
                    ? 'bg-teal-700 text-white'
                    : 'bg-white text-stone-600 border border-stone-200'
                }`}
              >
                <span>{cat.emoji}</span>
                <span>{cat.name}</span>
              </button>
            ))}
        </div>
      </div>

      {/* Filtered / Category Subtotal Card */}
      {hasActiveFilter && (
        <div className="bg-teal-50/90 border border-teal-200/90 rounded-2xl px-4 py-3 shadow-2xs">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-xs font-bold text-teal-950">
                  {activeCategory
                    ? `${activeCategory.emoji} ${activeCategory.name}`
                    : '篩選結果'}
                  {payerFilter !== 'all'
                    ? ` · ${payerFilter === 'me' ? meName : partnerName}`
                    : ''}
                  {' 小計'}
                </span>
                <span className="text-[11px] font-medium text-teal-700/90 tabular-nums">
                  ({filteredSummary.count} 筆
                  {summary.total > 0
                    ? ` · 佔今月 ${filteredSummary.sharePct.toFixed(1)}%`
                    : ''}
                  )
                </span>
              </div>

              {payerFilter === 'all' && filteredSummary.total > 0 && (
                <div className="flex items-center gap-2.5 mt-1 text-[11px] text-teal-800/80 tabular-nums">
                  <span>
                    {meName} {formatHKD(filteredSummary.meTotal)}
                  </span>
                  <span className="text-teal-300">·</span>
                  <span>
                    {partnerName} {formatHKD(filteredSummary.partnerTotal)}
                  </span>
                </div>
              )}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <span className="text-lg font-extrabold text-teal-900 tabular-nums">
                {formatHKD(filteredSummary.total)}
              </span>
              <button
                type="button"
                onClick={() => {
                  setCategoryFilter('all');
                  setPayerFilter('all');
                  setSearchQuery('');
                }}
                className="p-1 rounded-full text-teal-700/70 hover:text-teal-900 hover:bg-teal-100 transition-colors"
                aria-label="清除篩選"
                title="清除篩選"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Daily Expense List */}
      {dailyGroups.length === 0 ? (
        <div className="bg-white border border-stone-200/80 rounded-2xl p-8 text-center">
          <div className="text-3xl mb-2">🧾</div>
          <p className="text-sm font-semibold text-stone-800">
            {monthExpenses.length === 0
              ? `${formatMonthLabel(monthKey)}暫時未有支出記錄`
              : '搵唔到符合條件嘅支出'}
          </p>
          <p className="text-xs text-stone-500 mt-1">
            {monthExpenses.length === 0
              ? '撳下面嘅「+ 記一筆」即刻開始記賬啦！'
              : '試下清除篩選條件或者轉去其他月份'}
          </p>
          {monthExpenses.length === 0 && (
            <button
              type="button"
              onClick={onOpenAdd}
              className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-teal-700 text-white text-xs font-bold shadow-xs hover:bg-teal-800"
            >
              <Plus className="w-4 h-4" />
              記第一筆支出
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {dailyGroups.map((group) => (
            <div
              key={group.date}
              className="bg-white border border-stone-200/80 rounded-2xl overflow-hidden shadow-2xs"
            >
              <div className="flex items-center justify-between px-4 py-2.5 bg-stone-50/80 border-b border-stone-100">
                <span className="text-xs font-bold text-stone-600">
                  {formatDayHeading(group.date, todayStr)}
                </span>
                <span className="text-xs font-semibold text-stone-500 tabular-nums">
                  {formatHKD(group.total)}
                </span>
              </div>

              <div className="divide-y divide-stone-100">
                {group.expenses.map((exp) => {
                  const cat = catMap.get(exp.category);
                  const payerLabel = exp.payer === 'me' ? meName : partnerName;
                  return (
                    <button
                      key={exp.id}
                      type="button"
                      onClick={() => onEditExpense(exp)}
                      className="w-full px-4 py-3 flex items-center gap-3 hover:bg-stone-50 active:bg-stone-100 transition-colors text-left"
                    >
                      <div
                        className={`w-10 h-10 rounded-xl flex items-center justify-center text-lg shrink-0 ${
                          cat?.bgClass || 'bg-stone-100'
                        }`}
                      >
                        {cat?.emoji || '📦'}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-semibold text-stone-900 truncate">
                            {exp.note || cat?.name || '支出'}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 mt-0.5">
                          <span className="text-[11px] text-stone-400">
                            {cat?.name || exp.category}
                          </span>
                          <span className="text-stone-300">·</span>
                          <span
                            className={`text-[11px] font-semibold px-1.5 py-0.2 rounded-md ${
                              exp.payer === 'me'
                                ? 'bg-teal-50 text-teal-700'
                                : 'bg-rose-50 text-rose-600'
                            }`}
                          >
                            {payerLabel}
                          </span>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <span className="text-sm font-bold text-stone-900 tabular-nums">
                          {formatHKD(exp.amount)}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
