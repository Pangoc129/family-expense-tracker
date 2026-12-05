import React, { useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import type { Category, Expense } from '../types.ts';
import {
  computeMonthlySummary,
  computeMonthlyTrend,
  getExpensesForMonth,
} from '../utils/analytics.ts';
import {
  buildCsvContent,
  formatHKD,
  formatMonthLabel,
  getCurrentMonthKey,
  shiftMonthKey,
} from '../utils/format.ts';
import { CategoryDonutChart, MonthlyTrendChart } from './Charts.tsx';

interface ReviewTabProps {
  expenses: Expense[];
  categories: Category[];
  monthKey: string;
  meName: string;
  partnerName: string;
  onChangeMonth: (monthKey: string) => void;
  onEditExpense: (expense: Expense) => void;
}

export const ReviewTab: React.FC<ReviewTabProps> = ({
  expenses,
  categories,
  monthKey,
  meName,
  partnerName,
  onChangeMonth,
  onEditExpense,
}) => {
  const [selectedCatId, setSelectedCatId] = useState<string | null>(null);
  const currentMonthKey = getCurrentMonthKey();

  const summary = useMemo(
    () => computeMonthlySummary(expenses, categories, monthKey),
    [expenses, categories, monthKey]
  );

  const trend = useMemo(
    () => computeMonthlyTrend(expenses, monthKey, 6),
    [expenses, monthKey]
  );

  const catMap = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);

  const handleExportMonthCsv = () => {
    const monthExpenses = getExpensesForMonth(expenses, monthKey);
    const csv = buildCsvContent(monthExpenses, categories, meName, partnerName);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `屋企記賬_${monthKey}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const mePct = summary.total > 0 ? Math.round((summary.meTotal / summary.total) * 100) : 0;
  const partnerPct = summary.total > 0 ? 100 - mePct : 0;

  return (
    <div className="space-y-4 pb-24">
      {/* Month Switcher */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1 bg-white border border-stone-200 rounded-full px-1.5 py-1 shadow-2xs">
          <button
            type="button"
            onClick={() => {
              setSelectedCatId(null);
              onChangeMonth(shiftMonthKey(monthKey, -1));
            }}
            className="p-1.5 rounded-full hover:bg-stone-100 text-stone-600"
            aria-label="上個月"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="px-2.5 text-sm font-bold text-stone-800 tabular-nums">
            {formatMonthLabel(monthKey)} Review
          </span>
          <button
            type="button"
            onClick={() => {
              setSelectedCatId(null);
              onChangeMonth(shiftMonthKey(monthKey, 1));
            }}
            className="p-1.5 rounded-full hover:bg-stone-100 text-stone-600"
            aria-label="下個月"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {monthKey !== currentMonthKey && (
          <button
            type="button"
            onClick={() => {
              setSelectedCatId(null);
              onChangeMonth(currentMonthKey);
            }}
            className="px-2.5 py-1.5 rounded-full text-xs font-semibold bg-teal-50 text-teal-800 border border-teal-200"
          >
            返去今月
          </button>
        )}
      </div>

      {/* Overview Card */}
      <div className="bg-white border border-stone-200/80 rounded-2xl p-5 shadow-2xs">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-xs font-medium text-stone-400">
              {formatMonthLabel(monthKey)}合共支出
            </p>
            <p className="text-3xl font-extrabold text-stone-900 tabular-nums mt-1">
              {formatHKD(summary.total)}
            </p>
          </div>

          {summary.prevMonthTotal > 0 && summary.deltaPercent !== null && (
            <div
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold tabular-nums ${
                summary.deltaAmount <= 0
                  ? 'bg-emerald-50 text-emerald-700'
                  : 'bg-rose-50 text-rose-600'
              }`}
            >
              {summary.deltaAmount <= 0 ? (
                <TrendingDown className="w-3.5 h-3.5" />
              ) : (
                <TrendingUp className="w-3.5 h-3.5" />
              )}
              <span>
                比上月{summary.deltaAmount <= 0 ? '少 ' : '多 '}
                {formatHKD(Math.abs(summary.deltaAmount))} (
                {summary.deltaPercent >= 0 ? '+' : ''}
                {summary.deltaPercent.toFixed(1)}%)
              </span>
            </div>
          )}
        </div>

        <div className="grid grid-cols-3 gap-2 mt-4 pt-4 border-t border-stone-100">
          <div>
            <p className="text-[11px] text-stone-400">記賬筆數</p>
            <p className="text-sm font-bold text-stone-800 tabular-nums mt-0.5">
              {summary.count} 筆
            </p>
          </div>
          <div>
            <p className="text-[11px] text-stone-400">
              平均每日 ({summary.daysElapsed}日)
            </p>
            <p className="text-sm font-bold text-stone-800 tabular-nums mt-0.5">
              {formatHKD(summary.dailyAverage)}
            </p>
          </div>
          <div>
            <p className="text-[11px] text-stone-400">上月總支出</p>
            <p className="text-sm font-bold text-stone-500 tabular-nums mt-0.5">
              {formatHKD(summary.prevMonthTotal)}
            </p>
          </div>
        </div>
      </div>

      {/* Who Paid Side-by-Side */}
      <div className="grid grid-cols-2 gap-3">
        <div className="bg-white border border-teal-200/70 rounded-2xl p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-teal-800">
              <span className="w-2.5 h-2.5 rounded-full bg-teal-600" />
              {meName}
            </span>
            <span className="text-xs font-semibold text-teal-700 tabular-nums">
              {mePct}%
            </span>
          </div>
          <p className="text-xl font-extrabold text-stone-900 tabular-nums mt-2">
            {formatHKD(summary.meTotal)}
          </p>
          <p className="text-[11px] text-stone-400 mt-1 tabular-nums">
            共 {summary.meCount} 筆支出
          </p>
        </div>

        <div className="bg-white border border-rose-200/70 rounded-2xl p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-rose-700">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-400" />
              {partnerName}
            </span>
            <span className="text-xs font-semibold text-rose-600 tabular-nums">
              {partnerPct}%
            </span>
          </div>
          <p className="text-xl font-extrabold text-stone-900 tabular-nums mt-2">
            {formatHKD(summary.partnerTotal)}
          </p>
          <p className="text-[11px] text-stone-400 mt-1 tabular-nums">
            共 {summary.partnerCount} 筆支出
          </p>
        </div>
      </div>

      {/* Category Breakdown */}
      <div className="bg-white border border-stone-200/80 rounded-2xl p-5 shadow-2xs">
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-sm font-bold text-stone-900">分類支出分佈</h3>
          {selectedCatId && (
            <button
              type="button"
              onClick={() => setSelectedCatId(null)}
              className="text-xs text-teal-700 font-semibold"
            >
              顯示全部
            </button>
          )}
        </div>

        {summary.categoryStats.length === 0 ? (
          <p className="text-xs text-stone-400 text-center py-8">
            {formatMonthLabel(monthKey)}未有支出數據
          </p>
        ) : (
          <>
            <CategoryDonutChart
              stats={summary.categoryStats}
              total={summary.total}
              selectedCategoryId={selectedCatId}
              onSelectCategory={setSelectedCatId}
            />

            <div className="mt-4 space-y-2.5">
              {summary.categoryStats.map((stat) => {
                const isSelected = selectedCatId === stat.category.id;
                return (
                  <button
                    key={stat.category.id}
                    type="button"
                    onClick={() =>
                      setSelectedCatId(isSelected ? null : stat.category.id)
                    }
                    className={`w-full text-left p-2.5 rounded-xl border transition-all ${
                      isSelected
                        ? 'border-teal-600 bg-teal-50/50'
                        : 'border-transparent hover:bg-stone-50'
                    }`}
                  >
                    <div className="flex items-center justify-between text-sm">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-base">{stat.category.emoji}</span>
                        <span className="font-semibold text-stone-800 truncate">
                          {stat.category.name}
                        </span>
                        <span className="text-[11px] text-stone-400">
                          {stat.count}筆
                        </span>
                      </div>
                      <div className="text-right shrink-0">
                        <span className="font-bold text-stone-900 tabular-nums">
                          {formatHKD(stat.total)}
                        </span>
                        <span className="text-[11px] text-stone-400 ml-1.5 tabular-nums">
                          {stat.percentage.toFixed(0)}%
                        </span>
                      </div>
                    </div>

                    <div className="mt-1.5 h-1.5 w-full bg-stone-100 rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: `${Math.max(2, stat.percentage)}%`,
                          backgroundColor: stat.category.color,
                        }}
                      />
                    </div>

                    {stat.prevTotal > 0 && (
                      <p className="text-[11px] text-stone-400 mt-1 tabular-nums">
                        上月 {formatHKD(stat.prevTotal)}（
                        {stat.delta > 0 ? '+' : ''}
                        {formatHKD(stat.delta)}）
                      </p>
                    )}
                  </button>
                );
              })}
            </div>
          </>
        )}
      </div>

      {/* 6-Month Trend */}
      <div className="bg-white border border-stone-200/80 rounded-2xl p-5 shadow-2xs">
        <div className="flex items-center justify-between mb-1">
          <h3 className="text-sm font-bold text-stone-900">近 6 個月支出對比</h3>
          <span className="text-[11px] text-stone-400">點月份可切換</span>
        </div>

        <MonthlyTrendChart
          points={trend}
          selectedMonthKey={monthKey}
          meName={meName}
          partnerName={partnerName}
          onSelectMonth={(mk) => {
            setSelectedCatId(null);
            onChangeMonth(mk);
          }}
        />
      </div>

      {/* Biggest Expense Highlight */}
      {summary.biggestExpense && (
        <div className="bg-white border border-stone-200/80 rounded-2xl p-4 shadow-2xs">
          <p className="text-xs font-bold text-stone-400 mb-2">今月最大單筆支出</p>
          <button
            type="button"
            onClick={() => onEditExpense(summary.biggestExpense!)}
            className="w-full flex items-center justify-between text-left hover:bg-stone-50 rounded-xl p-1 -m-1 transition-colors"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center text-lg shrink-0 ${
                  catMap.get(summary.biggestExpense.category)?.bgClass || 'bg-stone-100'
                }`}
              >
                {catMap.get(summary.biggestExpense.category)?.emoji || '📦'}
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold text-stone-900 truncate">
                  {summary.biggestExpense.note ||
                    catMap.get(summary.biggestExpense.category)?.name ||
                    '支出'}
                </p>
                <p className="text-xs text-stone-400">
                  {summary.biggestExpense.date} ·{' '}
                  {summary.biggestExpense.payer === 'me' ? meName : partnerName}
                </p>
              </div>
            </div>
            <span className="text-base font-extrabold text-stone-900 tabular-nums shrink-0">
              {formatHKD(summary.biggestExpense.amount)}
            </span>
          </button>
        </div>
      )}

      {/* Export Month CSV */}
      {summary.count > 0 && (
        <button
          type="button"
          onClick={handleExportMonthCsv}
          className="w-full py-3 rounded-2xl bg-white border border-stone-200 text-stone-700 text-sm font-semibold flex items-center justify-center gap-2 hover:bg-stone-50 active:scale-[0.99] transition-all"
        >
          <Download className="w-4 h-4 text-teal-700" />
          匯出 {formatMonthLabel(monthKey)} CSV 報表
        </button>
      )}
    </div>
  );
};
