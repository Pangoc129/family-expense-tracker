import type {
  Category,
  CategoryStat,
  Expense,
  MonthlySummary,
  MonthlyTrendPoint,
} from '../types.ts';
import {
  formatShortMonthLabel,
  getCurrentMonthKey,
  shiftMonthKey,
  toLocalDateStr,
} from './format.ts';

export interface DailyGroup {
  date: string;
  total: number;
  expenses: Expense[];
}

export function getExpensesForMonth(expenses: Expense[], monthKey: string): Expense[] {
  return expenses
    .filter((e) => e.date.startsWith(monthKey))
    .sort((a, b) => {
      const dateCmp = b.date.localeCompare(a.date);
      if (dateCmp !== 0) return dateCmp;
      return b.createdAt.localeCompare(a.createdAt);
    });
}

export function groupExpensesByDay(expenses: Expense[]): DailyGroup[] {
  const map = new Map<string, DailyGroup>();
  for (const exp of expenses) {
    let group = map.get(exp.date);
    if (!group) {
      group = { date: exp.date, total: 0, expenses: [] };
      map.set(exp.date, group);
    }
    group.expenses.push(exp);
    group.total += exp.amount;
  }

  return Array.from(map.values())
    .sort((a, b) => b.date.localeCompare(a.date))
    .map((g) => ({
      ...g,
      expenses: [...g.expenses].sort((a, b) =>
        b.createdAt.localeCompare(a.createdAt)
      ),
      total: Math.round(g.total * 100) / 100,
    }));
}

export function getDaysInMonth(monthKey: string): number {
  const [y, m] = monthKey.split('-').map(Number);
  return new Date(y, m, 0).getDate();
}

export function computeMonthlySummary(
  allExpenses: Expense[],
  categories: Category[],
  monthKey: string,
  today: Date = new Date()
): MonthlySummary {
  const monthExpenses = getExpensesForMonth(allExpenses, monthKey);
  const prevMonthKey = shiftMonthKey(monthKey, -1);
  const prevMonthExpenses = getExpensesForMonth(allExpenses, prevMonthKey);

  let total = 0;
  let meTotal = 0;
  let meCount = 0;
  let partnerTotal = 0;
  let partnerCount = 0;
  let biggestExpense: Expense | null = null;

  const catTotals = new Map<string, { total: number; count: number }>();
  for (const exp of monthExpenses) {
    total += exp.amount;
    if (exp.payer === 'me') {
      meTotal += exp.amount;
      meCount += 1;
    } else {
      partnerTotal += exp.amount;
      partnerCount += 1;
    }

    if (!biggestExpense || exp.amount > biggestExpense.amount) {
      biggestExpense = exp;
    }

    const curr = catTotals.get(exp.category) || { total: 0, count: 0 };
    curr.total += exp.amount;
    curr.count += 1;
    catTotals.set(exp.category, curr);
  }

  let prevMonthTotal = 0;
  const prevCatTotals = new Map<string, number>();
  for (const exp of prevMonthExpenses) {
    prevMonthTotal += exp.amount;
    prevCatTotals.set(exp.category, (prevCatTotals.get(exp.category) || 0) + exp.amount);
  }

  const catMap = new Map(categories.map((c) => [c.id, c]));
  const categoryIds = new Set([
    ...categories.map((c) => c.id),
    ...catTotals.keys(),
  ]);

  const categoryStats: CategoryStat[] = [];
  for (const catId of categoryIds) {
    const cur = catTotals.get(catId) || { total: 0, count: 0 };
    const prev = prevCatTotals.get(catId) || 0;
    if (cur.total === 0 && cur.count === 0) continue;

    const category: Category = catMap.get(catId) || {
      id: catId,
      name: catId,
      emoji: '📦',
      color: '#78716c',
      bgClass: 'bg-stone-200',
      textClass: 'text-stone-700',
    };

    categoryStats.push({
      category,
      total: Math.round(cur.total * 100) / 100,
      count: cur.count,
      percentage: total > 0 ? (cur.total / total) * 100 : 0,
      prevTotal: Math.round(prev * 100) / 100,
      delta: Math.round((cur.total - prev) * 100) / 100,
    });
  }

  categoryStats.sort((a, b) => b.total - a.total);

  const deltaAmount = Math.round((total - prevMonthTotal) * 100) / 100;
  const deltaPercent =
    prevMonthTotal > 0 ? ((total - prevMonthTotal) / prevMonthTotal) * 100 : null;

  const currentMonthKey = getCurrentMonthKey(today);
  const totalDays = getDaysInMonth(monthKey);
  const daysElapsed =
    monthKey === currentMonthKey
      ? Math.max(1, Number(toLocalDateStr(today).slice(8, 10)))
      : totalDays;

  return {
    monthKey,
    total: Math.round(total * 100) / 100,
    count: monthExpenses.length,
    meTotal: Math.round(meTotal * 100) / 100,
    meCount,
    partnerTotal: Math.round(partnerTotal * 100) / 100,
    partnerCount,
    prevMonthTotal: Math.round(prevMonthTotal * 100) / 100,
    deltaAmount,
    deltaPercent,
    categoryStats,
    biggestExpense,
    dailyAverage: total > 0 ? Math.round((total / daysElapsed) * 100) / 100 : 0,
    daysElapsed,
  };
}

export function computeMonthlyTrend(
  allExpenses: Expense[],
  anchorMonthKey: string,
  monthsCount = 6
): MonthlyTrendPoint[] {
  const points: MonthlyTrendPoint[] = [];
  for (let i = monthsCount - 1; i >= 0; i--) {
    const mk = shiftMonthKey(anchorMonthKey, -i);
    let meTotal = 0;
    let partnerTotal = 0;

    for (const exp of allExpenses) {
      if (!exp.date.startsWith(mk)) continue;
      if (exp.payer === 'me') meTotal += exp.amount;
      else partnerTotal += exp.amount;
    }

    points.push({
      monthKey: mk,
      label: formatShortMonthLabel(mk),
      meTotal: Math.round(meTotal * 100) / 100,
      partnerTotal: Math.round(partnerTotal * 100) / 100,
      total: Math.round((meTotal + partnerTotal) * 100) / 100,
    });
  }
  return points;
}
